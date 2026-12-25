# Build Plan

React only. Every tool runs inside the student's browser, so there is no server to pay for and no file to protect.
11 batches. One batch = one branch = one fresh Claude Code session.

## Setup (once)

Needs Node 22.22 or newer (`node -v`). Run one line at a time:

```bash
npx create-react-router@latest student-tools --yes
cd student-tools
npx impeccable install --providers=claude --scope=project
npx skills add anthropics/skills --skill frontend-design -a claude-code -y
npx skills add vercel-labs/agent-skills --skill web-design-guidelines -a claude-code -y
npx skills add emilkowalski/skill --skill emil-design-eng --skill break-ui -a claude-code -y
npm run dev
```

- Accept the design hook when the Impeccable installer offers it. It checks every UI file that Claude edits.
- If that installer fails, use `npx skills add pbakaus/impeccable --skill impeccable -a claude-code -y`. It installs the skill without the hook.
- Skills run with your agent's permissions. Read them before use, and review the changes before updating them.
- Put `CLAUDE.md` and this file in the project root. Commit them together with `.claude/skills` and `skills-lock.json`.
- Open `claude` in the project and type `/`. You should see `impeccable` in the list.

## The loop

1. `git switch -c batch-XX-name` from a clean `main`, then `/clear`.
2. Paste the batch prompt. For **PLAN FIRST** batches use plan mode, and read the plan before approving it.
3. Let Claude build until `npm run check` passes.
4. For any batch with UI:
   - `/impeccable audit <page>` and fix what it finds
   - `/break-ui <page>` with long Arabic text and long file names
   - `/impeccable polish <page>`
5. Do the **You check** steps yourself, on a real phone.
6. `/code-review`, merge, tick the batch.

If Claude gets the same thing wrong twice, stop correcting. Use `/rewind` or `/clear`, and put what you learned in a better prompt.

## Progress

**Release 1**
- [x] 01 Foundation, no styling
- [x] 02 Design direction
- [x] 03 Tool shell + image compress
- [x] 04 Image crop, resize, convert
- [x] 05 PDF merge/split + images to PDF
- [ ] 06 GPA calculator
- [ ] 07 Video compress
- [ ] 08 Content, SEO, legal pages
- [ ] 09 Launch

**Release 2**
- [ ] 10 Ads and consent
- [ ] 11 More student tools

---

## 01 Foundation, no styling: PLAN FIRST

```text
Read CLAUDE.md and PLAN.md. Do batch 01 only. Plan first.

Build the plumbing. Leave it visually plain on purpose: browser default look, no colors, no font choices. Design is batch 02.

- Remove the template's demo content. Set ssr: false and prerender every public page.
- Locales: /ar (default, RTL) and /en, with correct lang and dir in the prerendered HTML. "/" is a small prerendered page that sends people to /ar and still works without JavaScript.
- One typed registry of tools (slug, category, status, names, descriptions, FAQ in both languages). Home, tool pages, prerender list and later the sitemap all read from it.
- Seed the 8 release-1 tools: image compress, crop, resize, convert, PDF merge/split, images to PDF, GPA, video compress. An unfinished tool has no page and no link.
- Home page and tool page with real Arabic and English text, header, footer, and a language switch that keeps the current page.
- A real 404 page that hosts can serve with status 404.
- ESLint, Vitest, Playwright, and the "check" script from CLAUDE.md, also in GitHub Actions.
- .claude/settings.json that denies reading .env files and denies "git add ." and "git add -A". Merge with what is already there.

Test that the built HTML of each page contains its real text, lang and dir without running JavaScript.
```

**You check:** open "view source" on `/ar`. The Arabic text must be there.

## 02 Design direction: the batch that decides how the site looks

Take your time here. Do not accept the first result because it is "good".

**Step 1, product facts:**

