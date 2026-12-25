import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { Actions, Button, IconButton } from "../../components/button";
import { FileName } from "../../components/file-name";
import { NumberedSection } from "../../components/sheet-section";
import { Caption } from "../shared/image-parts";
import {
  SortableList,
  UndoNote,
  type SortableText,
} from "../shared/sortable-list";
import { lossesIn, type PdfFile } from "./files";
import { LossNotes } from "./files-panel";
import { picksFrom, type PageItem, type PageList } from "./pages";
import { parseRanges, type Ranges } from "./ranges";
import type { MergeText } from "./text";
import { Thumbnail } from "./thumbnail";
import { createThumbnails } from "./thumbnails";

const keyOf = ({ id }: PageItem) => id;

/** "1-3, 7": keeps only these pages, in this order. */
function RangeField({
  t,
  count,
  onKeep,
}: {
  t: MergeText;
  count: number;
  onKeep: (places: number[]) => void;
}) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState<Extract<Ranges, { ok: false }> | null>(
    null,
  );
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const ranges = parseRanges(typed, count);
        if (ranges.ok) {
          onKeep(ranges.pages.map((page) => page - 1));
          setTyped("");
          setWrong(null);
        } else {
          setWrong(ranges);
          field.current?.focus();
        }
      }}
    >
      <label htmlFor={id} className="font-bold">
        {t.wanted}
      </label>
      <div className="flex flex-wrap gap-2.5 pt-1">
        <input
          ref={field}
          id={id}
          type="text"
          autoComplete="off"
          spellCheck={false}
          dir="ltr"
          value={typed}
          placeholder="1-3, 7"
          onChange={(event) => {
            setTyped(event.target.value);
            setWrong(null);
          }}
          aria-invalid={wrong ? true : undefined}
          aria-describedby={`${id}-note`}
          className={`h-12 min-w-0 flex-1 basis-32 rounded-full border-2 bg-ground px-4 text-lead placeholder:text-ink-quiet desk:h-14 desk:max-w-80 ${wrong ? "border-danger" : "border-line"}`}
        />
        <Button variant="secondary" type="submit">
          {t.keepWanted}
        </Button>
      </div>
      <div id={`${id}-note`} className="pt-1.5 text-note desk:text-small">
        {wrong ? (
          <p role="alert" className="font-bold text-danger">
            {t.wrongRange[wrong.reason](wrong.part, count)}
          </p>
        ) : (
          <p className="text-ink-quiet">{t.aboutRanges}</p>
        )}
      </div>
    </form>
  );
}

export function PagesPanel({
  t,
  sortable,
  files,
  pages,
  onMove,
  onRemove,
  onKeep,
  onTurn,
  onUndo,
  onMake,
  onFiles,
  onBack,
}: {
  t: MergeText;
  sortable: SortableText;
  files: PdfFile[];
  pages: PageList;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  onKeep: (places: number[]) => void;
  /** Must stay the same function, or every row is drawn again. */
  onTurn: (id: number) => void;
  onUndo: () => void;
  onMake: () => void;
  onFiles: () => void;
  /** Only when there is an earlier result, which is not lost. */
  onBack?: () => void;
}) {
  const [thumbnails] = useState(createThumbnails);
  useEffect(() => {
    thumbnails.start();
    return () => thumbnails.end();
  }, [thumbnails]);

  const { items, removed } = pages;
  const byId = useMemo(
    () => new Map(files.map((file) => [file.id, file])),
    [files],
  );
  const several = files.length > 1;

  // A list can have hundreds of rows. These stay the same functions, so only
  // the rows that change are drawn again.
  const nameOf = useCallback(
    ({ file, page }: PageItem) =>
      several
        ? t.pageOfFile(page + 1, byId.get(file)?.shown.name ?? "")
        : t.page(page + 1),
    [t, several, byId],
  );
  const picture = useCallback(
    ({ file, page, turns }: PageItem) => {
      const source = byId.get(file);
      const size = source?.info?.pages[page];
      return (
        source &&
        size && (
          <Thumbnail
            thumbnails={thumbnails}
            file={source.file}
            page={page}
            width={size.width}
            height={size.height}
            turns={turns}
          />
        )
      );
    },
    [byId, thumbnails],
  );
  const content = useCallback(
    ({ file, page }: PageItem) => (
      <>
        <p className="text-small desk:text-body">{t.page(page + 1)}</p>
        {several && (
          <FileName name={byId.get(file)?.shown.name ?? ""} fit="line" />
        )}
      </>
    ),
    [t, several, byId],
  );
  const tools = useCallback(
    ({ id }: PageItem, name: string) => (
      <IconButton icon="turn" label={t.turn(name)} onClick={() => onTurn(id)} />
    ),
    [t, onTurn],
  );

  const last = removed.at(-1);
  const [only] = last?.out ?? [];
  return (
    <NumberedSection title={t.pageOrder}>
      {items.length > 1 && (
        <RangeField t={t} count={items.length} onKeep={onKeep} />
      )}
      <LossNotes
        t={t}
        title={t.willChange}
        losses={lossesIn(picksFrom(files, pages).files)}
      />
      {items.length === 0 && <p>{t.noPages}</p>}
      <Actions>
        {items.length > 0 && (
          <Button onClick={onMake}>{t.makeFrom(items.length)}</Button>
        )}
        <Button variant="secondary" onClick={onFiles}>
          {t.backToFiles}
        </Button>
        {onBack && (
          <Button variant="secondary" onClick={onBack}>
            {t.backToEarlier}
          </Button>
        )}
      </Actions>
      <div>
        <UndoNote
          t={sortable}
          count={removed.length}
          onUndo={onUndo}
          text={
            last &&
            (last.out.length === 0
              ? t.orderChanged
              : last.out.length === 1 && !last.order
                ? `${t.removed} ${nameOf(only.item)}`
                : t.pagesRemoved(last.out.length))
          }
        />
        {items.length > 1 && <Caption>{sortable.howTo}</Caption>}
        {items.length > 0 && (
          <SortableList
            t={sortable}
            label={t.pageCount}
            items={items}
            keyOf={keyOf}
            nameOf={nameOf}
            onMove={onMove}
            onRemove={onRemove}
            picture={picture}
            tools={tools}
          >
            {content}
          </SortableList>
        )}
      </div>
    </NumberedSection>
  );
}
