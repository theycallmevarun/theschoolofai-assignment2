# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
A single user: the developer, a student on an online course (The School of AI), using it as a personal study tool for their own course lectures.

## Product Purpose
Turn a lecture transcript into the most important questions from that lecture so the student can do a quick revision: upload, get key questions, test themselves in a few minutes. Success means the questions cover the lecture's core concepts and the whole loop takes minutes, not an hour.

## Positioning
Works from the instructor's own transcript of a specific lecture, so questions are tied to exactly what was taught rather than to generic material on the topic.

## Operating Context
The student downloads the lesson's transcript as a `.docx` from the course site, opens the extension popup, uploads the file, chooses how many questions (1-25), and answers 4-option multiple-choice questions one at a time with instant feedback, ending on a score. Closing the popup keeps progress.

## Capabilities and Constraints
- Chrome extension (Manifest V3); the whole app runs in the popup (max 800x600), with generation in the background service worker.
- Input: `.docx` transcript only today, parsed in the browser with mammoth.js.
- Questions and answers come from the Google Gemini API free tier using the developer's own key in `config.js`; the newest available Flash model is picked automatically.
- Free-tier rate limits apply; generation can take up to a minute.
- Transcripts carry only what was spoken, not slides or on-screen content.
- Nothing about the stack, layout or input type is fixed; all can change.

## Evidence on Hand
No testimonials, metrics or users beyond the developer. Do not invent any.

## Product Principles
- Fast to useful: few steps between file and questions.
- The important concepts first; skip trivia and logistics.
- Self-testing over reading: commit to an answer before seeing the right one.
- Honest failures: every error says what went wrong and what to do.
