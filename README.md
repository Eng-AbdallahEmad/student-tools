# Student Tools

Free Arabic and English web tools for university students. Every tool runs in the browser, so files are never uploaded.

Needs Node 22.22 or newer, and Google Chrome for the browser tests.

```bash
npm install
npm run dev     # development server, also shows unfinished tools
npm run check   # types, lint, unit tests, builds and browser tests
npm run build   # static site in build/client
npm start       # serves build/client at http://localhost:4173
```

`build-preview/` is only for tests and for looking at the design. Never deploy it. To see every state of a tool, run `npm run dev` and use the links at the bottom of the tool page.

## Supported browsers

Chrome 111, Safari 16.4 and Firefox 128, or later. Vite and Tailwind already build for these versions. On an older browser, image compress shows a message that says so.

## Phone test (optional)

It finds the largest image that a weak phone can compress. The limits in `app/tools/image-compress/limits.ts` are a cautious choice and do not come from this test. Run it only to find out if they can be higher.

1. Connect the phone and the computer to the same Wi-Fi.
2. Run `npm run phone-test`. The first time, it also makes about 470 MB of test images in `limit-images/`. If Windows asks about the firewall, allow private networks.
3. On the phone, set the screen to stay on for 10 minutes, and leave your usual apps open.
4. Open the "Limit test" address in the browser and press Start.
5. If the page crashes, open it again and press Continue. It remembers which step crashed.
6. At the end, take a screenshot of the page.

A step passes when three runs finish in at most 20 seconds each. Each series stops at its first failure, and the suggested limit is one step below the highest that passed.

## Comparing quality (optional)

The order is decided: B, in `app/tools/image-compress/search.ts`. To look at the others again, put photos in `test-photos/` and run `npm run compare-crops`. It writes crops of three orders, side by side, to `test-photos/compare/index.html`. Git ignores the whole folder.

Working rules are in `CLAUDE.md`, and the batches are in `PLAN.md`.
