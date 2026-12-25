# Student Tools

Free Arabic/English web tools for university students, funded by Google AdSense. React only: no backend, no accounts, no database. Work through `PLAN.md` one batch at a time.

## Commands

- Dev: `npm run dev`
- Full check: `npm run check` (types, ESLint, Vitest, build, Playwright). A batch is done only when this passes. Show the output.

## Architecture decisions

- React Router framework mode with `ssr: false`. Every public page is listed in `prerender`, so search engines and AdSense get full HTML. Output is static files in `build/client`.
- Locales are URL prefixes: `/ar` (default, RTL) and `/en`.
- Links between pages use `<Link reloadDocument>`: each page is a real page load, which keeps ads and analytics correct.
- **The user's file never leaves the browser.** No upload, and no file name or size in analytics or error reports. This is our main promise.
- Tool logic lives in plain TypeScript in `app/tools/<slug>/`, separate from React, so Vitest can test it. Heavy work runs in a Web Worker.
- Load heavy libraries (WASM, PDF.js, Mediabunny) with dynamic import, only after the user picks a file. Never touch `window` during prerender.
- Oldest supported browsers: Chrome 111, Safari 16.4, Firefox 128. Anything older gets a clear message, never a frozen page.
- 1 KB is 1000 bytes and 1 MB is 1,000,000 bytes everywhere, so a result under a limit passes on portals that count either way.
- Never add COOP/COEP headers: they can stop AdSense from loading.
- Articles and tool text are files in the repo, not a CMS.

## Design

`DESIGN.md` is the source of truth for color, type, spacing and motion. `PRODUCT.md` holds product facts. `docs/design/approved/` holds the approved mockups, also for tools that are not built yet.

Which skill does what:

- `impeccable` leads all design work: new screens, critique, audit, polish.
- `frontend-design` is a second opinion on direction. It never overrides `DESIGN.md`.
- `emil-design-eng` for press states, transitions and small interactions.
- `break-ui` to test finished screens with hard content.
- `web-design-guidelines` for the accessibility and UX review.
- If they disagree: my words, then `DESIGN.md`, then `impeccable`.

Do not produce the usual AI look. Unless `DESIGN.md` chose it on purpose, avoid:

- Purple or blue gradients, gradient text, glass effects, glowing shadows.
- Cream background with a serif headline and terracotta accent, or near-black with one neon accent.
- A centered hero with a badge above it and two buttons below it.
- Grids of identical rounded cards, each with an icon in a tinted square.
- Small labels above every heading, pill badges everywhere, emoji as icons, fade-up on scroll.
- Inter, Poppins, Cairo or Tajawal picked by habit.

Arabic is designed first, not mirrored from English:

- Never use letter-spacing, fake bold or fake italic on Arabic. Give it more line height than Latin.
- Logical CSS only: `ms-`, `me-`, `ps-`, `pe-`, `text-start`. Never `ml-`, `mr-`, `left-`, `right-`.
- Wrap file names, sizes and numbers with units in `<bdi>`.
- Judge every font on real Arabic interface text at small sizes, on a phone.

## UI rules

- Mobile first. The tool must be usable without scrolling on a 360 px wide phone.
- Colors and sizes come from theme tokens in `app/app.css`. No hex values in components.
- No hardcoded text in components. Use translation keys, in `ar` and `en` together.
- Visible keyboard focus, touch targets of at least 44 px, reduced motion respected, WCAG AA contrast.
- Never promise "same quality" or "lossless" for video. Say "no noticeable difference in most videos".

## Ads

- Ads render only through `<AdSlot>`, which is off unless `VITE_ADS_ENABLED=true` and always reserves its height.
- Never place a slot inside or next to the tool area, or on waiting, error, legal or empty pages. Maximum two per page.

## Git

- One branch per batch, small commits. Stage files by path. Never `git add .` or `git add -A`.
- Never commit `.env`. Do not push or deploy unless asked.

## Working rules

- Stay inside the current batch. Put other ideas under `Later` in `PLAN.md`.
- Ask before adding a package that the batch does not name. State its license.
- Read the installed version's docs or types before using a library. Do not guess an API.
- Never weaken or delete a test to make it pass.
- Look at a screenshot of every UI change, at 360 px and 1280 px, in both languages, before calling it done.
- When a batch is finished, tick it in `PLAN.md` and add any surprise worth remembering below.

## Gotchas

(Add here only what the code does not show.)

- A tool with status `planned` has a page only in `npm run dev` and in `build-preview/`, which is for tests. Never deploy `build-preview/`.
- React Router builds its SPA fallback from `/`, so that page must keep `<Scripts>` or the build fails. Only the 404 page can go without JavaScript.
- In `npm run dev`, unknown URLs log a hydration warning from React Router's own fallback. The built site serves `404.html` instead.
- In Arabic text the browser shows "4×6" as "6×4" and reverses "1-3, 7". Use `<bdi dir="ltr">` in components and `ltr()` in plain strings. `<bdi>` alone does not fix ranges.
- Playwright tests run on the built files, so rebuild before `npm run test:e2e`.
- The states of image compress live at `/ar/tools/image-compress/preview/<state>`, with sample data, in `npm run dev` and `build-preview/` only. `worst-case` is the regression page for hard file names and sizes.
- Large sizes and scores need the `figure` utility. `tabular-nums` makes Alexandria's digits look too far apart.
- A heading that contains `role="status"` or `role="alert"` has no accessible name. Put the live region around the heading.
- Safari cannot save WebP. It returns a PNG and no error, so check the type of the blob.
- Playwright's WebKit on Windows has no `OffscreenCanvas`, so it cannot test image compress as Safari. Use a real iPhone.
- An `OffscreenCanvas` without a context throws when it is saved.
- On Windows, Vitest finds no tests when the terminal stands in `d:\` instead of `D:\`. Use the capital letter.
- `<wbr>` breaks a line even inside `whitespace-nowrap`.
- Chrome clips an Arabic placeholder below the line and ignores its line height. Use `placeholder:overflow-visible`.
- iPhone photos in HEIC are Display P3. `libheif` gives the raw numbers, so tell the browser the color space, or the colors turn pale.
- PDF.js needs the `legacy` build for our oldest browsers. Its workers are imported with `?worker&url`, because not every host serves `.mjs` as JavaScript.
- Packages that load later or only in a worker belong in `optimizeDeps.include` in `vite.config.ts`.
- pdf-lib copies everything that a page leads to. Without `detachPages`, a deleted page stays hidden in the new file.
- pdf-lib tries every byte of a file that has no PDF objects, about 20 seconds for each MB. Check the start of the file first.
- An element loses the pointer when React moves it in the page. While dragging, the list holds the pointer, not the row.
- After an update of pdf-lib or pdfjs-dist, run `node scripts/pdf-licenses.mjs`.
- New image tools start from `app/tools/shared/image-batch-tool.tsx`. `image-crop` and `image-compress` have steps of their own.
- Do not trim the font files to the characters in our own text. Students type course names and choose files with any name.
