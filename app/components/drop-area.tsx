import { useEffect, useState, type DragEvent, type ReactNode } from "react";

/** The four black squares that a scanner uses to find an answer sheet. */
const corners = [
  "top-3 start-3",
  "top-3 end-3",
  "bottom-3 start-3",
  "bottom-3 end-3",
];

/**
 * A place to drop files on wide screens. On phones only its content shows,
 * because there is nothing to drag there.
 */
export function DropArea({
  label,
  onFiles,
  children,
}: {
  label: string;
  onFiles?: (files: File[]) => void;
  children: ReactNode;
}) {
  const [over, setOver] = useState(false);

  // A file dropped just outside the area would open in the browser and take
  // the student away from the page.
  useEffect(() => {
    const ignore = (event: Event) => event.preventDefault();
    window.addEventListener("dragover", ignore);
    window.addEventListener("drop", ignore);
    return () => {
      window.removeEventListener("dragover", ignore);
      window.removeEventListener("drop", ignore);
    };
  }, []);

  const leave = (event: DragEvent<HTMLDivElement>) => {
    const next = event.relatedTarget;
    if (!(next instanceof Node && event.currentTarget.contains(next))) {
      setOver(false);
    }
  };

  return (
    <div
      data-over={over || undefined}
      className="grid outline-line data-over:outline-3 data-over:-outline-offset-3 desk:relative desk:min-h-57.5 desk:place-content-center desk:justify-items-center desk:gap-4 desk:bg-tint"
      onDragEnter={() => setOver(true)}
      onDragLeave={leave}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        const files = [...event.dataTransfer.files];
        if (files.length > 0) onFiles?.(files);
      }}
    >
      {corners.map((corner) => (
        <span
          key={corner}
          aria-hidden="true"
          className={`absolute hidden size-4 bg-ink desk:block ${corner}`}
        />
      ))}
      <p className="hidden text-title font-bold desk:block">{label}</p>
      {children}
    </div>
  );
}
