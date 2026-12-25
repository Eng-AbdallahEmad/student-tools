import type { PDFDocumentLoadingTask } from "pdfjs-dist/legacy/build/pdf.mjs";
// "?worker" makes ordinary .js files of them. Not every host serves .mjs files
// in a way that browsers accept.
import rendererUrl from "pdfjs-dist/legacy/build/pdf.renderer.mjs?worker&url";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.mjs?worker&url";

import { createQueue } from "../shared/queue";

// Small pictures of pages, only to recognise them. The new file never uses
// them. PDF.js reads in one worker and draws in another, so the page stays
// alive. It loads here for the first time, when a picture is needed.

/** What PDF.js loads only for some files: fonts, and pictures from scanners. */
const parts = import.meta.glob<string>(
  [
    "/node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}",
    "/node_modules/pdfjs-dist/wasm/{jbig2,openjpeg}.wasm",
  ],
  { query: "?url&no-inline", import: "default", eager: true },
);
const partUrls = new Map(
  Object.entries(parts).map(([path, url]) => [path.split("/").at(-1), url]),
);

/** Finds those files, whose names in the build have a code in them. */
class Parts {
  async fetch({ filename }: { filename: string }): Promise<Uint8Array> {
    const url = partUrls.get(filename);
    const response = url ? await fetch(url) : null;
    if (!response?.ok) throw new Error(`Missing: ${filename}`);
    return new Uint8Array(await response.arrayBuffer());
  }
}

async function loadLibrary() {
  const library = await import("pdfjs-dist/legacy/build/pdf.mjs");
  library.GlobalWorkerOptions.workerSrc = workerUrl;
  library.GlobalWorkerOptions.rendererSrc = rendererUrl;
  return library;
}

/** Each open file has two workers and stays in memory with all its parts. */
const mostOpen = 3;

export type Thumbnails = ReturnType<typeof createThumbnails>;

export function createThumbnails() {
  let library: ReturnType<typeof loadLibrary> | undefined;
  const open = new Map<File, PDFDocumentLoadingTask>();
  const queue = createQueue();
  let ended = false;

  async function documentOf(file: File) {
    library ??= loadLibrary();
    let pdfjs: Awaited<typeof library>;
    try {
      pdfjs = await library;
    } catch (error) {
      library = undefined; // The connection may be back for the next picture.
      throw error;
    }
    const known = open.get(file);
    if (known) {
      // To the end of the line, because it is the latest one now.
      open.delete(file);
      open.set(file, known);
      return known.promise;
    }
    // One picture is drawn at a time, so nobody needs the oldest file now.
    for (const [old, task] of open) {
      if (open.size < mostOpen) break;
      open.delete(old);
      await task.destroy().catch(() => {});
    }
    const data = new Uint8Array(await file.arrayBuffer());
    if (ended) throw new Error("ended");
    const task = pdfjs.getDocument({
      data,
      BinaryDataFactory: Parts,
      // PDF.js only asks for these files when it has an address for them.
      standardFontDataUrl: "/",
      wasmUrl: "/",
      useWorkerFetch: false,
      verbosity: 0,
    });
    open.set(file, task);
    return task.promise;
  }

  async function draw(file: File, index: number, size: number) {
    const page = await (await documentOf(file)).getPage(index + 1);
    const plain = page.getViewport({ scale: 1 });
    const scale = size / Math.max(plain.width, plain.height);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    await page.render({ canvas, viewport }).promise;
    page.cleanup();
    return canvas;
  }

  return {
    /** The size is that of the longer side, in pixels of the screen. */
    draw: (file: File, page: number, size: number, signal: AbortSignal) =>
      queue(signal, () => draw(file, page, size)),
    /** Gives all memory back. Another picture opens the file again. */
    end() {
      ended = true;
      for (const task of open.values()) void task.destroy();
      open.clear();
    },
    start() {
      ended = false;
    },
  };
}
