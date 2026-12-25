# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Egyptian and Arab university students. Most use a mid-range Android phone on a slow connection, often minutes before a deadline.

They arrive with one problem to fix:

- The college portal refused my file.
- The professor ("الدكتور") wants one PDF.
- A photo will not open.

Arabic readers come first, English readers second.

## Product Purpose

Free web tools that fix a student's file, or answer a study question such as the GPA, in under a minute.

**Success:** most students who choose a file leave with a working result in under a minute. When goals compete, finished tasks come before return visits, search traffic and ad income.

## Positioning

- **Files never leave the student's device.** Every tool works inside the browser. There is no upload and no server that could receive a file.
- **Real Arabic.** Arabic is written and designed first, right to left. It is not a translation of an English site.
- **Made for students.** The tools, examples and words come from university life, not from general file conversion.
- Free, with no sign-up. Ads pay for it.

## Operating Context

- Mostly one hand on a phone, under time pressure, with files from the camera, WhatsApp or lecture notes. Laptops are used too.
- The result goes straight to a college portal, a professor or a classmate, so the student needs to see the final size and format.
- Students share useful links in WhatsApp and study groups.
- Many visitors land directly on a tool page and never see the home page.

## Capabilities and Constraints

- **Release 1 tools:** compress, crop, resize and convert images; merge and split PDF; images to PDF; compress video; GPA calculator. Compressing, cropping, resizing and converting images are live, and the others are planned. An unfinished tool is named on the home page as "قريبًا" / "Soon", with no page and no link.
- **No backend, accounts or database.** The site is prerendered static files.
- **The student's device does the work,** so speed and size limits differ between phones, most of all for video.
- **Not possible without a server:** Word or PowerPoint to PDF with correct Arabic, and strong PDF compression. Do not suggest that the site does these.
- **Video wording:** never promise "same quality" or "lossless". Say "no noticeable difference in most videos".
- **GPA wording:** the result is a guide. The university's own regulation is the final reference.
- **Ads:** at most two per page. Never inside or next to the tool area, and never on waiting, error, legal or empty pages. Ads are off until AdSense approves the site.
- **Privacy:** file names and sizes never appear in analytics or error reports.

**Undecided**

- The final site name.
- The contact method, since there is no backend.
- The largest video that a mid-range phone can handle. It will be measured in batch 07.

## Brand Commitments

- **Name:** "أدوات الطالب" / "Student Tools" is a working name and may change. Do not build the identity around it.
- **Assets:** no logo, icon or other brand asset exists.
- **Arabic voice:** simple Modern Standard Arabic that students in any Arab country understand, not a dialect.
- **Addressing the student:** gender-neutral where a natural wording exists. Buttons use nouns, such as "اختيار ملف" and "تنزيل". Use the singular when a neutral sentence would sound forced. The text written in batch 01 uses the masculine singular and still needs this change.
- **English voice:** short, plain sentences.

## Evidence on Hand

There is no confirmed evidence yet. **Do not invent any of these:**

- Upload limits or accepted formats of real university portals.
- Student quotes or feedback.
- User numbers, ratings, testimonials, press or university partnerships.
- Results measured on real phones.
- Sample files from students with permission to use them.

When a design needs a refused file, use a generic example such as "the file is larger than the allowed size". Name no university, and do not present the example as real.

## Product Principles

1. **Finish the task first.** Nothing comes between the student and a working file.
2. **Keep the privacy promise true, and say it plainly.** If a feature would send the file anywhere, it does not ship.
3. **Arabic decides.** When Arabic and English need different solutions, solve Arabic first.
4. **Be honest about results.** If a file did not get smaller, or a device cannot do the job, say so and keep the original.
5. **Assume a weak phone and a slow connection.** Load only what the student needs now.

## Accessibility & Inclusion

- WCAG AA contrast, visible keyboard focus, touch targets of at least 44 px, and reduced motion respected.
- Every tool works by touch and by keyboard, and announces progress to screen readers.
- Each tool is usable without scrolling on a 360 px wide phone.
- File names, sizes and ranges keep their correct order inside Arabic text.