```text
/impeccable init

Read CLAUDE.md and PLAN.md first. Facts for PRODUCT.md:
- Users: Egyptian and Arab university students, mostly on mid-range Android phones and slow connections, often minutes before a deadline.
- Job: the college portal refused my file, or the doctor wants one PDF, or a photo will not open. Fix it in under a minute.
- What is different: files never leave the phone, real Arabic, tools made for students. Free, no sign-up, funded by ads.
- Arabic RTL comes first, English second.
```

**Step 2, directions:**

```text
/impeccable shape the tool page (image compress) and the home page

This is a new visual world. The tool page is the main surface. The home page must belong to the same world.

Material from our users' world. It is evidence, not a look to copy literally: the photocopy shop beside the campus with its handwritten price signs, stapled lecture notes (malazem), highlighters, rubber stamps, exam answer booklets, bubble sheets, seat numbers, the timetable grid on the faculty wall.

Requirements:
- Show me 3 directions that differ in layout, type and color, not three palettes on one layout. Build each as a real page with real Arabic text, at 360 px and 1280 px.
- Follow the "usual AI look" list in CLAUDE.md. For each direction, say what a generic version would look like and how this one differs.
- Type: propose an Arabic display face and an Arabic text face for each direction, with an open license and self-hosted. Good ones to test, not a limit: Kufam, Rakkas, Lalezar, Reem Kufi, Marhey, Alexandria for display; Vazirmatn, Mada, Readex Pro, Zain, IBM Plex Sans Arabic for text. Show buttons, errors, file names and digits at 14 to 16 px.
- Color: name each color by its job (ground, ink, action, success, warning, danger) and give the contrast ratio of every text pair.
- One memorable idea per direction. Keep everything else quiet, because this is a tool people use in a hurry.
- Leave believable space for two ad blocks below the tool. The design must still look good with ads in it.

Stop after the directions. I choose.
```

**Step 3, after you choose:**

```text
I choose direction [number]. Change: [what you want different].

Build it for real on both pages in both languages, with every state of the tool page: empty, file chosen, working, done, error. Put the tokens in app/app.css. Then run /impeccable document to write DESIGN.md. Use frontend-design as a critic: list anything that still looks like a default choice, and fix it.
```

**You check, before merging:**
- Hide the logo. Would you still recognize the site?
- Show it to 3 students on their own phones for 5 seconds. Ask what the site does.
- Is the Arabic comfortable to read at the smallest size?
- If the answer to any of these is no, run step 2 again. Changing the design later costs much more.

## 03 Tool shell + image compress: PLAN FIRST

Every later tool copies this one.

```text
Read CLAUDE.md, DESIGN.md and PLAN.md. Do batch 03 only. Plan first.

1. The reusable tool shell from the approved design: file picker with drag and drop, file list, options, progress, cancel, result with size before and after, download, start again, clear errors. It works by touch and by keyboard, and announces progress to screen readers.
2. Image compress on top of it:
   - JPG, PNG and WebP, several files at once, ZIP for more than one.
   - A quality slider, or a target such as "under 500 KB" found by searching quality first and then reducing dimensions.
   - Runs in a Web Worker. Respects EXIF rotation. If the result is not smaller, say so and keep the original.

Playwright test: choose a fixture, download the result, check that it is smaller, and check that no network request carried the file.
```

**You check:** on a cheap Android phone, compress 5 camera photos to under 500 KB each.

**Decided:** quality goes down to 75% first, then the dimensions get smaller (order B). An image can have at most 24.5 MP and 25 MB. The half is for iPhones, whose 24 MP photos have 24.47. These two limits are a cautious choice, not a measured one.

## 04 Image crop, resize, convert

```text
Read CLAUDE.md, DESIGN.md and PLAN.md. Do batch 04 only. Reuse the tool shell and the image compress pattern.

- Crop: free or fixed ratios (1:1, 4:3, 16:9, 4x6 photo), rotate, pinch zoom.
- Resize: pixels or percent, ratio lock, warning when enlarging.
- Convert: JPG, PNG, WebP output, and HEIC input with a decoder loaded only when a HEIC file is chosen. Tell me the decoder's license before adding it. Transparent images converted to JPG get a white background, and the user is told.

Unit tests for the logic and one Playwright test per tool, including a real HEIC file.
```

