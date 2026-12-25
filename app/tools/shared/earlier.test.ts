import { expect, test } from "vitest";

import { goBack, remember, type Remembered } from "./earlier";

interface Result extends Remembered<Result> {
  name: string;
}
const names = (result: Result | null) => [
  result?.name,
  ...(result?.earlier ?? []).map(({ name }) => name),
];

test("every result with a file is one step of the way back", () => {
  const first: Result = { name: "first" };
  const second: Result = { name: "second", earlier: remember(first, true) };
  const third: Result = { name: "third", earlier: remember(second, true) };

  // The same button goes around, and nothing falls out.
  let now: Result | null = third;
  const seen: (string | undefined)[] = [];
  for (let step = 0; step < 4; step += 1) {
    now = goBack(now?.earlier, now ?? undefined);
    seen.push(now?.name);
    expect(names(now).sort()).toEqual(["first", "second", "third"]);
  }
  expect(seen).toEqual(["second", "first", "third", "second"]);
});

test("a kept original never stands between the student and a file", () => {
  const first: Result = { name: "first" };
  const kept: Result = { name: "kept", earlier: remember(first, true) };
  expect(remember(kept, false).map(({ name }) => name)).toEqual(["first"]);
  // Alone, it is still the page to go back to.
  expect(remember<Result>({ name: "kept" }, false)).toHaveLength(1);
});

test("without an earlier result there is no way back", () => {
  expect(goBack<Result>(undefined, { name: "first" })).toBeNull();
  expect(goBack<Result>([])).toBeNull();
});
