---
name: Transcript Key Questions
description: A lecture revision quiz printed as an Indian Railways reservation slip, one question per stop.
colors:
  paper: "#f6e3de"
  slip: "#fbf0ec"
  slip-hover: "#fff7f4"
  print: "#2f2a7a"
  print-deep: "#241f63"
  print-soft: "#5b5698"
  print-faint: "rgba(47, 42, 122, 0.28)"
  ink: "#1f1d2b"
  ink-soft: "#3b3752"
  cnf: "#1e7a45"
  cnf-tint: "#e3f1e8"
  miss: "#b8312a"
  miss-tint: "#f8dcd8"
  miss-ink: "#7d1f1a"
typography:
  score:
    fontFamily: "ui-monospace, SF Mono, Menlo, Consolas, monospace"
    fontSize: "64px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 650
    lineHeight: 1.25
  question:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.38
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
  body-small:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.45
  strip:
    fontFamily: "ui-monospace, SF Mono, Menlo, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.06em"
  field-label:
    fontFamily: "ui-monospace, SF Mono, Menlo, Consolas, monospace"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.08em"
  field-value:
    fontFamily: "ui-monospace, SF Mono, Menlo, Consolas, monospace"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0.02em"
    fontFeature: "tnum"
  stamp:
    fontFamily: "ui-monospace, SF Mono, Menlo, Consolas, monospace"
    fontSize: "15px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "0.12em"
  mark:
    fontFamily: "ui-monospace, SF Mono, Menlo, Consolas, monospace"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1
rounded:
  slip: "4px"
  cell: "3px"
  stop: "50%"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  gutter: "14px"
  lg: "18px"
components:
  button-primary:
    backgroundColor: "{colors.print}"
    textColor: "#ffffff"
    typography: "{typography.body}"
    rounded: "{rounded.slip}"
    padding: "9px 16px"
  button-primary-hover:
    backgroundColor: "{colors.print-deep}"
  button-primary-disabled:
    backgroundColor: "{colors.print-faint}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.print}"
    rounded: "{rounded.slip}"
    padding: "9px 16px"
  button-ghost-hover:
    backgroundColor: "{colors.slip}"
  option:
    backgroundColor: "{colors.slip}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.slip}"
    padding: "9px 10px"
  option-hover:
    backgroundColor: "{colors.slip-hover}"
  option-correct:
    backgroundColor: "{colors.cnf-tint}"
    textColor: "{colors.ink}"
  option-wrong:
    backgroundColor: "{colors.miss-tint}"
    textColor: "{colors.ink}"
  option-dim:
    backgroundColor: "{colors.slip}"
    textColor: "{colors.ink-soft}"
  mark-cell:
    textColor: "{colors.print}"
    typography: "{typography.mark}"
    rounded: "{rounded.cell}"
    size: "22px"
  slip-panel:
    backgroundColor: "{colors.slip}"
    textColor: "{colors.ink}"
    rounded: "{rounded.slip}"
  stepper-input:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
    width: "48px"
    height: "34px"
  error:
    backgroundColor: "{colors.miss-tint}"
    textColor: "{colors.miss-ink}"
    typography: "{typography.body-small}"
    rounded: "{rounded.slip}"
    padding: "10px 12px"
---

# Design System: Transcript Key Questions

## Overview

**Creative North Star: "The Rail Reservation Slip"**

The product is printed, not rendered. Every screen is a pink security-paper ground carrying a lighter slip panel ruled in ink-violet, the way an Indian Railways reservation form is printed in one ink on tinted stock. A lecture is a journey and each question is a stop on it: the route strip fills in green and red as stops are confirmed or missed, and each answer is struck with a rubber stamp. Progress reads as a form being completed by the clerk, not as a bar filling up.

Density is that of a form: compact segmented fields, dashed dividers between them, small monospace labels over bold tabular values. The prose that a student actually reads (the question, the options, the one-line why) is set in the system sans at comfortable size; everything that is a label, count, code or figure is monospace. The popup is a fixed 420x600 sheet with a printed header strip and footer strip, and only the middle scrolls.

Color is restrained to one ink plus two verdict inks. Violet carries all structure and the primary action; green and red appear only as outcomes. The default white card with a blue progress bar is the explicit anti-reference.

**Key Characteristics:**
- One print ink (violet) on two paper tones; verdict green and red only for outcomes.
- Monospace, uppercase, tracked labels over bold tabular figures; sans for reading text.
- Segmented meta fields with dashed rules, solid 2px rules for header and footer strips.
- A route strip of circular stops, one per question.
- A rotated, multiplied rubber stamp as the single authored motion.
- A fixed A-D mark cell on every option.

## Colors

One ink-violet print on pink security paper, with green and red reserved for verdicts.

