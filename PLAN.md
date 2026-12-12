# Plan: Transcript → Key Questions (Chrome extension, Gemini free tier)

## Context
Course lessons provide a transcript as a downloadable `.docx`. Goal: a minimal, free Chrome extension where the user uploads that `.docx`, enters how many questions they want, and gets the **most important questions** from the lecture (with answers they can reveal). LLM = Google Gemini via the user's free AI Studio API key. Project folder `/Users/varun/code/projects/EAG_Assignments/assignment1` is empty.

## Scope (only this)
Upload .docx → choose N → Generate → list of N important questions, each with a "Show answer" toggle. Nothing else (no scraping, no scoring, no difficulty settings, no history).

## Approach
- **Manifest V3**, plain HTML/CSS/vanilla JS, no build step (load unpacked).
- Popup button opens `app.html` in a full tab (popup closes on file dialog / is too small).
- **.docx → text:** vendor `mammoth.browser.min.js` into `lib/` (MV3 forbids remote scripts); `mammoth.extractRawText({ arrayBuffer })`.
- **Gemini:** `fetch` POST `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent` (model name as a constant; confirm current free-tier model in AI Studio), header `x-goog-api-key`. Use `generationConfig.responseMimeType: "application/json"` + `responseSchema` for reliable JSON.
- **API key:** small field at top of `app.html` (password input + Save), stored in `chrome.storage.local`. Never hard-coded.
- **Permissions:** `storage`; `host_permissions: ["https://generativelanguage.googleapis.com/*"]`.

## Files
```
manifest.json
popup.html / popup.js   – one button: open app.html
app.html / app.js / app.css – key field, file upload, N input (1–25, default 10), Generate, results list
lib/mammoth.browser.min.js
README.md               – get key at aistudio.google.com/apikey, load unpacked
```

## Prompt (the important part)
Send whole transcript text plus:
> You are given a lecture transcript. Generate exactly {N} questions that test the MOST IMPORTANT concepts a student must understand from this lecture. Rank by importance (most important first). Cover the key ideas across the whole lecture, not just the beginning. Prefer "why/how/what is the difference" conceptual questions over trivia (no names, dates, greetings, course logistics, or things only visible on screen). Ignore filler and transcription errors. For each question give a concise answer (2–4 sentences) based only on the transcript.

Schema:
```json
{"type":"OBJECT","properties":{"questions":{"type":"ARRAY","items":{"type":"OBJECT",
 "properties":{"question":{"type":"STRING"},"answer":{"type":"STRING"}},
 "required":["question","answer"]}}},"required":["questions"]}
```

## Errors (keep simple, show one line message)
No key / invalid key (400/403) · rate limit 429 ("free-tier limit, wait a minute") · network/5xx · empty or non-.docx file · empty response. Render all model text via `textContent`.

## Verification
1. `chrome://extensions` → Developer mode → Load unpacked → folder; no errors.
2. Save key, upload the real lesson transcript .docx, N=10 → 10 relevant conceptual questions, answers reveal on click.
3. Try N=3 and N=25; bad key; non-docx file → correct messages.
