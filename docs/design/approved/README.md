# Approved design: the bubble sheet

Approved for batch 02, with Alexandria for headings and Almarai for text. `pages/` holds the mockups, which open directly in a browser. `screenshots/` shows them at 360 px and 1280 px.

`DESIGN.md` is the source of truth for color, type and spacing. Use this folder for layout, states and behavior of tools that are not built yet.

| Batch | Mockups |
|---|---|
| 03 Image compress | `tool-*`, `en-tool-*` |
| 05 PDF merge | `merge-before`, `merge-done` |
| 06 GPA calculator | `gpa-course-open`, `gpa-fixed-result` |
| 08 and 11 | `home-14-tools` |

## Rules that the pictures do not show

- **Undo:** removing a file or a course needs an undo. The mockups remove nothing yet, so they do not show it.
- **100 bubbles:** use the grid only for a real quantity, one percent for each bubble. Never as decoration, and never next to choices.
- **Smaller with less clarity:** a secondary action, never automatic. The student sees a preview and a warning before the download.
- **GPA result on phones:** fixed at the bottom only while the tool area is on screen. It never covers an ad, a button or the keyboard focus. In the mockup it is `position: sticky` inside the tool section, with `scroll-padding` for focus.
- **GPA grades:** a finished course is one row with its filled grade bubble. Tapping it opens the choices as bubbles of at least 44 px.
- **PDF order:** files move by dragging and with buttons. Both renumber the bubbles.
- **Limits:** "رقم مؤقت" in the error mockup marks a number that is not tested yet. It must never reach production.

## Where the mockups are out of date

- The app closes up the digits in large sizes, and gives large headings more room below.
- English file names in an Arabic page start beside the extension box.
- The fonts in `pages/fonts/` cover less than the fonts in the app.
