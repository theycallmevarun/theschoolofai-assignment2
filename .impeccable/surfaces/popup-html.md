---
version: 1
slug: "popup-html"
primary_target: "popup.html"
related_targets: ["popup.js"]
---

Scope: extension popup (popup.html), the whole app: upload, generate, quiz, end. Mode: Operate.
Audience/task: one student doing quick revision of a School of AI lecture; upload .docx, pick N, answer 4-option MCQs one at a time with instant feedback, see score at end; resume where they left if the popup closes.
Constraints: Chrome popup max ~800x600; plain HTML/CSS/JS; Gemini free tier, up to a minute to generate.

## Direction contract
THESIS: A lecture is a journey and each question is a stop: answered stops are stamped CNF or struck, so progress reads like a reservation slip filling in. Refuses the default white card with a blue progress bar.
OWN-WORLD: Indian Railways reservation slip: pink security-paper ground #f6e3de, slip panels #fbf0ec, ink-violet print #2f2a7a for rules/labels/primary action, ink #1f1d2b text, green #1e8a4c CNF, red #c8322b miss. Monospace (ui-monospace) for every label and figure, tabular; system sans for questions and options. Square-ish 4px corners, dashed field dividers, segmented meta fields.
STORY: Student sees where they are on the route, reads one question, picks A-D, immediately sees right/wrong with a one-line why, moves to the next stop; at the end sees score and can retry or start a new quiz.
FIRST VIEWPORT: Quiz screen at 420x600: header strip (lecture name, N questions) over route strip of stops Q1..QN (current stop large, done green, missed red), slip panel with segmented meta (QUESTION 04/10, SCORE, STATUS) and the question, four boxed options with fixed A-D mark cells, explanation, footer with stop counter and the primary "Next stop" button bottom-right. Upload screen uses the same header and slip with the file drop and question count.
FORM: Rail Reservation Slip, grounded list position 7; seed:2ef82809db380676. Raised: wrong answer holds alert red until moving on (gate board); fixed mark cell per option (slide rack); tabular monospace figures (datamatics).
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
