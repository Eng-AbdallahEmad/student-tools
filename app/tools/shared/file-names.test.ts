import { expect, test } from "vitest";

import { compressedName, readableName } from "./file-names";

test("an encoded Arabic name becomes readable", () => {
  expect(readableName(`${encodeURIComponent("واجب 1")}.jpg`)).toBe("واجب 1.jpg");
});

test.each([
  "50% done.jpg",
  "100%25%.jpg",
  "a%2Fb.jpg",
  "a%00b.jpg",
  "a%E2%80%AEgpj.exe.jpg",
  "%D9.jpg",
])("%s stays as it is", (name) => {
  expect(readableName(name)).toBe(name);
});

test("the download name says that it is the compressed copy", () => {
  expect(compressedName("photo.JPEG", "jpg")).toBe("photo-compressed.JPEG");
  expect(compressedName("لوحة v1.2.png", "jpg")).toBe(
    "لوحة v1.2-compressed.jpg",
  );
  expect(compressedName("صورة", "webp")).toBe("صورة-compressed.webp");
});