**You check:** crop with your thumb, and convert a real iPhone photo.

**Decided:** HEIC photos open with the browser's own decoder when it has one. Otherwise the image tools load `libheif-js` 1.23.7 (LGPL-3.0), about 0.7 MB, as a separate and unmodified file. Its notice is `public/licenses/libheif.txt`, and a test keeps both on the same version. Compress, resize and crop save HEIC photos as JPG, also when the photo is already under the target or has the dimensions, because many places refuse HEIC.

Crop has one button that switches 4:3, 16:9 and 4×6 between upright and wide, so there is no separate 3:4.

## 05 PDF merge/split + images to PDF

```text
Read CLAUDE.md, DESIGN.md and PLAN.md. Do batch 05 only. Reuse the tool shell.

- Merge and split: page thumbnails, reorder by drag and by buttons, rotate, delete, ranges such as "1-3, 7".
- Images to PDF: A4 or fit to image, margins, page order.
- pdf-lib writes, PDF.js draws thumbnails. Render only visible pages.
- Encrypted, damaged and very large files get a clear message, never a frozen page.

Test range parsing, page order, rotation, an encrypted file and a 100-page file.
```

**You check:** merge real Arabic lecture notes. The text must look identical to the originals.

**Decided:** `pdf-lib` 1.17.1 (MIT) copies the pages, and `pdfjs-dist` 6.5.438 (Apache-2.0) draws the small pictures. The notice is `public/licenses/pdf-tools.txt`, and a test keeps it up to date.

- **Limits:** 50 MB and 500 pages for all PDF files together, and 100 images for one PDF, in `app/tools/shared/pdf-limits.ts`. They are a cautious choice, not measured on phones.
- **Lost in a new file:** bookmarks, and a valid signature. Form fields become fixed, with what was typed in them. The page says so before the work.
- **Images to PDF:** every image becomes a new JPG of 1 MB or less ("clearer") or 250 KB or less ("smaller file"), as far as it stays readable. This also takes out the place and time that a camera writes into a photo.

## 06 GPA calculator

```text
Read CLAUDE.md, DESIGN.md and PLAN.md. Do batch 06 only.

Semester and cumulative GPA by credit hours. Grading scales are data, not code: 4.0, 5.0, percentage, and a custom scale that the user can edit. Include "what do I need this semester to reach X?".

Save courses in localStorage only, with a clear button, and keep working if storage is blocked. Avoid floating point errors and show the formula. Write the calculation tests first: zero hours, failed course, repeated course, impossible target. Say in the UI that the university's own regulation is the final reference.
```

**You check:** enter a real transcript and compare it with the official GPA.

## 07 Video compress: PLAN FIRST

The hardest tool. The browser does the work with the phone's own video chip, so speed and results differ between devices.

```text
Read CLAUDE.md, DESIGN.md and PLAN.md. Do batch 07 only. Plan first.

Compress video in the browser with Mediabunny (WebCodecs). Read its current docs for the Conversion API.

- Output MP4 with H.264 and AAC. Check encoder support on the device first. If AAC is missing, look at the @mediabunny/aac-encoder extension. If H.264 is missing, explain it and suggest a browser that works.
- WebCodecs is controlled by bitrate, not CRF. Three levels: high, balanced (default), small (maximum 720p). Calculate the target from resolution, frame rate and the source bitrate, never above the source. Never upscale.
- Before starting, show the estimated size. During work, show progress and a cancel button that really stops. Ask the screen to stay awake.
- Do not load the whole file into memory. Test what size a mid-range phone can handle and set the limit from that.
- If the result is not smaller, say that the video is already compressed and keep the original.
- Keep rotation and audio sync.

Fixtures: portrait phone video, no audio, screen recording, odd dimensions, damaged file.
```

**You check:** a phone video, a recorded lecture and a WhatsApp video, on Android Chrome, on an iPhone and on a laptop. Watch the whole result once for audio sync.

## 08 Content, SEO, legal pages

