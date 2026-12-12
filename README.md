# Transcript Key Questions

A Chrome extension that turns a lecture transcript (`.docx`) into 4-option multiple-choice questions on the lecture's most important ideas, answered one at a time inside the popup. It uses the Claude API with Claude Haiku 5.5, the cheapest Claude model.

## Setup
1. Create an API key in the Claude Console at https://platform.claude.com/settings/keys and add a little credit (a quiz costs well under one cent).
2. Copy `config.example.js` to `config.js`, open it, and replace `PASTE_YOUR_KEY_HERE` in `ANTHROPIC_API_KEY` with your key. (`config.js` is git-ignored.)
3. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and choose this folder. After editing any file, click the extension's reload icon.

## Use
Click the extension icon. Upload the transcript `.docx`, choose how many questions (1-25), and click **Generate quiz**. Answer with a click or the keys A-D / 1-4, and press Enter for the next question. You can close the popup at any time, including while questions are being generated; reopening it picks up where you left off.

## Question schema and validation
Each question Claude returns has this shape:

```json
{
  "question": "Why does gradient descent use a learning rate?",
  "options": ["To control step size", "To pick the loss", "To add layers", "To shuffle data"],
  "correctIndex": 0,
  "explanation": "The learning rate scales each update step."
}
```

There are three layers, in `schema.js` and `llm.js`:

1. **Schema (sent to Claude).** `QUIZ_RESPONSE_SCHEMA` is a JSON Schema sent as the request's structured-output format (`output_config.format`), so Claude must reply with JSON of the form `{ "questions": [...] }`, where every question has all four fields and a `correctIndex` of 0, 1, 2 or 3. Structured outputs can't limit how many items an array has, so "exactly 4 options" is stated in the schema's description and enforced by the validation.
2. **Validation (run on the reply).** The schema can't express every rule, and a model can still return bad values, so `validateQuizResponse()` checks every question again. A question is dropped if:
   - the question or explanation is missing, blank or too long
   - it doesn't have exactly 4 options, or an option is blank, too long or repeated (ignoring case and spaces)
   - an option says "all of the above", "none of the above" or similar
   - `correctIndex` isn't a whole number from 0 to 3
   - it repeats an earlier question

   A reply also fails if it isn't valid JSON or has fewer valid questions than you asked for.
3. **Retry once, with the error.** If the reply fails validation, `generateQuiz()` in `llm.js` sends one more request containing Claude's reply and the exact validation errors (for example `question 3: correctIndex must be between 0 and 3 (got 4)`), and asks for the corrected JSON. It never retries more than once. If the retry fails too, the quiz uses the valid questions it has; it fails only if there are none.

Each attempt and its errors are logged to the service worker console (`chrome://extensions` → **Inspect views: service worker**).

After validation, `background.js` shuffles each question's options, because models tend to put the right answer in the same position.

Run the tests with Node 18 or later (nothing to install; no API calls, `fetch` is faked):

```bash
node --test tests/
```

## Benchmark
`bench/run.js` runs the baseline task set (each transcript you give it, at 5, 10 and 15 questions) on two models, Claude Haiku 5.5 and Claude Sonnet 5.5 by default, using the same prompt, schema, validation and retry as the extension. It records success, valid-JSON rate, latency and cost, and writes the table to `RESULTS.md`:

```bash
node bench/run.js path/to/transcript.docx
```

This spends real API credit (roughly a few cents for the whole run).

## Notes
- The model is `MODEL` at the top of `background.js` (`claude-haiku-5-5`).
- The key is readable by anyone who has a copy of this folder or extension. Keep it to yourself; don't publish the extension with your key in it. Setting a monthly spend limit in the Claude Console caps the damage if it leaks.

## Files
- `manifest.json`: extension config (Manifest V3)
- `popup.html`, `popup.css`, `popup.js`: the whole app (upload, quiz, score)
- `background.js`: runs generation in the background so it survives the popup closing
- `llm.js`: the Claude API call, validation of each reply, and the retry
- `schema.js`: the JSON Schema sent to Claude and the rules each question must pass
- `tests/`: tests for the validation and the retry
- `bench/run.js`: the two-model benchmark that writes `RESULTS.md`
- `config.js`: your Claude API key (not committed)
- `lib/mammoth.browser.min.js`: mammoth.js 1.8.0, which reads `.docx` files
