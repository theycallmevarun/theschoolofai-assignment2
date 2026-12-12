// Runs question generation (Claude API) in the background so it survives the popup closing.
// The popup sends {type: "generate"} and watches chrome.storage for the result.
importScripts("config.js", "schema.js", "llm.js");

// Claude Haiku 5.5: the cheapest current Claude model.
const MODEL = "claude-haiku-5-5";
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
    const key = typeof ANTHROPIC_API_KEY === "string" ? ANTHROPIC_API_KEY.trim() : "";
    if (!key || key === "PASTE_YOUR_KEY_HERE") {
      throw new Error("No API key. Put your Claude API key in config.js, then reload the extension.");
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
  const model = MODEL;
  let result;
  try {
    result = await generateQuiz({ text, n, model, key, timeoutMs: TIMEOUT_MS });
  } catch (err) {
    throw friendlyError(err, model);
  }
  // Each attempt's validation result, including the errors sent back on a retry.
  result.attempts.forEach((a) =>
    (a.ok ? console.log : console.warn)(`Attempt ${a.attempt}: ${a.ok ? "valid" : "invalid"} (${a.latencyMs} ms)`, a.errors));
  return result.questions.map(shuffleOptions);
}

function friendlyError(err, model) {
  if (err.kind === "timeout") return new Error("Claude took too long to answer. Try again, or ask for fewer questions.");
  if (err.kind === "network") return new Error("Couldn't reach Claude. Check your internet connection and try again.");
  if (err.kind === "refusal") return new Error("Claude declined to write questions for this transcript.");
  if (err.kind === "empty") return new Error("Claude's questions weren't usable, even after a retry. Try again.");
  if (err.kind === "http") {
    if (err.status === 401 || err.status === 403) return new Error("The Claude API rejected the key. Check ANTHROPIC_API_KEY in config.js, then reload the extension.");
    if (err.status === 429) return new Error("Too many requests to Claude. Wait a minute, then try again.");
    if (err.status === 404) return new Error(`The model "${model}" isn't available to this API key.`);
    if (err.status === 400 && /credit/i.test(err.message)) return new Error("Your Claude API account is out of credit. Add credit in the Claude Console.");
    if (err.status === 529 || err.status >= 500) return new Error("Claude is overloaded right now. Try again in a minute.");
    return new Error(`Claude API error ${err.status}: ${err.message}`);
  }
  return err;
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
