# Transcript Key Questions

A Chrome extension that turns a lecture transcript (`.docx`) into 4-option multiple-choice questions on the lecture's most important ideas, answered one at a time inside the popup. It uses the free tier of Google's Gemini API.

## Setup
1. Get a free API key at https://aistudio.google.com/apikey.
2. Open `config.js` and replace `PASTE_YOUR_KEY_HERE` with your key. (`config.js` is git-ignored; `config.example.js` is the template.)
3. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and choose this folder. After editing any file, click the extension's reload icon.

## Use
Click the extension icon. Upload the transcript `.docx`, choose how many questions (1-25), and click **Generate quiz**. Answer with a click or the keys A-D / 1-4, and press Enter for the next question. You can close the popup at any time, including while questions are being generated; reopening it picks up where you left off.

## Notes
- The model is set at the top of `app.js` (`MODEL`). If Google retires it, switch to a current free Flash model.
- The key is readable by anyone who has a copy of this folder or extension. Keep it to yourself; don't publish the extension with your key in it.
- On the free tier, Google may use your prompts to improve its products.
- The free tier limits how many requests you can make per minute and per day. If you hit the limit, wait a minute.

## Files
- `manifest.json`: extension config (Manifest V3)
- `popup.html`, `popup.css`, `popup.js`: the whole app (upload, quiz, score)
- `background.js`: calls Gemini in the background so generation survives the popup closing
- `config.js`: your Gemini API key (not committed)
- `lib/mammoth.browser.min.js`: mammoth.js 1.8.0, which reads `.docx` files
