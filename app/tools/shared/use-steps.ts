import { useEffect, useState } from "react";

type Next<State> = State | ((now: State) => State);

/** One step of a tool, with the work that belongs to it. */
export interface Step<State> {
  /** Ends the work of this step. Pass it to every job. */
  signal: AbortSignal;
  /** Changes what is on screen, but only while this step is the current one. */
  update: (next: Next<State>) => void;
}

/** The logic of useSteps, without React. */
export function createSteps<State>(setState: (next: Next<State>) => void) {
  let controller = new AbortController();
  const step = ({ signal }: AbortController): Step<State> => ({
    signal,
    update: (next) => {
      if (!signal.aborted) setState(next);
    },
  });
  return {
    /** Shows the next step, and ends everything that still runs for the old. */
    go(next: Next<State>): Step<State> {
      controller.abort();
      controller = new AbortController();
      setState(next);
      return step(controller);
    },
    current: () => step(controller),
    end: () => controller.abort(),
  };
}

/**
 * The state of a tool. It can only change by going to another step, or by the
 * current step itself, so a late answer about an old file has no way in.
 */
export function useSteps<State>(first: State) {
  const [state, setState] = useState(first);
  const [steps] = useState(() => createSteps<State>(setState));
  // Leaving the page ends the work.
  useEffect(() => () => steps.end(), [steps]);
  return [state, steps] as const;
}
