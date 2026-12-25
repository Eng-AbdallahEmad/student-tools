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

Working rules are in `CLAUDE.md`, and the batches are in `PLAN.md`.
