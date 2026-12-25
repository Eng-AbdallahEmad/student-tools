import {
  ParseSpeeds,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFObjectCopier,
  PDFRef,
  PDFString,
  type PDFObject,
  type PDFPage,
} from "pdf-lib";

// Reads PDF files and puts pages together. Pages are copied with everything
// that draws them, and never drawn again, so text stays text. Runs in a worker.

export type PdfProblem = "empty" | "not-pdf" | "password" | "damaged";

/** What a new file can not take over from the old ones. */
export interface Losses {
  form: boolean;
  bookmarks: boolean;
  signature: boolean;
}

export interface PdfInfo {
  /** The dimensions of each page as people see it, in points. */
  pages: { width: number; height: number }[];
  loses: Losses;
}

/** One page of the new file. */
export interface PagePick {
  /** Which of the files, counted from 0. */
  file: number;
  /** Which page of it, counted from 0. */
  page: number;
  /** Quarter turns to the right, on top of what the page has. */
  turns: number;
}

const name = (text: string) => PDFName.of(text);

export class PdfError extends Error {
  readonly problem: PdfProblem;

  constructor(problem: PdfProblem) {
    super(problem);
    this.problem = problem;
  }
}

/**
 * Does the file say that it is protected? The note about it is never protected
 * itself. Most new files also hide their list of objects, and then reading them
 * fails in the same way as for a damaged file.
 */
function isProtected(bytes: Uint8Array): boolean {
  const word = [...new TextEncoder().encode("/Encrypt")];
  for (
    let at = bytes.lastIndexOf(word[0]);
    at >= 0;
    at = at === 0 ? -1 : bytes.lastIndexOf(word[0], at - 1)
  ) {
    if (!word.every((letter, index) => bytes[at + index] === letter)) continue;
    const after = String.fromCharCode(...bytes.subarray(at + 8, at + 40));
    // Not "/EncryptMetadata", which is something else.
    if (/^\s*(\d+\s+\d+\s+R|<<)/.test(after)) return true;
  }
  return false;
}

async function open(bytes: Uint8Array): Promise<PDFDocument> {
  if (bytes.length === 0) throw new PdfError("empty");
  // Some programs write a few bytes of their own before the real start.
  const start = String.fromCharCode(...bytes.subarray(0, 4096));
  if (!start.slice(0, 1024).includes("%PDF-")) throw new PdfError("not-pdf");
  // The objects start right after that. Reading on without any would take
  // minutes, because the library then looks for one at every single byte.
  if (!/\d\s+\d+\s+obj/.test(start)) throw new PdfError("damaged");
  try {
    const doc = await PDFDocument.load(bytes, {
      updateMetadata: false,
      ignoreEncryption: true,
      // This is a worker, so there is nothing to give a pause to.
      parseSpeed: ParseSpeeds.Fastest,
    });
    if (doc.isEncrypted) throw new PdfError("password");
    // A file that was cut can have a list of pages that are not there.
    const pages = doc.getPages();
    if (pages.length === 0) throw new PdfError("damaged");
    for (const page of pages) page.getSize();
    return doc;
  } catch {
    throw new PdfError(isProtected(bytes) ? "password" : "damaged");
  }
}

const angleOf = (page: PDFPage) =>
  ((Math.round(page.getRotation().angle / 90) % 4) + 4) % 4;

/** Walks over all form fields. A field can hold others. */
function* fieldsOf(form: PDFDict): Generator<PDFDict> {
  const waiting = [form.lookupMaybe(name("Fields"), PDFArray)];
  const seen = new Set<PDFDict>();
  while (waiting.length > 0) {
    const list = waiting.pop();
    for (let index = 0; index < (list?.size() ?? 0); index += 1) {
      const field = list?.lookupMaybe(index, PDFDict);
      if (!field || seen.has(field)) continue;
      seen.add(field);
      yield field;
      waiting.push(field.lookupMaybe(name("Kids"), PDFArray));
    }
  }
}

function lossesOf(doc: PDFDocument): Losses {
  const { catalog } = doc;
  const loses = { form: false, bookmarks: false, signature: false };
  try {
    const outlines = catalog.lookupMaybe(name("Outlines"), PDFDict);
    loses.bookmarks = outlines?.has(name("First")) ?? false;
    const form = catalog.lookupMaybe(name("AcroForm"), PDFDict);
    if (form) {
      loses.form = form.has(name("XFA"));
      for (const field of fieldsOf(form)) {
        const type = field.lookupMaybe(name("FT"), PDFName);
        if (type === name("Sig")) loses.signature ||= field.has(name("V"));
        else if (type) loses.form = true;
      }
    }
    loses.signature ||= catalog.has(name("Perms"));
  } catch {
    // A strange list must not stop a file whose pages are fine.
  }
  return loses;
}

