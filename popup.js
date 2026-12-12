// Popup app: upload -> generating -> quiz (one question at a time) -> done.
// All state lives in chrome.storage.local so closing the popup never loses progress.

const MAX_Q = 25;
const $ = (id) => document.getElementById(id);
const screens = ["upload", "generating", "quiz", "done"];

let state = {};
let pendingFile = null; // { name, text, words } parsed but not yet generated

if (new URLSearchParams(location.search).has("tab")) document.body.classList.add("in-tab");

// ---------- state ----------
async function load() {
  ({ state = {} } = await chrome.storage.local.get("state"));
  if (!state.screen) state.screen = "upload";
  render();
}

async function save(patch) {
  state = { ...state, ...patch };
  await chrome.storage.local.set({ state });
  render();
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.state) {
    state = changes.state.newValue || { screen: "upload" };
    render();
  }
});

// ---------- render ----------
function render() {
  for (const s of screens) $(`screen-${s}`).hidden = s !== state.screen;
  $("lecture").textContent = state.lecture && state.screen !== "upload" ? state.lecture : "Transcript Key Questions";
  $("count").textContent = state.questions && state.screen !== "upload" ? `${state.questions.length} questions` : "";
  ({ upload: renderUpload, generating: renderGenerating, quiz: renderQuiz, done: renderDone })[state.screen]();
}

function setFoot(meta, buttons) {
  $("foot-meta").replaceChildren(...[].concat(meta || []));
  $("foot-actions").replaceChildren(...buttons);
}

function button(label, onClick, { ghost = false, arrow = false, disabled = false } = {}) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = ghost ? "btn ghost" : "btn";
  b.disabled = disabled;
  b.append(label);
  if (arrow) b.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>');
  b.addEventListener("click", onClick);
  return b;
}

function pad(n) { return String(n).padStart(2, "0"); }

// ---------- upload ----------
function renderUpload() {
  $("upload-error").textContent = state.error || "";
  const has = !!pendingFile;
  $("drop").classList.toggle("has-file", has);
  $("file-name").textContent = has ? pendingFile.name : "Choose a .docx file or drop it here";
  $("file-meta").textContent = has
    ? `${pendingFile.words.toLocaleString()} words · about ${Math.max(1, Math.round(pendingFile.words / 140))} min of lecture`
    : "";
  updateStepper();

  const tabLink = document.createElement("button");
  tabLink.type = "button";
  tabLink.className = "link";
  tabLink.textContent = "Open in a tab";
  tabLink.addEventListener("click", () => chrome.tabs.create({ url: chrome.runtime.getURL("popup.html?tab=1") }));

  const resume = state.questions?.length
    ? [button("Back to quiz", () => save({ screen: firstOpen() === -1 ? "done" : "quiz", error: "" }), { ghost: true })]
    : [];
  setFoot(document.body.classList.contains("in-tab") ? [] : tabLink,
    [...resume, button("Generate quiz", generate, { arrow: true, disabled: !has })]);
}

async function readFile(file) {
  pendingFile = null;
  state.error = "";
  if (!file) return render();
  if (!file.name.toLowerCase().endsWith(".docx")) {
    state.error = "That isn't a .docx file. Download the transcript from the lesson page and choose that file.";
    return render();
  }
  try {
    const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    const text = value.replace(/\n{3,}/g, "\n\n").trim();
    const words = text ? text.split(/\s+/).length : 0;
    if (words < 50) {
      state.error = "This file has almost no text in it. Check that it's the lecture transcript.";
    } else {
      pendingFile = { name: file.name, text, words };
      // Suggest roughly one question per 2-3 minutes of lecture.
      if (!$("n").dataset.touched) $("n").value = clampN(Math.round(words / 140 / 2.5) || 10);
    }
  } catch (err) {
    console.error(err);
    state.error = "Couldn't read this file. Make sure it's a Word (.docx) document that isn't open or corrupted.";
  }
  render();
}

function clampN(v) { return Math.min(MAX_Q, Math.max(1, parseInt(v, 10) || 10)); }
function updateStepper() {
  const n = clampN($("n").value);
  $("n-down").disabled = n <= 1;
  $("n-up").disabled = n >= MAX_Q;
}

$("file").addEventListener("change", (e) => readFile(e.target.files[0]));
const drop = $("drop");
drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
drop.addEventListener("dragleave", () => drop.classList.remove("over"));
drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); readFile(e.dataTransfer.files[0]); });

$("n").addEventListener("input", () => { $("n").dataset.touched = "1"; updateStepper(); });
$("n").addEventListener("change", () => { $("n").value = clampN($("n").value); updateStepper(); });
$("n-down").addEventListener("click", () => { $("n").dataset.touched = "1"; $("n").value = clampN($("n").value) - 1 || 1; updateStepper(); });
$("n-up").addEventListener("click", () => { $("n").dataset.touched = "1"; $("n").value = Math.min(MAX_Q, clampN($("n").value) + 1); updateStepper(); });

async function generate() {
  if (!pendingFile) return;
  const n = clampN($("n").value);
  const lecture = pendingFile.name.replace(/\.docx$/i, "").replace(/[_-]+/g, " ").trim();
  await save({ screen: "generating", error: "", n, lecture, questions: null, answers: null, index: 0, transcript: pendingFile.text });
  chrome.runtime.sendMessage({ type: "generate", transcript: pendingFile.text, n, lecture });
}

// ---------- generating ----------
function renderGenerating() {
  const n = state.n || 10;
  $("gen-n").textContent = n;
  $("route-gen").replaceChildren(...Array.from({ length: n }, () => {
    const li = document.createElement("li");
    const dot = document.createElement("span");
    dot.className = "stop";
    li.append(dot);
    return li;
  }));
  setFoot("Waiting for questions", []);
}

