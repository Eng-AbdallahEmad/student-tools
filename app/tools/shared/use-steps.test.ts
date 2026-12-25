import { expect, test } from "vitest";

import { createSteps } from "./use-steps";

test("a step that is over can no longer change the screen", () => {
  let shown = "empty";
  const steps = createSteps<string>((next) => {
    shown = typeof next === "function" ? next(shown) : next;
  });
  const old = steps.go("old file");
  old.update("old file, working");
  expect(shown).toBe("old file, working");

  const next = steps.go("new file");
  expect(old.signal.aborted).toBe(true);
  old.update("old file, damaged");
  old.update((now) => `${now}, damaged`);
  expect(shown).toBe("new file");

  steps.current().update("new file, working");
  expect(shown).toBe("new file, working");
  steps.end();
  next.update("too late");
  expect(shown).toBe("new file, working");
});
