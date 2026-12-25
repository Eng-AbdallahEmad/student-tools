import { expect, test } from "vitest";

import { chosenFrom } from "../shared/image-file";
import type { ImageInfo, ImageType } from "../shared/image-info";
import { convert } from "./convert";
import type { Converted } from "./engine";

const options = {
  signal: new AbortController().signal,
  onProgress: () => {},
};
const info = (type: ImageType, more: Partial<ImageInfo> = {}): ImageInfo => ({
  type,
  width: 40,
  height: 30,
  mayBeTransparent: false,
  ...more,
});
const chosen = (name: string) => chosenFrom(new File(["abc"], name));
const never = () => Promise.reject(new Error("converted"));
const giving = (type: ImageType) => (): Promise<Converted> =>
  Promise.resolve({
    blob: new Blob(["x"]),
    bytes: 1,
    type,
    width: 40,
    height: 30,
    original: { width: 40, height: 30 },
    whitened: false,
  });

test("an image that has the type already is not saved again", async () => {
  expect(
    await convert(chosen("a.JPEG"), info("jpg"), "jpg", options, never),
  ).toEqual({ name: "kept" });
});

test("a wrong name is corrected without touching the image", async () => {
  const photo = chosen("photo.png");
  const done = await convert(
    photo,
    info("jpg", { turned: true }),
    "jpg",
    options,
    never,
  );
  if (done.name !== "done") throw new Error(done.name);
  expect(done.renamed).toBe(true);
  expect(done.version).toMatchObject({
    type: "jpg",
    width: 30,
    height: 40,
    changes: { type: { from: "PNG", to: "JPG" } },
  });
  expect(await done.version.blob.text()).toBe("abc");
});

test("a HEIC photo is converted, also when its name says JPG", async () => {
  const heic = info("jpg", { heic: { wideColor: true } });
  const done = await convert(
    chosen("IMG_1.jpg"),
    heic,
    "jpg",
    options,
    giving("jpg"),
  );
  expect(done).toMatchObject({
    name: "done",
    instead: undefined,
    version: { changes: { type: { from: "HEIC", to: "JPG" } } },
  });
});

test("another type than the wanted one is never silent", async () => {
  expect(
    await convert(chosen("a.png"), info("png"), "webp", options, giving("jpg")),
  ).toMatchObject({
    instead: "webp",
    version: { changes: { type: { from: "PNG", to: "JPG" } } },
  });
});