```text
Read CLAUDE.md, DESIGN.md and PLAN.md. Do batch 08 only.

- Each tool page: how-to steps, a useful explanation, FAQ, related tools.
- Articles as Markdown files with a list page and article pages, linked both ways with tools, all prerendered.
- Unique title, description, canonical, hreflang (ar, en, x-default) and Open Graph image per page. Sitemap and robots.txt at build time. Breadcrumb and WebApplication structured data that matches the visible page.
- About, contact, privacy, terms. There is no backend, so give me the options for contact. Draft privacy from what the code really does, including future AdSense cookies, and mark what needs my decision.
- Measure Core Web Vitals, then fix. Target on mobile: LCP under 2.5 s, CLS under 0.1.

Then run /web-design-guidelines on all page types and fix the findings.
```

**You do:** write or carefully edit 10 to 15 useful Arabic articles. Claude can outline them, but the examples and the final wording should be yours.

## 09 Launch

```text
Read CLAUDE.md and PLAN.md. Do batch 09 only. Prepare the launch. Do not deploy yourself.

Write docs/deploy.md for static hosting of build/client: build command, Node version, a real 404 status for unknown URLs instead of the SPA fallback, long caching for hashed assets, security headers, custom domain. Before recommending a host, check that its free plan allows a commercial site with ads. Add privacy-friendly analytics that count tool started, completed and failed, with no file data.

List every step that I must do by hand, in order.
```

**You do:** follow the steps, add the site to Search Console, and share it with a few student groups.

---

## 10 Ads and consent

```text
Read CLAUDE.md, DESIGN.md and PLAN.md. Do batch 10 only.

- <AdSlot> as described in CLAUDE.md, two positions on tool and article pages, both below the tool area. It shows a labelled placeholder outside production.
- AdSense script, site verification and ads.txt from config.
- Prepare for Google's own consent message for visitors from the EEA, the UK and Switzerland. Nothing else that needs consent may load before it.

Test that ads never appear on error, waiting, legal or empty pages, never more than two per page, and never when disabled.
```

**You do:** apply to AdSense when the 8 tools are live and the pages are indexed. Turn ads on only after approval. Never click your own ads.

## 11 More student tools

```text
Read CLAUDE.md, DESIGN.md and PLAN.md. Do batch 11 only. Reuse the existing patterns.

- Extract audio from a video.
- PDF to images: choose pages, PNG or JPG, ZIP for more than one.
- Word and character counter that handles Arabic diacritics.
- QR code generator with PNG and SVG download.
- Study timer that stays accurate when the tab is in the background.
- APA and MLA citations. Check the license of any citation library first: citeproc is CPAL or AGPL. Tell me what that means for us and wait for my answer.
```

## Not possible without a server

- Word or PowerPoint to PDF with correct Arabic.
- Strong PDF compression.

Decide after launch, from what students ask for.

## Later

(Ideas that come up during a batch go here.)

- Final site name. "أدوات الطالب" / "Student Tools" is a working name, in `app/i18n/ar.ts` and `en.ts`.
- Site icon. There is none now, because the site name is not final. A filled answer bubble would fit the design.
- Keep the screen awake during a long batch of images, as batch 07 does for video. If the phone sleeps, the open image can end as "stopped", and "compress the rest" repeats it.
- Browsers inside apps such as Facebook may block downloads of files that the page made. Check on a phone before the launch.
- Batch 09: check if the host adds a trailing slash (`/ar` to `/ar/`). If it does, use that form in links and canonical URLs, to avoid a redirect on every page load.
- Batch 09: the host must serve `.mjs` files as JavaScript, or HEIC photos do not open. Check it on the real host.
- Batch 08: link to `/licenses/libheif.txt` and `/licenses/pdf-tools.txt` from the terms page too.
- PDF: split into several files at once, as a ZIP. Now a student takes out one group of pages at a time.
- PDF: a large view of one page, for pages that look alike in the small pictures.
- PDF: keep the bookmarks of the original files.
- Add `eslint-plugin-jsx-a11y` when it supports ESLint 10.
