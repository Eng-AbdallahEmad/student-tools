// node scripts/pdf-licenses.mjs: writes the notice for the packages that the PDF
// tools use, with the license texts of the installed versions. Run it after an
// update of pdf-lib or pdfjs-dist. A test checks that the notice is up to date.
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const notice = "public/licenses/pdf-tools.txt";

const read = (path) =>
  readFileSync(`node_modules/${path}`, "utf8").replaceAll("\r\n", "\n").trim();
const version = (name) => JSON.parse(read(`${name}/package.json`)).version;

/** Every package or part that reaches the browser, with its license files. */
const parts = [
  ["pdf-lib", "pdf-lib/LICENSE.md"],
  ["@pdf-lib/standard-fonts", "@pdf-lib/standard-fonts/LICENSE.md"],
  ["@pdf-lib/upng", "@pdf-lib/upng/LICENSE"],
  ["pako", "pako/LICENSE"],
  ["tslib", "tslib/LICENSE.txt"],
  ["pdfjs-dist", "pdfjs-dist/LICENSE"],
];
const files = [
  ["Foxit fonts", "pdfjs-dist/standard_fonts/LICENSE_FOXIT"],
  ["Liberation fonts", "pdfjs-dist/standard_fonts/LICENSE_LIBERATION"],
  ["jbig2.wasm, the build", "pdfjs-dist/wasm/LICENSE_PDFJS_JBIG2"],
  ["jbig2.wasm, the decoder", "pdfjs-dist/wasm/LICENSE_JBIG2"],
  ["openjpeg.wasm, the build", "pdfjs-dist/wasm/LICENSE_PDFJS_OPENJPEG"],
  ["openjpeg.wasm, the decoder", "pdfjs-dist/wasm/LICENSE_OPENJPEG"],
];

export const noticeText = () =>
  [
    `Software used by the PDF tools of this site

pdf-lib puts the pages of PDF files together. PDF.js (pdfjs-dist) draws the
small pictures of the pages, with the fonts and decoders that come with it.
None of these packages was changed. They were only bundled and minified.`,
    ...parts.map(([name, path]) => [`${name} ${version(name)}`, read(path)]),
    ...files.map(([name, path]) => [`${name} (pdfjs-dist)`, read(path)]),
  ]
    .map((part) =>
      Array.isArray(part)
        ? `${"=".repeat(60)}\n${part[0]}\n${"=".repeat(60)}\n\n${part[1]}`
        : part,
    )
    .join("\n\n") + "\n";

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  writeFileSync(notice, noticeText());
}
