import { useEffect, useRef, type ReactNode } from "react";

/**
 * Holds the state of a tool that is on screen now. States change without a page
 * load, so this tells the people who cannot see it: the keyboard focus moves to
 * the title of the new state, and the live region, which is always on the page,
 * says how the work is going.
 */
export function ToolStage({
  state,
  announcement,
  children,
}: {
  /** A name that changes when another panel appears. */
  state: string;
  announcement: string;
  children: ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const shown = useRef(state);

  useEffect(() => {
    if (shown.current === state) return;
    shown.current = state;
    stage.current?.querySelector("h2")?.focus();
  }, [state]);

  return (
    <>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div ref={stage} className="desk:*:first:border-t-0">
        {children}
      </div>
    </>
  );
}