### Primary
- **Ink-Violet Print** (`print`): every rule, border, field label, header and footer strip, focus ring, the A-D mark cells, route stops and lines, and the primary button fill. It is the printing ink of the slip.
- **Deep Print** (`print-deep`): primary button hover only.
- **Faded Print** (`print-soft`): secondary mono metadata (file size, dimmed mark letters).
- **Ghost Print** (`print-faint`): unreached route line, disabled button fill, dimmed option borders, scrollbar thumb, disabled stepper glyphs.

### Secondary
- **CNF Green** (`cnf`): confirmed answers: route stop fill, correct option border and mark cell, CNF status value, CNF stamp. `cnf-tint` fills the correct option.
- **Miss Red** (`miss`): missed answers: route stop fill, wrong option border and mark cell, MISS status value, MISS/RETRY stamp, error border. `miss-tint` fills the wrong option and error box; `miss-ink` is error text, darkened for legibility on the tint.

### Neutral
- **Security Paper** (`paper`): the page ground behind everything, and the hollow fill of unvisited stops.
- **Slip Stock** (`slip`): panels, options, stepper buttons, ghost-button hover.
- **Pressed Slip** (`slip-hover`): hover fill on options, drop zone and stepper buttons.
- **Ink** (`ink`): reading text and bold field values.
- **Soft Ink** (`ink-soft`): ledes, explanations, wait copy, dimmed options.

### Named Rules
**The One Ink Rule.** Structure is printed in violet only. Borders, rules, labels and the primary action never take another hue; there is no grey UI.

**The Verdict Ink Rule.** Green and red appear only as the outcome of an answer (or an error). They never decorate, never mark navigation, and never appear before the student commits.

**The Held Alert Rule.** A wrong answer keeps its red option, red mark cell, red stop and MISS stamp on screen until the student moves to the next stop; it is never auto-dismissed.

## Typography

**Display / Label / Figure Font:** ui-monospace (with SF Mono, Menlo, Consolas)
**Body Font:** system sans (-apple-system, Segoe UI, system-ui)

**Character:** The monospace is the slip's printed form furniture: field names, codes, counters, figures and stamps. The sans is the handwriting-free reading layer for questions and answers. Neither is used for the other's job.

### Hierarchy
- **Score** (700, 64px, 1, -0.03em, mono tabular): the final score figure only, with its "/ N" at 22px 600 in print.
- **Title** (650, 18px, 1.25, sans): the upload slip's heading.
- **Question** (600, 16px, 1.38, sans, `text-wrap: pretty`): the question on the slip.
- **Body** (400, 14px, 1.45, sans): options, buttons (600), result line.
- **Body Small** (400, 13px, sans): ledes, the explanation line, wait copy, errors.
- **Strip** (600, 12px, 0.06em, mono uppercase): header strip lecture name; the count beside it is 11px 500.
- **Field Label** (500, 11px, 0.08em, mono uppercase): meta field names and upload field names; footer meta and text links use 11px at 0.04em.
- **Field Value** (700, 14px, 0.02em, mono tabular): values under field labels, zero-padded (01 / 10, 00).
- **Stamp** (800, 15px, 0.12em, mono uppercase): stamp text.
- **Mark** (700, 11px, mono): the A-D letter in its cell.

### Named Rules
**The Tabular Figures Rule.** Every number is monospace with tabular numerals, and counters are zero-padded to two digits so fields never jitter.

**The Status Code Rule.** Machine states are short uppercase codes set in field-value or stamp type: `OPEN` (unanswered), `WAIT` (generating), `CNF` (correct), `MISS` (wrong), `CHARTED` (quiz complete), and on the final stamp `CNF` / `PART CNF` / `RETRY`. New states follow the same pattern: one to two words, railway-clerk register.

## Layout

A fixed 420x600 sheet in a column: header strip (padding 14px 18px 10px, 2px print rule below), a scrolling screen (14px side gutter, thin print-faint scrollbar), and a footer strip (padding 12px 14px, 2px print rule above) with mono meta on the left and actions pushed bottom-right. When opened as a tab the same sheet is centered with 40px top margin.

Within a screen the order is fixed: route strip (16px above, 14px below), slip panel, options (22px above to clear the stamp, 8px gaps), explanation (12px above). Upload fields stack inside the slip separated by dashed rules, each padded 10px 14px 12px. Rhythm runs on 6 / 8 / 12 / 14 / 18px.

### Named Rules
**The Bottom-Right Departure Rule.** The single forward action ("Next stop", "Generate", "New quiz") always sits at the footer's right edge; secondary actions sit to its left as ghost buttons or mono text links.

## Elevation & Depth

The system is flat print on paper. Depth comes from the two paper tones and the ink rules, not from shadows. Shadows exist only as interaction feedback, soft and violet-tinted, plus one ambient lift when the sheet is shown in a browser tab.

### Shadow Vocabulary
- **Press hint** (`box-shadow: 0 1px 4px rgba(47, 42, 122, 0.14)`): option hover.
- **Button lift** (`box-shadow: 0 2px 6px rgba(47, 42, 122, 0.3)`): primary button hover.
- **Sheet** (`box-shadow: 0 8px 30px rgba(47, 42, 122, 0.18)`): the whole popup when opened as a tab.

