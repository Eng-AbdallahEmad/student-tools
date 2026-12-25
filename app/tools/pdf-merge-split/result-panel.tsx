import { Fragment, type ReactNode } from "react";

import { Actions, Button } from "../../components/button";
import { FileName } from "../../components/file-name";
import { StatusSection } from "../../components/sheet-section";
import { Caption } from "../shared/image-parts";
import { lookAlikes } from "../shared/look-alikes";
import { ResultFigures } from "../shared/result-figures";
import { LossNotes } from "./files-panel";
import type { LossPlaces } from "./files";
import { writeRanges } from "./ranges";
import type { MergeText } from "./text";

export interface NewFile {
  blob: Blob;
  name: string;
  pages: number;
  /** Which pages of the new file came from which file. */
  contents: { id: number; name: string; pages: number[] }[];
  losses: LossPlaces;
}

/** "1–12, 20". A line can break between two ranges, never inside one. */
export function PageRanges({ pages }: { pages: number[] }) {
  return (
    <bdi dir="ltr">
      {writeRanges(pages)
        .replaceAll("-", "–")
        .split(" ")
        .map((range, index) => (
          <Fragment key={index}>
            {index > 0 && " "}
            <span className="whitespace-nowrap">{range}</span>
          </Fragment>
        ))}
    </bdi>
  );
}

export function ResultPanel({
  t,
  file,
  onDownload,
  children,
}: {
  t: MergeText;
  file: NewFile;
  onDownload: () => void;
  /** The other actions. */
  children: ReactNode;
}) {
  const alike = lookAlikes(file.contents.map(({ name }) => name));
  return (
    <StatusSection tone="success" title={t.done}>
      <FileName name={file.name} />
      <ResultFigures t={t} pages={file.pages} bytes={file.blob.size} />
      <Actions>
        <Button icon="download" onClick={onDownload}>
          {t.download}
        </Button>
        {children}
      </Actions>
      <LossNotes t={t} title={t.hasChanged} losses={file.losses} />
      <table className="w-full">
        <thead className="text-note text-ink-quiet desk:text-small">
          <tr>
            <th scope="col" className="pb-1 text-start font-normal">
              {t.contents}
            </th>
            <th scope="col" className="ps-3 pb-1 text-start font-normal">
              {t.pageCount}
            </th>
          </tr>
        </thead>
        <tbody>
          {file.contents.map(({ id, name, pages }) => (
            <tr key={id} className="border-t-[1.5px] border-line align-top">
              <td className="w-full py-1.5">
                <FileName
                  name={name}
                  fit={alike.has(name) ? "whole" : "short"}
                />
              </td>
              <td className="min-w-16 py-1.5 ps-3 text-small desk:text-body">
                <PageRanges pages={pages} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Caption>{t.unchanged}</Caption>
    </StatusSection>
  );
}
