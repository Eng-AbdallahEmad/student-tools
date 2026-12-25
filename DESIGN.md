---
name: Student Tools
description: File and study tools drawn like a printed exam answer sheet, Arabic first.
colors:
  ground: "#ffffff"
  tint: "#dcf3e6"
  line: "#0b7048"
  ink: "#24262d"
  ink-quiet: "#50535c"
  action: "#0b7048"
  action-strong: "#085436"
  on-action: "#ffffff"
  pencil: "#33353d"
  erased: "#d3e2da"
  success: "#0b7048"
  warning: "#7a4300"
  warning-tint: "#ffedc2"
  warning-mark: "#c97a00"
  danger: "#b3121f"
typography:
  hero:
    fontFamily: "Alexandria, Noto Kufi Arabic, system-ui, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 700
    lineHeight: 1.4
  head-lg:
    fontFamily: "Alexandria, Noto Kufi Arabic, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: 1.4
  head:
    fontFamily: "Alexandria, Noto Kufi Arabic, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.5
  title-lg:
    fontFamily: "Alexandria, Noto Kufi Arabic, system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 700
    lineHeight: 1.5
  title:
    fontFamily: "Alexandria, Noto Kufi Arabic, system-ui, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 700
    lineHeight: 1.5
  figure-lg:
    fontFamily: "Alexandria, Noto Kufi Arabic, system-ui, sans-serif"
    fontSize: "4.125rem"
    fontWeight: 700
    lineHeight: 1.15
  figure:
    fontFamily: "Alexandria, Noto Kufi Arabic, system-ui, sans-serif"
    fontSize: "2.625rem"
    fontWeight: 700
    lineHeight: 1.2
  lead:
    fontFamily: "Almarai, Noto Sans Arabic, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.7
  body:
    fontFamily: "Almarai, Noto Sans Arabic, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.75
  small:
    fontFamily: "Almarai, Noto Sans Arabic, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
  note:
    fontFamily: "Almarai, Noto Sans Arabic, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.65
rounded:
  none: "0px"
  full: "9999px"
spacing:
  edge-phone: "14px"
  edge-desk: "28px"
  touch: "44px"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.on-action}"
    typography: "{typography.lead}"
    rounded: "{rounded.full}"
    padding: "8px 18px"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.action-strong}"
  button-secondary:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "8px 20px"
    height: "48px"
  button-secondary-hover:
    backgroundColor: "{colors.tint}"
  button-caution:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.warning}"
    rounded: "{rounded.full}"
    padding: "8px 20px"
    height: "48px"
  step-number:
    backgroundColor: "{colors.action}"
    textColor: "{colors.on-action}"
    rounded: "{rounded.none}"
    size: "28px"
  choice-bubble:
    backgroundColor: "{colors.ground}"
    rounded: "{rounded.full}"
    size: "28px"
  choice-bubble-checked:
    backgroundColor: "{colors.pencil}"
  order-bubble:
    textColor: "{colors.line}"
    rounded: "{rounded.full}"
    size: "38px"
  grade-bubble:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.line}"
    rounded: "{rounded.full}"
    size: "46px"
  grade-bubble-checked:
    backgroundColor: "{colors.pencil}"
    textColor: "{colors.ground}"
  extension-box:
    backgroundColor: "{colors.tint}"
    textColor: "{colors.line}"
    typography: "{typography.note}"
    rounded: "{rounded.none}"
---

# Design System: Student Tools

## Overview

**Creative North Star: "The Answer Sheet"**

Every student in our audience has filled in a machine-read answer sheet: one green printing ink on white, black timing marks down the edge, and round bubbles filled in with a pencil. The site borrows that sheet's order. A tool is a short form with numbered questions, a choice is a bubble, and the result is drawn in the same bubbles.

The idea does real work. One hundred bubbles stand for the whole file, and compressing it erases them. Everything around that idea stays quiet, because people use these tools in a hurry, on a phone, minutes before a deadline.

The site name is not final, so nothing depends on it. The marks, the rules and the bubbles are the identity.

The home page, the four image tools and the two PDF tools are built. The GPA calculator is approved as a mockup in `docs/design/approved/`, and this file marks its parts **approved, not built**.

**Key Characteristics:**

- One printing ink (green) on white, and one pencil (graphite) for what the student or the tool filled in.
- Black timing marks down the reading edge of every page.
- Ruled sections with square step numbers. No cards, no shadows.
- Bubbles for answers and real quantities, and for nothing else.
- Arabic first: right to left, taller lines, natural letter shapes.

## Colors

A one-ink print: green carries structure and action, graphite carries what was filled in, and the other colors appear only when something needs attention.

### Primary