export async function inspect(bytes: Uint8Array): Promise<PdfInfo> {
  const doc = await open(bytes);
  return {
    pages: doc.getPages().map((page) => {
      const { width, height } = page.getCropBox();
      return angleOf(page) % 2 === 1
        ? { width: height, height: width }
        : { width, height };
    }),
    loses: lossesOf(doc),
  };
}

/** A link that leads to another page of the same file. */
interface InnerLink {
  /** Its place in the list of the page it is on. */
  annotation: number;
  target: number;
  /** Where on that page: a mode and numbers. */
  place: PDFObject[];
}

const keyOf = (value: PDFObject | undefined): string | null =>
  value instanceof PDFString || value instanceof PDFHexString
    ? value.decodeText()
    : value instanceof PDFName
      ? value.decodeText()
      : null;

/** Links can lead to a name, and the file has a list of what each name means. */
function namedPlaces(doc: PDFDocument): Map<string, PDFObject> {
  const places = new Map<string, PDFObject>();
  const old = doc.catalog.lookupMaybe(name("Dests"), PDFDict);
  for (const [key, value] of old?.entries() ?? []) {
    places.set(key.decodeText(), value);
  }
  const names = doc.catalog.lookupMaybe(name("Names"), PDFDict);
  const waiting = [names?.lookupMaybe(name("Dests"), PDFDict)];
  const seen = new Set<PDFDict>();
  while (waiting.length > 0) {
    const node = waiting.pop();
    if (!node || seen.has(node)) continue;
    seen.add(node);
    const list = node.lookupMaybe(name("Names"), PDFArray);
    for (let index = 0; index + 1 < (list?.size() ?? 0); index += 2) {
      const key = keyOf(list?.lookup(index));
      const value = list?.get(index + 1);
      if (key !== null && value) places.set(key, value);
    }
    const kids = node.lookupMaybe(name("Kids"), PDFArray);
    for (let index = 0; index < (kids?.size() ?? 0); index += 1) {
      waiting.push(kids?.lookupMaybe(index, PDFDict));
    }
  }
  return places;
}

/** Actions that only open something outside of the file. */
const harmless = ["URI", "GoToR"];

/**
 * Takes out everything on the pages that leads to other pages, and returns the
 * links, so they can be made again for the pages that are in the new file.
 * Copying a page follows every such lead. Without this, a page that the student
 * deleted would stay in the new file, invisible and with all its text.
 */
function detachPages(doc: PDFDocument): InnerLink[][] {
  const { context } = doc;
  const pages = doc.getPages();
  const numbers = new Map(pages.map(({ ref }, index) => [ref.tag, index]));
  let places: Map<string, PDFObject> | undefined;

  const resolve = (dest: PDFObject | undefined) => {
    let value = dest instanceof PDFRef ? context.lookup(dest) : dest;
    const key = keyOf(value);
    if (key !== null) {
      places ??= namedPlaces(doc);
      const found = places.get(key);
      value = found instanceof PDFRef ? context.lookup(found) : found;
    }
    if (value instanceof PDFDict) value = value.lookup(name("D"));
    if (!(value instanceof PDFArray) || value.size() === 0) return null;
    const first = value.get(0);
    const target =
      first instanceof PDFRef
        ? numbers.get(first.tag)
        : first instanceof PDFNumber
          ? first.asNumber()
          : undefined;
    return target !== undefined && target >= 0 && target < pages.length
      ? { target, place: value.asArray().slice(1) }
      : null;
  };

  return pages.map(({ node }) => {
    for (const key of ["B", "AA"]) node.delete(name(key));
    const links: InnerLink[] = [];
    const annotations = node.Annots();
    for (let index = 0; index < (annotations?.size() ?? 0); index += 1) {
      const note = annotations?.lookup(index);
      if (!(note instanceof PDFDict)) continue;
      const action = note.lookup(name("A"));
      const kind =
        action instanceof PDFDict ? keyOf(action.lookup(name("S"))) : null;
      const link = resolve(
        note.get(name("Dest")) ??
          (kind === "GoTo" && action instanceof PDFDict
            ? action.get(name("D"))
            : undefined),
      );
      if (link) links.push({ annotation: index, ...link });
      for (const key of ["P", "Dest", "AA", "PA"]) note.delete(name(key));
      if (action instanceof PDFDict && kind && harmless.includes(kind)) {
        action.delete(name("Next"));
      } else {
        note.delete(name("A"));
      }
      if (note.lookup(name("Subtype")) === name("Widget")) freeze(note);
    }
    return links;
  });
}