// ---------- quiz ----------
function firstOpen() { return (state.answers || []).findIndex((a) => a === null); }
function scoreOf() { return state.answers.reduce((s, a, i) => s + (a === state.questions[i].correct ? 1 : 0), 0); }

function renderRoute(el, current) {
  el.replaceChildren(...state.questions.map((q, i) => {
    const li = document.createElement("li");
    const a = state.answers[i];
    if (a !== null) li.classList.add(a === q.correct ? "done" : "missed");
    if (i === current) li.classList.add("now");
    if (i <= current || a !== null) li.classList.add("passed");
    const dot = document.createElement("span");
    dot.className = "stop";
    li.append(dot);
    li.setAttribute("aria-label", `Question ${i + 1}: ${a === null ? (i === current ? "current" : "not answered") : a === q.correct ? "correct" : "wrong"}`);
    return li;
  }));
}

function renderQuiz() {
  const { questions, answers, index } = state;
  const q = questions[index];
  const picked = answers[index];
  const answered = picked !== null;
  const right = picked === q.correct;
  const total = questions.length;

  renderRoute($("route"), index);
  $("q-no").textContent = `${pad(index + 1)} / ${pad(total)}`;
  $("q-score").textContent = pad(scoreOf());
  const status = $("q-status");
  status.textContent = !answered ? "OPEN" : right ? "CNF" : "MISS";
  status.className = !answered ? "" : right ? "cnf" : "miss";
  $("question").textContent = q.question;

  const stamp = $("stamp");
  stamp.hidden = !answered;
  if (answered) {
    stamp.textContent = right ? "CNF" : "MISS";
    stamp.className = `stamp ${right ? "cnf" : "miss"}`;
  }

  $("options").replaceChildren(...q.options.map((text, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "opt";
    b.disabled = answered;
    const mark = document.createElement("span");
    mark.className = "mark";
    mark.textContent = "ABCD"[i];
    const label = document.createElement("span");
    label.textContent = text;
    b.append(mark, label);
    if (answered) {
      if (i === q.correct) b.classList.add("correct");
      else if (i === picked) b.classList.add("wrong");
      else b.classList.add("dim");
      b.setAttribute("aria-label", `${"ABCD"[i]}: ${text}${i === q.correct ? " (correct answer)" : i === picked ? " (your answer, wrong)" : ""}`);
    }
    b.addEventListener("click", () => answer(i));
    return b;
  }));

  const why = $("why");
  why.replaceChildren();
  if (answered) {
    const lead = document.createElement("strong");
    lead.textContent = right ? "Correct. " : `Answer: ${"ABCD"[q.correct]}. `;
    why.append(lead, q.explanation || "");
  }

  const last = index === total - 1;
  const newQuiz = document.createElement("button");
  newQuiz.type = "button";
  newQuiz.className = "link";
  newQuiz.textContent = "New quiz";
  newQuiz.addEventListener("click", () => save({ screen: "upload", error: "" }));
  setFoot([`Stop ${pad(index + 1)} of ${pad(total)} · `, newQuiz], [
    button(last ? "See score" : "Next stop", next, { arrow: true, disabled: !answered }),
  ]);
}

async function answer(i) {
  if (state.answers[state.index] !== null) return;
  const answers = [...state.answers];
  answers[state.index] = i;
  await save({ answers });
  document.querySelector("#foot-actions .btn:not(.ghost)")?.focus();
}

async function next() {
  if (state.answers[state.index] === null) return;
  const open = firstOpen();
  if (open === -1) return save({ screen: "done" });
  await save({ index: state.index + 1 < state.questions.length && state.answers[state.index + 1] === null ? state.index + 1 : open });
  $("options").querySelector(".opt")?.focus();
}

// Keyboard: A-D or 1-4 to answer, Enter/→ for next.
document.addEventListener("keydown", (e) => {
  if (state.screen !== "quiz" || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  const i = "abcd".indexOf(k) !== -1 ? "abcd".indexOf(k) : "1234".indexOf(k);
  if (i !== -1 && state.answers[state.index] === null) { e.preventDefault(); answer(i); }
  else if ((k === "enter" || k === "arrowright") && state.answers[state.index] !== null && !e.target.closest?.(".opt")) { e.preventDefault(); next(); }
});

// ---------- done ----------
function renderDone() {
  const total = state.questions.length;
  const score = scoreOf();
  renderRoute($("route-done"), -1);
  $("final-score").textContent = score;
  $("final-total").textContent = `/ ${total}`;
  $("final-q").textContent = pad(total);
  $("final-missed").textContent = pad(total - score);
  const stamp = $("final-stamp");
  stamp.textContent = score === total ? "CNF" : score / total >= 0.5 ? "PART CNF" : "RETRY";
  stamp.className = `stamp ${score / total >= 0.5 ? "cnf" : "miss"}`;
  const pct = score / total;
  $("result-line").textContent =
    pct === 1 ? "Every stop confirmed. You know this lecture." :
    pct >= 0.7 ? "Solid. Retry to clear the stops you missed." :
    pct >= 0.4 ? "Halfway there. Rewatch the parts you missed, then retry." :
    "Worth another pass through the lecture before retrying.";
  setFoot(`${pad(score)} of ${pad(total)} confirmed`, [
    button("Retry", () => save({ screen: "quiz", index: 0, answers: Array(total).fill(null) }), { ghost: true }),
    button("New quiz", () => save({ screen: "upload", error: "" }), { arrow: true }),
  ]);
}

load();
