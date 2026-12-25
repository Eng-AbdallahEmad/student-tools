import { formatBytes } from "../../site/format-bytes";
import { Size } from "./image-parts";

/** The two facts about a new PDF file: its pages and its size. */
export function ResultFigures({
  t,
  pages,
  bytes,
}: {
  t: { pageCount: string; size: string };
  pages: number;
  bytes: number;
}) {
  return (
    <dl className="flex flex-wrap gap-x-6 desk:gap-x-12">
      {[
        [t.pageCount, String(pages)],
        [t.size, formatBytes(bytes)],
      ].map(([label, value]) => (
        <div key={label}>
          <dt className="text-note text-ink-quiet">{label}</dt>
          <dd className="figure text-head desk:text-head-lg">
            <Size text={value} mayWrap />
          </dd>
        </div>
      ))}
    </dl>
  );
}
