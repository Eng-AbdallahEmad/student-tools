import { expect, test } from "vitest";

import { maxInputBytes } from "./limits";
import { imageCompress } from "./meta";

test("the tool cannot go live before its limit is tested and set", () => {
  if (imageCompress.status === "live") {
    expect(maxInputBytes).toBeGreaterThan(0);
  }
});
