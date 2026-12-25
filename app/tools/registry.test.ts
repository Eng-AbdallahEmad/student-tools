import { describe, expect, test } from "vitest";

import { locales } from "../i18n/locales";
import { publicPaths } from "../site/public-paths";
import { selectToolsWithPage, tools } from "./registry";

test("the release 1 tools are registered once each", () => {
  expect(tools.map((tool) => tool.slug).sort()).toEqual([
    "gpa-calculator",
    "image-compress",
    "image-convert",
    "image-crop",
    "image-resize",
    "images-to-pdf",
    "pdf-merge-split",
    "video-compress",
  ]);
});

describe.each(tools.map((tool) => [tool.slug, tool] as const))(
  "%s",
  (slug, tool) => {
    test("has a slug that is safe in a URL", () => {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    });

    test.each(locales)("has complete %s text", (locale) => {
      const { name, description, problem, privacy, steps, faq } =
        tool.text[locale];
      const all = [
        name,
        description,
        ...[problem, privacy].filter((text) => text !== undefined),
        ...(steps ?? []),
        ...faq.flatMap(({ question, answer }) => [question, answer]),
      ];

      expect(faq.length).toBeGreaterThan(0);
      for (const text of all) {
        expect(text.trim()).not.toBe("");
        expect(/\p{Script=Arabic}/u.test(text)).toBe(locale === "ar");
      }
    });

    test("keeps sizes and ranges in order inside Arabic text", () => {
      const outsideLtr = JSON.stringify(tool.text.ar).replace(
        /\u2066[^\u2069]*\u2069/g,
        "",
      );
      expect(outsideLtr).not.toMatch(/\d\s*[-×x]\s*\d/);
    });

    test("has the same content in every language", () => {
      const { ar, en } = tool.text;
      expect(Object.keys(en).sort()).toEqual(Object.keys(ar).sort());
      expect(en.faq).toHaveLength(ar.faq.length);
      expect(en.steps?.length).toBe(ar.steps?.length);
    });

    test("has an answer on the home page if it is a file tool", () => {
      expect(tool.text.ar.problem !== undefined).toBe(
        tool.category !== "study",
      );
    });

    test("never promises that a college accepts the file", () => {
      const text = JSON.stringify(tool.text);
      expect(text).not.toMatch(
        /يقبل[هـ]?ا? موقع|portal accepts|for the college portal/,
      );
    });
  },
);

test("a planned tool gets no page and no prerendered URL", () => {
  const live = { ...tools[0], slug: "live-tool", status: "live" as const };
  const planned = { ...tools[0], slug: "soon", status: "planned" as const };

  expect(publicPaths(selectToolsWithPage([live, planned], false))).toEqual([
    "/ar",
    "/ar/tools/live-tool",
    "/en",
    "/en/tools/live-tool",
  ]);
  expect(selectToolsWithPage([live, planned], true)).toHaveLength(2);
});
