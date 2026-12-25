import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

import { locales } from "../app/i18n/locales";
import { publicPaths } from "../app/site/public-paths";
import { toolPath } from "../app/site/paths";
import { tools } from "../app/tools/registry";

// Checks the real build, the one that gets deployed.
const root = "build/client";
const files = readdirSync(root, { recursive: true, encoding: "utf8" }).map(
  (file) => file.replaceAll("\\", "/"),
);
const read = (file: string) => readFileSync(join(root, file), "utf8");

test("the build has exactly the public pages, / and 404.html", () => {
  const live = tools.filter((tool) => tool.status === "live");
  const expected = [
    "index.html",
    "404.html",
    ...publicPaths(live).map((path) => `${path.slice(1)}/index.html`),
  ];

  const html = files.filter((file) => file.endsWith(".html"));
  expect(html.sort()).toEqual(expected.sort());
});

test("no page links to an unfinished tool", () => {
  const planned = tools.filter((tool) => tool.status === "planned");
  for (const file of files.filter((name) => name.endsWith(".html"))) {
    for (const tool of planned) {
      for (const locale of locales) {
        expect(read(file)).not.toContain(toolPath(locale, tool.slug));
      }
    }
  }
});

test("phones do not download the text of every tool", () => {
  const scripts = files.filter((file) => file.endsWith(".js"));
  expect(scripts.length).toBeGreaterThan(0);
  for (const file of scripts) {
    for (const tool of tools) {
      expect(read(file)).not.toContain(tool.text.en.faq[0].answer);
    }
  }
});
