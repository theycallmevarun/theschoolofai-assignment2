// Runs Gemini generation in the background so it survives the popup closing.
// The popup sends {type: "generate"} and watches chrome.storage for the result.
importScripts("config.js", "schema.js");

// Optional: pin a model (e.g. "gemini-2.5-flash"). Empty = newest available Flash model.
const MODEL = "";
const API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const TIMEOUT_MS = 120_000;

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === "generate") generate(msg);
});

async function setState(patch) {
  const { state = {} } = await chrome.storage.local.get("state");
  await chrome.storage.local.set({ state: { ...state, ...patch } });
}

async function generate({ transcript, n, lecture }) {
  await setState({ screen: "generating", error: "", lecture, n });
  // Keep the service worker alive while the request is in flight.
  const keepAlive = setInterval(() => chrome.runtime.getPlatformInfo(), 20_000);
  try {
    const key = typeof GEMINI_API_KEY === "string" ? GEMINI_API_KEY.trim() : "";
    if (!key || key === "PASTE_YOUR_KEY_HERE") {
      throw new Error("No API key. Put your Gemini key in config.js, then reload the extension.");
    }
    const questions = await requestQuestions(transcript, n, key);
    await setState({
      screen: "quiz",
      questions,
      answers: Array(questions.length).fill(null),
      index: 0,
      error: "",
    });
  } catch (err) {
    console.error(err);
    await setState({ screen: "upload", error: err.message || "Something went wrong. Try again." });
  } finally {
    clearInterval(keepAlive);
  }
}

async function requestQuestions(text, n, key) {
  const model = await resolveModel(key);
  const instructions =
    `You are given a lecture transcript. Write exactly ${n} multiple-choice questions that test the MOST ` +
    `IMPORTANT concepts a student must understand from this lecture, most important first. Cover key ideas ` +
    `across the whole lecture, not just the beginning. Prefer "why", "how" and "what is the difference" ` +
    `questions over trivia: nothing about names, dates, greetings, course logistics, or things only visible ` +
    `on screen. Ignore filler and transcription errors. Each question has exactly 4 options: one correct, three ` +
    `plausible but clearly wrong to someone who understood the lecture, all similar in length and style. ` +
    `Do not use "all of the above" or "none of the above". Keep the question under 30 words and each option ` +
    `under 18 words. Give a one-sentence explanation of why the correct option is right, based only on the transcript.`;

  const body = {
    systemInstruction: { parts: [{ text: instructions }] },
    contents: [{ role: "user", parts: [{ text: `TRANSCRIPT:\n\n${text}` }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: QUIZ_RESPONSE_SCHEMA,
    },
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res;
  try {
    res = await fetch(`${API_BASE}/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    throw new Error(err.name === "AbortError"
      ? "Gemini took too long to answer. Try again, or ask for fewer questions."
      : "Couldn't reach Gemini. Check your internet connection and try again.");
  } finally {
    clearTimeout(timer);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || "";
    if (res.status === 429) throw new Error("Gemini's free-tier limit is reached. Wait a minute, then try again.");
    if (res.status === 403 || /api key/i.test(msg)) throw new Error("Gemini rejected the API key. Check the key in config.js, then reload the extension.");
    if (res.status === 404) {
      await chrome.storage.local.remove("geminiModel");
      throw new Error(`The model "${model}" isn't available any more. Try again to use another one.`);
    }
    throw new Error(`Gemini returned error ${res.status}${msg ? `: ${msg}` : ""}.`);
  }

  const candidate = data.candidates?.[0];
  const raw = candidate?.content?.parts?.map((p) => p.text || "").join("");
  if (!raw) throw new Error("Gemini sent back no questions. Try again.");

  let parsed;
  try { parsed = JSON.parse(raw); } catch { throw new Error("Gemini's reply was cut off or malformed. Try again."); }

  let result;
  try { result = validateQuizResponse(parsed, n); } catch { throw new Error("Gemini's reply wasn't in the expected format. Try again."); }
  if (result.rejected.length) console.warn("Dropped invalid questions from Gemini:", result.rejected);
  const questions = result.questions.map(shuffleOptions);

  if (!questions.length) throw new Error("Gemini's questions weren't usable. Try again.");
  return questions;
}

// Models tend to favour one answer position; shuffle so the right answer moves around.
function shuffleOptions(q) {
  const order = [0, 1, 2, 3];
  for (let i = 3; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return {
    question: q.question,
    options: order.map((i) => q.options[i]),
    correct: order.indexOf(q.correctIndex),
    explanation: q.explanation,
  };
}

async function resolveModel(key) {
  if (MODEL) return MODEL;
  const { geminiModel } = await chrome.storage.local.get("geminiModel");
  if (geminiModel) return geminiModel;

  let res;
  try {
    res = await fetch(`${API_BASE}/models?pageSize=1000`, { headers: { "x-goog-api-key": key } });
  } catch {
    throw new Error("Couldn't reach Gemini. Check your internet connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 400 || res.status === 403) throw new Error("Gemini rejected the API key. Check the key in config.js, then reload the extension.");
    throw new Error(`Couldn't list Gemini models (error ${res.status}).`);
  }

  const skip = /(image|audio|tts|live|embed|thinking|exp|preview|lite|8b)/i;
  const version = (name) => parseFloat((name.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || "0");
  const names = (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
    .map((m) => m.name.replace(/^models\//, ""))
    .filter((name) => /^gemini-.*flash/i.test(name))
    .sort((a, b) => version(b) - version(a));

  const chosen = names.find((n) => !skip.test(n)) || names[0];
  if (!chosen) throw new Error("No Gemini Flash model is available for this API key.");
  await chrome.storage.local.set({ geminiModel: chosen });
  return chosen;
}
