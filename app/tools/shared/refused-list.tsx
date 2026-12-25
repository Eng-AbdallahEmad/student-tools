import { Button } from "../../components/button";
import { FileName } from "../../components/file-name";
import { formatBytes } from "../../site/format-bytes";

export interface RefusedText {
  /** The title above the list. */
  refusedTitle: string;
  dropRefused: string;
  dropRefusedName: (name: string) => string;
  tryAgain: string;
  tryAgainName: (name: string) => string;
}

interface Refused {
  id: number;
  shown: { name: string; bytes: number };
}

/** Files that cannot be used, each with its reason and what helps. */
export function RefusedList<Item extends Refused>({
  t,
  items,
  messageOf,
  canTryAgain,
  alone,
  onDrop,
  onTryAgain,
}: {
  t: RefusedText;
  items: Item[];
  messageOf: (item: Item) => { title: string; text: string };
  /** The same file may work the next time. */
  canTryAgain: (item: Item) => boolean;
  /** One file that is all there is. The title above is about it. */
  alone?: boolean;
  onDrop?: (id: number) => void;
  onTryAgain: (id: number) => void;
}) {
  return (
    <ul
      role="list"
      aria-label={t.refusedTitle}
      className="border-y-[1.5px] border-line"
    >
      {items.map((item) => {
        const { id, shown } = item;
        const { title, text } = messageOf(item);
        const again = canTryAgain(item);
        return (
          <li
            key={id}
            className="border-t-[1.5px] border-line py-2.5 first:border-t-0"
          >
            <div className="flex justify-between gap-3">
              <FileName name={shown.name} fit="row" />
              <bdi dir="ltr" className="shrink-0 text-small desk:text-body">
                {formatBytes(shown.bytes)}
              </bdi>
            </div>
            <p className="text-note desk:text-small">
              {!alone && <strong className="text-danger">{title}. </strong>}
              {text}
            </p>
            {(again || onDrop) && (
              <div className="-ms-3 flex flex-wrap">
                {again && (
                  <Button
                    variant="row"
                    aria-label={t.tryAgainName(shown.name)}
                    onClick={() => onTryAgain(id)}
                  >
                    {t.tryAgain}
                  </Button>
                )}
                {onDrop && (
                  <Button
                    variant="row"
                    aria-label={t.dropRefusedName(shown.name)}
                    onClick={() => onDrop(id)}
                  >
                    {t.dropRefused}
                  </Button>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