### Named Rules
**The Flat-At-Rest Rule.** Nothing has a shadow at rest inside the sheet. Shadows are violet-tinted, soft, and appear only on hover.

## Shapes

Square-ish forms. Panels, options, buttons, inputs, the drop zone and the error box use a 4px corner (`slip`); mark cells, stamp border and skeleton bars use 3px (`cell`). Route stops are the only circles (12px, 2px border; the current stop scales to 1.5x). Borders are 1px solid print for containers, 1px dashed print between fields, 1.5px dashed print for the empty drop zone (turning solid once a file is chosen), 2px solid print for the header and footer strips, mark cells and stops, and 3px currentColor for the stamp.

## Components

### Buttons
- **Shape:** gently squared (4px), 1px print border, padding 9px 16px, 600 14px sans, 6px gap to a 16px stroked arrow icon.
- **Primary:** print fill, white text. Hover darkens to deep print with the button lift. Disabled is ghost-print fill, no border, not-allowed cursor.
- **Ghost:** transparent with print text and border; hover fills slip stock, no shadow.
- **Text link:** 11px mono uppercase in print, underlined with 3px offset; used for "New quiz" and "Open in a tab" in the footer meta.

### Options (signature)
- **Style:** full-width row on slip stock, 1px print border, 4px corners, padding 9px 10px, 10px gap between the mark cell and the answer text.
- **Mark cell:** fixed 22px square, 2px print border, 3px corners, mono letter A-D. The cell never moves or reflows: it is the slide rack the answer text hangs from.
- **States:** hover fills pressed slip with the press hint. After answering: correct turns cnf-tint with green border and a solid green cell with white letter; the picked wrong one turns miss-tint with red border and solid red cell; the rest dim to soft ink with ghost-print border and faded mark.

### Slip Panel
- **Style:** slip stock, 1px print border, 4px corners, positioned so the stamp can overhang its bottom-right edge.
- **Meta row:** segmented fields separated by 1px dashed print rules, each a field label over a field value (QUESTION / SCORE / STATUS on the quiz; QUESTIONS / MISSED / STATUS on the result), with a dashed rule below the row.

### Route Strip (signature)
- **Style:** one 12px circle per question joined by 2px lines. Unvisited stops are hollow (paper fill, print border) on a ghost-print line; passed lines turn solid print.
- **States:** confirmed fills green, missed fills red, the current stop scales 1.5x and fills print (or its verdict color once answered). Transition 200ms on transform and fill.

### Stamp (signature motion)
- **Style:** stamp type in a 3px currentColor border, 3px corners, padding 2px 9px, rotated -7deg, `mix-blend-mode: multiply` at 0.9 opacity so it inks into the paper. Green for CNF / PART CNF, red for MISS / RETRY.
- **Motion:** lands in 260ms on `cubic-bezier(0.16, 1, 0.3, 1)`, from scale 1.6 at 0.2 opacity to scale 1 at 0.9. Removed entirely under reduced motion.

### Inputs / Fields
- **Drop zone:** 1.5px dashed print, 4px corners, print text with a 20px stroked file icon; hover or drag-over fills pressed slip; once a file is chosen the border goes solid and text goes ink, with mono file metadata below.
- **Stepper:** a 1px print bordered group: 34px slip-stock minus/plus buttons around a 48px white numeric input in 700 15px mono tabular.
- **Focus:** 2px solid print outline, 2px offset, everywhere (inset -3px inside the stepper).
- **Error:** miss-tint box with 1px miss border, miss-ink text, 13px.

### Loading
- **Skeleton:** the quiz layout drawn with blanks: meta shows `--` and `WAIT`, three shimmer bars (12px, last at 55%) sweep a paper-to-slip gradient over 1.4s, and four blank options keep their faded A-D mark cells.

## Do's and Don'ts

### Do:
- **Do** print all structure in ink-violet (`print`) on the two paper tones; keep green and red for verdicts and errors.
- **Do** set every label, count, code and figure in monospace with tabular numerals, zero-padded to two digits.
- **Do** report state as an uppercase status code (OPEN, WAIT, CNF, MISS, CHARTED) in a meta field, and stamp the verdict.
- **Do** keep the fixed A-D mark cell on every answer option, including skeleton blanks.
- **Do** hold a wrong answer in red until the student moves on.
- **Do** separate fields with 1px dashed print rules and bound the sheet with 2px solid print strips.
- **Do** put the one forward action bottom-right in the footer.

### Don't:
- **Don't** use the default white card with a blue progress bar; progress is the route strip of stops.
- **Don't** introduce grey UI, a second accent hue, or color on structure that isn't violet.
- **Don't** set questions or answers in monospace, or labels and figures in the sans.
- **Don't** add shadows at rest or hard offset shadows; depth is paper tone and ink rules.
- **Don't** round past 4px on rectangles; only route stops are circular.
- **Don't** add motion beyond the stamp, the route-stop transition, and short hover fills; everything stops under reduced motion.
