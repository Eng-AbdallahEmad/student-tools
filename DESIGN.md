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

**The Two Hands Rule.** Green is what the sheet printed. Graphite is what somebody filled in. Never fill a bubble in green.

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

### Named Rules

**The Natural Digits Rule.** Sizes and scores use `figure`, with natural digit widths. Equal-width digits look loose in Alexandria. Never use letter-spacing to fix digits, because it breaks Arabic letters.

**The Tail Room Rule.** Large headings use `heading`, which adds 0.28em below. The tail of "في" hangs low and must not touch the next line.

## Layout

One sheet, at most 1180px wide, with 14px edges on phones and 28px on wide screens. There is one breakpoint, at 900px. On wide screens a tool has its identity in a 320px column and its form beside it. On phones everything is one column, and the main button of a common state is visible without scrolling at 360 × 660px.

The timing marks sit in a band of 9px on phones and 36px on wide screens, on the reading edge: right in Arabic, left in English.

Sections touch and share a rule. Space inside a section is tight (12 to 18px), and help text below the tool is loose (32 to 44px).

Adverts come below the tool, inside the content edges, at a fixed height. Never two in view of the tool, and none while a tool works or after an error.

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
- **States:** hover changes the fill, press shrinks to 98.5%, and focus shows a 3px ink outline with a 3px gap.

### Numbered section

A tinted bar with a square number, then the content. The numbers are the order of filling in, so use them only for real steps. A choice between options uses the same bar as a `fieldset`.

### Status bar

The same bar, without a number: tint for working and success, warning tint for a cost, red for an error. Errors are announced at once, the others politely.

### Choice bubbles

Native radio buttons, 28px on phones and 34px on wide screens, inside a touch target of at least 44px. The chosen one is filled in pencil and its label turns bold.

### Quantity grid (signature)

One hundred bubbles, one percent each: 20 in a row on phones, 25 on wide screens. Filled is what is there, amber is above the wanted size, a faint outline is erased, and red after a red line is above a limit. When a result appears, the erased bubbles rub out once, in order, in under a second. With reduced motion they are simply erased.

### File name

The extension comes first, in its own tinted box. The name starts beside it in both languages. Long names lose whole words from the middle, and wide screens show more of them.

### Home answers

Each file problem is one answer with a letter bubble that fills on hover and focus. Study tools are a separate ruled list without letters, because they are not problems with a file.

### Drop area

The section tint with four black corner squares, like the marks that a scanner looks for. Wide screens only.

## Do's and Don'ts

### Do:

- **Do** use the quantity grid only for a real quantity, and say the same thing in words.
- **Do** design the Arabic page first, then check the English one.
- **Do** keep one figure on a screen: the size after, the score, or the percent done.
- **Do** say what happened to the original file after every result and error.
- **Do** put the way back first when an action lowers quality.

### Don't:

- **Don't** use letter-spacing, fake bold or italics on Arabic.
- **Don't** use bubbles for step numbers, bullets or decoration. The file order in PDF merge is the one exception, because the student sets that order.
- **Don't** add cards, shadows, gradients, icon tiles or pill badges.
- **Don't** add a second accent color. Brown, amber and red have fixed meanings.
- **Don't** cut a file name at its end. The end tells versions apart.
- **Don't** let a placeholder number or sample file reach production.
