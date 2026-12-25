import { memo, useCallback, useEffect } from "react";

import {
  Actions,
  Button,
  FileButton,
  IconButton,
} from "../../components/button";
import { FileName } from "../../components/file-name";
import { Icon } from "../../components/icon";
import { NumberedSection, StatusSection } from "../../components/sheet-section";
import { formatBytes } from "../../site/format-bytes";
import { problemOf } from "../shared/batch-panels";
import { BlobImage } from "../shared/blob-image";
import { shownSize } from "../shared/image-info";
import { accept, Caption, Size } from "../shared/image-parts";
import { useNearScreen } from "../shared/near-screen";
import { pdfLimits } from "../shared/pdf-limits";
import { PictureBox } from "../shared/picture-box";
import { RefusedList } from "../shared/refused-list";
import {
  SortableList,
  UndoNote,
  type SortableText,
} from "../shared/sortable-list";
import { isChecking } from "../shared/usable-list";
import { canTryAgain, type ImageItem, type ImageList } from "./images";
import type { PdfText } from "./text";

/** Asks for a small picture of the image, until the signal ends it. */
export type AskPicture = (item: ImageItem, signal: AbortSignal) => void;

/** A small picture, made when the row comes near the screen. */
const RowPicture = memo(function RowPicture({
  item,
  onAsk,
}: {
  item: ImageItem;
  onAsk: AskPicture;
}) {
  const [box, near] = useNearScreen<HTMLSpanElement>();
  const { info, picture, turns } = item;
  const wanted = near && Boolean(info) && !picture;
  useEffect(() => {
    if (!wanted) return;
    const asking = new AbortController();
    onAsk(item, asking.signal);
    return () => asking.abort();
  }, [wanted, item, onAsk]);

  const { width, height } =
    picture ?? (info ? shownSize(info) : { width: 1, height: 1 });
  return (
    <PictureBox boxRef={box} width={width} height={height} turns={turns}>
      {picture && near ? (
        <BlobImage
          blob={picture.blob}
          alt=""
          className="absolute inset-0 size-full"
        />
      ) : (
        <Icon name="image" />
      )}
    </PictureBox>
  );
});

const keyOf = ({ id }: ImageItem) => id;
const nameOf = ({ shown }: ImageItem) => shown.name;
const rowName = ({ shown }: ImageItem) => (
  <FileName name={shown.name} fit="line" />
);
const rowSize = ({ shown }: ImageItem) => (
  <Size text={formatBytes(shown.bytes)} />
);

export function ImagesPanel({
  t,
  sortable,
  number,
  images: { list, refused },
  onMove,
  onRemove,
  onTurn,
  onByName,
  onUndo,
  onAsk,
  onDropRefused,
  onTryAgain,
  onFiles,
  onMake,
  onBack,
}: {
  t: PdfText;
  sortable: SortableText;
  number: number;
  images: ImageList;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  /** These two must stay the same functions, or every row is drawn again. */
  onTurn: (id: number) => void;
  onAsk: AskPicture;
  onByName: () => void;
  onUndo: () => void;
  onDropRefused: (id: number) => void;
  onTryAgain: (id: number) => void;
  onFiles: (files: File[]) => void;
  onMake: () => void;
  /** Only when there is an earlier result, which is not lost. */
  onBack?: () => void;
}) {
  const picture = useCallback(
    (item: ImageItem) => <RowPicture item={item} onAsk={onAsk} />,
    [onAsk],
  );
  const tools = useCallback(
    ({ id }: ImageItem, name: string) => (
      <IconButton icon="turn" label={t.turn(name)} onClick={() => onTurn(id)} />
    ),
    [t, onTurn],
  );
  const { items, removed } = list;
  const count = items.length;
  // Until the first bytes are read, nobody knows if an image is too large.
  const checking = isChecking(items);
  const tooMany = count > pdfLimits.images;
  const last = removed.at(-1);
  const back = onBack && (
    <Button variant="secondary" onClick={onBack}>
      {t.backToEarlier}
    </Button>
  );
  return (
    <NumberedSection number={number} title={t.order}>
      {count === 0 && <p>{t.noImages}</p>}
      {tooMany && (
        <p role="alert" className="font-bold text-danger">
          {t.tooMany(count, pdfLimits.images)}
        </p>
      )}
      <Actions>
        {count > 0 && !tooMany && (
          <Button
            aria-disabled={checking || undefined}
            onClick={() => {
              if (!checking) onMake();
            }}
          >
            {checking ? t.checkingAll : t.make(count)}
          </Button>
        )}
        <FileButton
          variant={count > 0 ? "secondary" : "primary"}
          icon="plus"
          accept={accept}
          multiple
          onFiles={onFiles}
        >
          {t.add}
        </FileButton>
        {back}
      </Actions>
      <div>
        <UndoNote
          t={sortable}
          count={removed.length}
          onUndo={onUndo}
          text={
            last &&
            (last.out.length === 0 ? (
              t.orderChanged
            ) : (
              <span className="flex gap-2">
                {t.removed}{" "}
                <FileName name={last.out[0].item.shown.name} fit="line" />
              </span>
            ))
          }
        />
        {refused.length > 0 && (
          <div className="pb-3">
            <p role="status" className="font-bold text-danger">
              {t.refusedTitle}
            </p>
            <RefusedList
              t={t}
              items={refused}
              messageOf={(item) => messageOf(t, item)}
              canTryAgain={canTryAgain}
              onDrop={onDropRefused}
              onTryAgain={onTryAgain}
            />
          </div>
        )}
        {count > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <Caption>{sortable.howTo}</Caption>
            <span className="-mx-3">
              <Button variant="row" onClick={onByName}>
                {t.byName}
              </Button>
            </span>
          </div>
        )}
        {count > 0 && (
          <SortableList
            t={sortable}
            label={t.images}
            items={items}
            keyOf={keyOf}
            nameOf={nameOf}
            onMove={onMove}
            onRemove={onRemove}
            picture={picture}
            meta={rowSize}
            tools={tools}
          >
            {rowName}
          </SortableList>
        )}
      </div>
    </NumberedSection>
  );
}

/** Why an image cannot be used. */
export const messageOf = (t: PdfText, { shown, problem }: ImageItem) =>
  (problem && problemOf(t, { shown, state: problem })) ?? t.problems.failed;

/** Every chosen image has a problem. */
export function NoneUsablePanel({
  t,
  items,
  onTryAgain,
  onFiles,
}: {
  t: PdfText;
  items: ImageItem[];
  onTryAgain: (id: number) => void;
  onFiles: (files: File[]) => void;
}) {
  const alone = items.length === 1;
  return (
    <StatusSection
      tone="danger"
      title={alone ? messageOf(t, items[0]).title : t.noneUsable}
    >
      <RefusedList
        t={t}
        items={items}
        messageOf={(item) => messageOf(t, item)}
        canTryAgain={canTryAgain}
        alone={alone}
        onTryAgain={onTryAgain}
      />
      <Actions>
        <FileButton icon="image" accept={accept} multiple onFiles={onFiles}>
          {t.another}
        </FileButton>
      </Actions>
      <Caption>{t.notMadePdf}</Caption>
    </StatusSection>
  );
}