- **Sheet Green** (`line`, `action`, `success`: #0b7048): rules, step numbers, links, the main button and a met target. 6.1:1 on white.
- **Pressed Green** (`action-strong`: #085436): hover on the main button.
- **Section Tint** (`tint`: #dcf3e6): the bar of a section, the drop area, the extension box and row hover.

### Secondary

- **Warning Brown** (`warning`: #7a4300) on **Warning Tint** (`warning-tint`: #ffedc2): a result with a cost, such as a missed target.
- **Over-target Amber** (`warning-mark`: #c97a00): only bubbles above the wanted size. Never text.
- **Stop Red** (`danger`: #b3121f): an error bar with white text, and bubbles above a limit.

### Neutral

- **Print Black** (`ink`: #24262d): text and timing marks. 15.1:1 on white.
- **Quiet Ink** (`ink-quiet`: #50535c): captions and unfinished tools. 7.7:1 on white.
- **Pencil** (`pencil`: #33353d): filled bubbles and text selection.
- **Erased** (`erased`: #d3e2da): the outline of an erased bubble. Decorative, never the only way to say something.
- **Paper** (`ground`: #ffffff).

### Named Rules

**The Two Hands Rule.** Green is what the sheet printed. Graphite is what somebody filled in. Never fill a bubble in green. Amber and red bubbles exist only in the quantity grid.

**The Words Too Rule.** Color and bubbles never carry a message alone. The same fact always stands in text beside them.

## Typography

**Display Font:** Alexandria 700 (with Noto Kufi Arabic)
**Body Font:** Almarai 400 and 700 (with Noto Sans Arabic)

Alexandria is bold and printed-looking, with a normal final yeh. Almarai stays clear at 14px. Both are self-hosted and cover the whole Arabic alphabet, diacritics, both digit sets and Latin.

### Hierarchy

- **Hero** (700, 56px, 1.4): the question on the home page, wide screens only.
- **Head** (700, 28px on phones, 44px on wide screens): the name of a tool.
- **Title** (700, 21px on phones, 26px on wide screens): sections of help text.
- **Figure** (700, 42px on phones, 66px on wide screens): the one number that matters on the screen.
- **Lead** (400 or 700, 18px): introductions on wide screens, and the main button.
- **Body** (400, 16px, 1.75): everything else. At most 62 characters in a line.
- **Small** (15px) and **Note** (14px): file names, labels and captions. Nothing is smaller than 14px.

### Arabic Type

Arabic is set first. English follows the same sizes.

- **Line height:** 1.75 for body text and at least 1.4 for headings. Only a figure, which holds Latin digits, goes tighter.
- **Letter shapes:** no letter-spacing, no fake bold and no italics. Weights are the real files: 400 and 700.
- **Final yeh:** a display font must draw "في" with a normal final yeh, dots below. Kufam was rejected for this. Check "في", "التي" and "علي" before changing a font.
- **Coverage:** the whole alphabet, diacritics and both digit sets, because students type course names and choose files with any name.
- **Digits:** the interface writes Latin digits, as in "500 KB". Arabic digits must still display correctly in names and typed text.
- **Mixed direction:** sizes, ranges and grades keep their left-to-right order, with `<bdi dir="ltr">` in components and `ltr()` in plain strings. Without it, "1-3, 7" appears reversed.
- **Alignment:** text starts at the reading edge. Use logical classes only (`ps-`, `me-`, `text-start`).
- **Voice:** buttons are nouns, such as "اختيار الصور" and "تنزيل الصورة". They fit any reader and stay short.

### Named Rules

**The Natural Digits Rule.** Sizes and scores use `figure`, with natural digit widths. Equal-width digits look loose in Alexandria. Never fix digits with letter-spacing, because it breaks Arabic letters.

**The Tail Room Rule.** Large headings use `heading`, which adds 0.28em below. The tail of "في" hangs low and must not touch the next line.

## Layout

One sheet, at most 1180px wide, with 14px edges on phones and 28px on wide screens. There is one breakpoint, at 900px. On wide screens a tool has its identity in a 320px column and its form beside it. On phones everything is one column, and the main button of a common state is visible without scrolling at 360 × 660px.

The timing marks sit in a band of 9px on phones and 36px on wide screens, on the reading edge: right in Arabic, left in English.

Sections touch and share a rule. Space inside a section is tight (12 to 18px), and help text below the tool is loose (32 to 44px).

Adverts come below the tool, inside the content edges, at a fixed height. At most two on a page, never beside the tool, and none while a tool works or after an error.

## Elevation & Depth

Flat. There are no shadows, gradients or blur anywhere. Order comes from rules and from the tint.

## Shapes

Two shapes only. **Square** for structure: sections, step numbers, the extension box, images, corner marks. **Round** for anything a student fills in or presses: bubbles and buttons.

Main rules are 2px. Rules between rows of one list are 1.5px. Dashed outlines mean "not ready": an unfinished tool or a reserved advert.

## Components

### Buttons

Long rounded bubbles.

- **Primary:** green, white 18px bold text, at least 56px high. One in each state.
- **Secondary:** white with a 2px green outline, at least 48px high.
- **Caution:** white with a brown outline, for actions with a cost. Never the main action, never automatic.
- **Row:** green text with a small icon and no outline, 44px high. Only for an action that repeats in every row of a list.
- **States:** hover changes the fill, press shrinks to 98.5%, and focus shows a 3px ink outline with a 3px gap. In high-contrast mode every button keeps a visible border, and choice bubbles become the browser's own radio buttons.

### Numbered section

A tinted bar with a square number, then the content. The numbers are the order of filling in, so use them only for real steps. A choice between options uses the same bar as a `fieldset`.

### Other size

The fourth choice opens one row below the bubbles: a typed size in KB, or a quality slider, with a text link that changes between them. One at a time, so the main button stays near the first screen.

- The field is a 44px rounded outline, like a button, because the student fills it in. It accepts Arabic and Latin digits.
- A missing or wrong number is asked for only after the main button is pressed: a red outline, one line of text, and the focus in the field.
- The slider is the browser's own, in green.

### Typed numbers

The same 44px rounded field as in "Other size", with its name above it when there are two side by side. The lock between width and height is the browser's own checkbox, in green. With a locked ratio, the second field shows what follows from the first, or "تلقائي" when several images have different ratios.

### Crop editor

The image lies on the section tint. The frame is a double line, white and ink, so it shows on every photo, and its handles are the black corner squares of a scanner, 18px in a 44px target. The rest of the image is darkened with ink at 60%.

- **Touch:** one finger moves the frame, a corner or the view. Two fingers zoom. At the edge of the stage the image moves on under the finger. The page never scrolls or zooms from here.
- **Keyboard:** the frame and each corner are buttons that the arrow keys move, and Shift makes the steps one pixel.
- **Phones:** the title of the editor moves to the top of the screen, and everything from there to the main button fits below it.
- **Tools:** turn and zoom are icon buttons of 44px, because their signs are known. Every other action keeps its word.
- **Upright or wide:** a row button beside the caption switches the chosen ratio, and the name under its bubble follows, from "4:3" to "3:4". It is not there for a free frame or a square, and its line keeps its height, so the page never jumps.
- A square for a profile photo is a full square. No circle is drawn on it.

### Status bar

The same bar, without a number: tint for working and success, warning tint for a cost, red for an error. Errors are announced at once, the others politely. The keyboard focus moves to this bar when the state changes.

When the original is kept, the bar is green if the file was already small enough, and warning if it could not get smaller. A HEIC photo always becomes a JPG, and the page says so before and after. That JPG can be larger than the original. Then there is no quantity grid, and nothing calls it smaller.

Every error says what happened, what may help, and that the original has not changed.

### Bubbles

The same circle does different jobs, so its size, its content and its fill always say which job it is.

| Bubble | Job | Inside | Size | Filled in pencil when | Status |
|---|---|---|---|---|---|
| **Choice** | Pick one option from a few | Empty, label below | 28px, 34px wide | It is chosen | Built |
| **Letter** | Name one answer on the home page | أ, ب, ج or A, B, C | 38px, 48px wide | Hover, focus and press | Built |
| **Order** | Show and change a file's place | 1, 2, 3 | 38px, 48px wide | Only while the file is dragged | Built |
| **Grade** | Pick a grade, then show it | A, B+, C | 46px, 38px in a closed row | It is chosen, and always in a closed row | Approved, not built |
| **Quantity** | Show one percent | Empty | As wide as the grid allows | That percent is there | Built |

- **Choice bubbles** are native radio buttons. The label sits outside the circle and turns bold when chosen, and the bubble and label together are the touch target. Use them for up to four short options, or five or six when each is as short as "4:3".
- **Order bubbles** are not a choice. They stay outlined, because a position is not an answer. See "Ordered list".
- **Grade bubbles** are also radio buttons, but the grade is inside the circle, as on a real sheet, so the circle itself is the 46px touch target. A finished course closes to one row with its filled 38px bubble. Tapping the row opens the choices. Removing a course needs an undo.
- **Quantity bubbles** are never touched. They are hidden from screen readers, and the same fact stands in text.

Never put two kinds side by side inside one control or section. An empty quantity grid beside choice bubbles looks like a hundred more choices. Different sections of the same page may use different kinds.

### Quantity grid (signature)

One hundred bubbles, one percent each: 20 in a row on phones, 25 on wide screens.

**Use it only for a real quantity that is part of a whole:**

- the size of a chosen file, with all one hundred filled
- the progress of the work
- the size left after compressing, where the erased bubbles are what was saved
- a result above the wanted size, with the extra in amber
- a file above a limit, with the extra in red after a red line

**Do not use it** when nothing is measured yet, for a score, a count of pages or files, a step in a process, a loading state without a real percent, or decoration. PDF merge and the GPA calculator have no grid for this reason, so merging shows its percent as a figure only.

Round to whole percents, but never show a file as nothing: one bubble always stays. When that bubble stands for less than 1%, the caption says the true value, such as "أقل من 1%". Round the wanted size down, never in our favor.

When a result appears, the erased bubbles rub out once, in order, in under a second. With reduced motion they are simply erased.

### Fixed result bar (approved, not built)

On phones, the GPA stays at the bottom only while the tool area is on screen. It belongs to the tool section, so it leaves with it, and never covers an advert, a button or the keyboard focus.

### File name

The extension comes first, in its own tinted box. The name starts beside it in both languages. Long names lose whole words from the middle, and wide screens show more of them.

Above the main button of a chosen file, the name takes one line in any width. Only its start is cut, so the extension and the end stay visible. In a list, two names that would look the same after shortening are shown in full.

### Several images

The same steps as for one image, with a ruled list below the buttons. The main button stands above the list, because the list has no end.

- **Row:** the name, then the size before and after, then its download button. Anything that the student did not ask for stands below: a new type, new dimensions, a missed target, or a problem with what helps.
- **Working:** one grid for the whole batch, and "الصورة 3 من 10" in text. Finished rows can be downloaded at once.
- **Cancel:** finished images stay. The bar is a warning that says how many are ready, and a second button compresses the rest.
- **Problems:** one bad image never stops the others. A problem that would stop every image, such as a lost connection, is shown once in the red bar.
- **ZIP:** the main button when at least two images are ready and one of them was compressed. It also holds the originals that were kept, and the page says so.

### Ordered list

Files, pages or images whose order the student decides. One list for all tools.

- **Row:** the order bubble, a grip, the name or a picture, then 44px buttons for up, down and remove. On phones the grip and the buttons stand in a second line.
- **Moving:** dragging by the grip, or the arrows. Every bubble renumbers at once. After an arrow, the focus stays on it, and a screen reader hears the new place. The rest of the row scrolls the page as usual.
- **Removing** needs no question, because one line with "تراجع" brings it back to its place. It can be used once for each removal.
- **Pictures** are 88px at most and lie in a square, so turning one moves nothing else. They are only there to recognise a page.
- **Main button:** below the list for whole files, as in the mockup. Above it for pages and images, because those lists have no end.
- **Refused files** leave the list, so its numbers stay true. They stand beside it with the reason, and the others can still be used.

### PDF files

- Before merging, the page says what the new file loses, such as a signature, and names the files by their numbers. The result says it again.
- "1-3, 7" is a typed field like the others. It keeps only those pages, in that order.
- The result shows two figures, pages and size, because the student needs both. This is the one exception to one figure on a screen.

### Home answers

Each file problem is one answer with a letter bubble that fills on hover and focus. Study tools are a separate ruled list without letters, because they are not problems with a file.

### Drop area

The section tint with four black corner squares, like the marks that a scanner looks for. A file held over it draws a 3px green outline. Wide screens only.

## Do's and Don'ts

### Do:

- **Do** use the quantity grid only for a real quantity, and say the same thing in words.
- **Do** design the Arabic page first, then check the English one.
- **Do** keep one figure on a screen: the size after, the score, or the percent done.
- **Do** say what happened to the original file after every result and error.
- **Do** put the way back first when an action lowers quality.

### Don't:

- **Don't** use letter-spacing, fake bold or italics on Arabic, or a display font with an unusual final yeh.
- **Don't** use bubbles for step numbers, bullets or decoration. Steps have square numbers. Order bubbles are different: the student sets that order.
- **Don't** show the quantity grid before there is something to measure, or next to choices.
- **Don't** add cards, shadows, gradients, glass effects, icon tiles or pill badges.
- **Don't** put a small label above a heading, or center a hero with two buttons.
- **Don't** use a stock spinner. Show the real percent.
- **Don't** add a second accent color. Brown, amber and red have fixed meanings.
- **Don't** cut a file name at its end. The end tells versions apart.
- **Don't** promise that a college will accept a file, or that quality is unchanged.
- **Don't** let a placeholder number or sample file reach production.