/**
 * A form field without its form. What was typed in it stays visible as a
 * picture of the field, and nobody can type in it any more.
 */
function freeze(field: PDFDict) {
  for (const key of [
    "Parent",
    "Kids",
    "FT",
    "Ff",
    "V",
    "DV",
    "T",
    "TU",
    "TM",
    "DA",
    "MK",
    "MaxLen",
    "Opt",
    "I",
    "TI",
  ]) {
    field.delete(name(key));
  }
  field.set(name("Subtype"), name("Stamp"));
  const flags = field.lookup(name("F"));
  const print = 4;
  const readOnly = 64;
  const locked = 128;
  field.set(
    name("F"),
    PDFNumber.of(
      (flags instanceof PDFNumber ? flags.asNumber() : 0) |
        print |
        readOnly |
        locked,
    ),
  );
}

/** The layers of a file, and which of them are switched off. */
function layersOf(doc: PDFDocument, copier: PDFObjectCopier) {
  const all: PDFObject[] = [];
  const off: PDFObject[] = [];
  const layers = doc.catalog.lookupMaybe(name("OCProperties"), PDFDict);
  const groups = layers?.lookupMaybe(name("OCGs"), PDFArray)?.asArray() ?? [];
  const settings = layers?.lookupMaybe(name("D"), PDFDict);
  const tags = (key: string) =>
    new Set(
      settings
        ?.lookupMaybe(name(key), PDFArray)
        ?.asArray()
        .map((group) => (group instanceof PDFRef ? group.tag : "")),
    );
  const startsOff = settings?.lookup(name("BaseState")) === name("OFF");
  const listed = tags(startsOff ? "ON" : "OFF");
  for (const group of groups) {
    if (!(group instanceof PDFRef)) continue;
    const copy = copier.copy(group);
    all.push(copy);
    if (listed.has(group.tag) !== startsOff) off.push(copy);
  }
  return { all, off };
}

/** Makes one file from the picked pages, in their order. */
export async function assemble(
  read: (file: number) => Promise<Uint8Array>,
  picks: PagePick[],
  onProgress: (share: number) => void = () => {},
): Promise<Uint8Array> {
  const made = await PDFDocument.create({ updateMetadata: false });
  const { context } = made;
  const copies: { ref: PDFRef; links: InnerLink[]; node: PDFDict }[] = [];
  const layers = { all: [] as PDFObject[], off: [] as PDFObject[] };
  const files = [...new Set(picks.map(({ file }) => file))];

  // One file after another, so only one of them is open at a time.
  for (const [done, file] of files.entries()) {
    const source = await open(await read(file));
    const links = detachPages(source);
    const pages = source.getPages();
    const copier = PDFObjectCopier.for(source.context, context);
    picks.forEach((pick, index) => {
      if (pick.file !== file) return;
      const page = pages[pick.page];
      const node = copier.copy(page.node);
      node.set(
        name("Rotate"),
        PDFNumber.of(((angleOf(page) + pick.turns) % 4) * 90),
      );
      copies[index] = {
        ref: context.register(node),
        links: links[pick.page],
        node,
      };
    });
    const { all, off } = layersOf(source, copier);
    layers.all.push(...all);
    layers.off.push(...off);
    onProgress(((done + 1) / files.length) * 0.8);
  }

  copies.forEach(({ node, links }, index) => {
    const annotations = node.lookupMaybe(name("Annots"), PDFArray);
    for (const { annotation, target, place } of links) {
      const page = picks.findIndex(
        (pick) => pick.file === picks[index].file && pick.page === target,
      );
      const note = annotations?.lookup(annotation);
      if (page < 0 || !(note instanceof PDFDict)) continue;
      const simple = place.filter((part) => !(part instanceof PDFRef));
      note.set(name("Dest"), context.obj([copies[page].ref, ...simple]));
    }
  });

  const tree = made.catalog.Pages();
  for (const { ref, node } of copies) {
    node.set(name("Parent"), made.catalog.get(name("Pages")) as PDFRef);
    tree.pushLeafNode(ref);
  }
  tree.set(name("Count"), PDFNumber.of(copies.length));
  if (layers.all.length > 0) {
    made.catalog.set(
      name("OCProperties"),
      context.obj({
        OCGs: layers.all,
        D: { OFF: layers.off, Order: layers.all },
      }),
    );
  }
  onProgress(0.85);
  const bytes = await made.save({
    addDefaultPage: false,
    updateFieldAppearances: false,
    objectsPerTick: Infinity,
  });
  onProgress(1);
  return bytes;
}
