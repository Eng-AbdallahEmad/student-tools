import { expect, test } from "vitest";

import { maxInputBytes, maxPixels } from "./limits";
import { imageCompress } from "./meta";

test("the tool cannot go live before its limits are tested and set", () => {
  if (imageCompress.status === "live") {
    expect(maxInputBytes).toBeGreaterThan(0);
    expect(maxPixels).toBeGreaterThan(0);
  }
});
