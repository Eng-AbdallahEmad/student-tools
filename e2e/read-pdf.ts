import { readFileSync } from "node:fs";

import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

// Reads PDF files with another program than the one that made them.

export const pdfFixture = (name: string) =>
  new Uint8Array(readFileSync(`e2e/fixtures/pdf/${name}.pdf`));

export const openPdf = (bytes: Uint8Array) =>
  getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise;

/** The text, size and notes of every page. */
export async function readPdf(bytes: Uint8Array) {
  const doc = await openPdf(bytes);
  return Promise.all(
    Array.from({ length: doc.numPages }, async (_, index) => {
      const page = await doc.getPage(index + 1);
      const { items } = await page.getTextContent();
      const notes = (await page.getAnnotations()) as {
        subtype: string;
        dest?: unknown;
        url?: string;
      }[];
      const { width, height } = page.getViewport({ scale: 1 });
      const links = await Promise.all(
        notes.map(async ({ dest, url }) => {
          if (url) return url;
          const list = (
            typeof dest === "string" ? await doc.getDestination(dest) : dest
          ) as [{ num: number; gen: number }] | null;
          return list ? (await doc.getPageIndex(list[0])) + 1 : null;
        }),
      );
      return {
        text: items.map((item) => ("str" in item ? item.str : "")).join(" "),
        rotate: page.rotate,
        size: [Math.round(width), Math.round(height)],
        kinds: notes.map(({ subtype }) => subtype),
        links,
      };
    }),
  );
}

/** Every page as people see it, as the raw pixels. */
export async function drawPdf(bytes: Uint8Array): Promise<Buffer[]> {
  const { createCanvas } = await import("@napi-rs/canvas");
  const doc = await openPdf(bytes);
  const pages: Buffer[] = [];
  for (let number = 1; number <= doc.numPages; number += 1) {
    const page = await doc.getPage(number);
    const viewport = page.getViewport({ scale: 1.5 });
    const canvas = createCanvas(viewport.width, viewport.height);
    await page.render({
      canvas: null,
      canvasContext: canvas.getContext(
        "2d",
      ) as unknown as CanvasRenderingContext2D,
      viewport,
    }).promise;
    pages.push(canvas.data());
  }
  return pages;
}
