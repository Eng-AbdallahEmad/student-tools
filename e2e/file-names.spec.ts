import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { input, openTool } from "./tool-helpers";

// A name must read in the same order as in every other program, whatever the
// page does to break its lines well.

const buffer = readFileSync("e2e/fixtures/pdf/arabic.pdf");

for (const [name, parts] of [
  ["محاضرة CS 101-final", ["CS", "101", "final"]],
  ["محاضرة CS101 week-3", ["CS101", "week", "3"]],
  ["Lab_2 report-v2.1 نهائي", ["Lab", "report", "v2"]],
  ["تقرير IMG-2026 page_4-b", ["IMG", "2026", "page", "4-b"]],
  ["واجب 14-12-2026 نهائي", ["14", "12", "2026"]],
] as const) {
  for (const locale of ["ar", "en"] as const) {
    test(`${locale}: ${name}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await openTool(page, "pdf-merge-split", locale);
      await input(page).setInputFiles([
        { name: `${name}.pdf`, mimeType: "application/pdf", buffer },
      ]);
      const shown = page.locator("main ol > li bdi:not([dir])").first();
      await expect(shown).toHaveText(name);
      // Where each part starts on the screen, from left to right.
      const starts = await shown.evaluate((element, wanted) => {
        const letters: { letter: string; node: Node; at: number }[] = [];
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const node = walker.currentNode;
          [...(node.textContent ?? "")].forEach((letter, at) =>
            letters.push({ letter, node, at }),
          );
        }
        const all = letters.map(({ letter }) => letter).join("");
        let from = 0;
        return wanted.map((part) => {
          const index = all.indexOf(part, from);
          from = index + part.length;
          const range = document.createRange();
          range.setStart(letters[index].node, letters[index].at);
          range.setEnd(letters[index].node, letters[index].at + 1);
          return range.getBoundingClientRect().left;
        });
      }, parts);
      expect(starts).toEqual([...starts].sort((a, b) => a - b));
    });
  }
}
