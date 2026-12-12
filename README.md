# Transcript Key Questions

A Chrome extension that turns a lecture transcript (`.docx`) into 4-option multiple-choice questions on the lecture's most important ideas, answered one at a time inside the popup. It uses the free tier of Google's Gemini API.

## Setup
1. Get a free API key at https://aistudio.google.com/apikey.
2. Open `config.js` and replace `PASTE_YOUR_KEY_HERE` with your key. (`config.js` is git-ignored; `config.example.js` is the template.)
3. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and choose this folder. After editing any file, click the extension's reload icon.

## Use
Click the extension icon. Upload the transcript `.docx`, choose how many questions (1-25), and click **Generate quiz**. Answer with a click or the keys A-D / 1-4, and press Enter for the next question. You can close the popup at any time, including while questions are being generated; reopening it picks up where you left off.

## Question schema and validation
Each question Gemini returns has this shape:

```json
{
  "question": "Why does gradient descent use a learning rate?",
  "options": ["To control step size", "To pick the loss", "To add layers", "To shuffle data"],
  "correctIndex": 0,
  "explanation": "The learning rate scales each update step."
}
```

There are two layers of checks, both in `schema.js`:

1. **Schema (sent to Gemini).** `QUIZ_RESPONSE_SCHEMA` is sent as the request's `responseSchema`, so Gemini must reply with JSON of the form `{ "questions": [...] }`, where every question has all four fields, exactly 4 options and a `correctIndex` between 0 and 3.
2. **Validation (run on the reply).** The schema can't express every rule, and a model can still return bad values, so `validateQuizResponse()` checks every question again. A question is dropped if:
   - the question or explanation is missing, blank or too long
   - it doesn't have exactly 4 options, or an option is blank, too long or repeated (ignoring case and spaces)
   - an option says "all of the above", "none of the above" or similar
   - `correctIndex` isn't a whole number from 0 to 3
   - it repeats an earlier question

   If the reply as a whole has the wrong shape, generation fails with an error. Otherwise bad questions are dropped and the reasons are logged to the service worker console (`chrome://extensions` → **Inspect views: service worker**). Generation fails only if no questions survive. Text is trimmed and the list is cut to the number of questions you asked for.

After validation, `background.js` shuffles each question's options, because models tend to put the right answer in the same position.

Run the validation tests with Node 18 or later (nothing to install):

```bash
node --test tests/
```

## Notes
- By default the extension uses the newest Gemini Flash model your key can access. To use a particular one, set `MODEL` at the top of `background.js`.
- The key is readable by anyone who has a copy of this folder or extension. Keep it to yourself; don't publish the extension with your key in it.
- On the free tier, Google may use your prompts to improve its products.
- The free tier limits how many requests you can make per minute and per day. If you hit the limit, wait a minute.

## Files
- `manifest.json`: extension config (Manifest V3)
- `popup.html`, `popup.css`, `popup.js`: the whole app (upload, quiz, score)
- `background.js`: calls Gemini in the background so generation survives the popup closing
- `schema.js`: the response schema sent to Gemini and the validation of its reply
- `tests/schema.test.js`: tests for the validation
- `config.js`: your Gemini API key (not committed)
- `lib/mammoth.browser.min.js`: mammoth.js 1.8.0, which reads `.docx` files
