// Benchmark: runs the baseline task set on two Claude models and writes a results table.
//
//   node bench/run.js path/to/transcript.docx [more.docx|.txt ...]
//   node bench/run.js --models claude-haiku-5-5,claude-sonnet-5-5 transcript.docx
//
// Task set: each transcript x each question count in COUNTS. Uses the same prompt,
// schema, validation and retry-once logic as the extension (llm.js + schema.js).
// Reads ANTHROPIC_API_KEY from config.js. This spends real API credit: each task is one
// or two calls; cost is computed from the token counts the API reports.
const fs = require("node:fs");
const path = require("node:path");
const mammoth = require("../lib/mammoth.browser.min.js");
const { generateQuiz } = require("../llm.js");

const COUNTS = [5, 10, 15];
const PAUSE_MS = 2_000;
// USD per 1M tokens, input / output (output includes thinking). Haiku 5.5's rate is for
// prompts up to 100K tokens. Check https://claude.com/pricing before quoting these.
const PRICES = {
  "claude-haiku-5-5": { input: 0.10, output: 0.50 },
  "claude-sonnet-5-5": { input: 2.00, output: 10.00 },
};

const args = process.argv.slice(2);
let models = ["claude-haiku-5-5", "claude-sonnet-5-5"];
const mi = args.indexOf("--models");
if (mi !== -1) { models = args[mi + 1].split(","); args.splice(mi, 2); }
if (!args.length) { console.error("Usage: node bench/run.js [--models a,b] transcript.docx ..."); process.exit(1); }

const config = fs.readFileSync(path.join(__dirname, "..", "config.js"), "utf8");
const key = process.env.ANTHROPIC_API_KEY || (config.match(/ANTHROPIC_API_KEY\s*=\s*["']([^"']+)["']/) || [])[1];
if (!key || key === "PASTE_YOUR_KEY_HERE") { console.error("Put your Claude API key in config.js first."); process.exit(1); }

async function readTranscript(file) {
  if (file.endsWith(".docx")) {
    const buf = fs.readFileSync(file);
    const { value } = await mammoth.extractRawText({ arrayBuffer: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length) });
    return value;
  }
  return fs.readFileSync(file, "utf8");
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const costOf = (model, inTok, outTok) => {
  const p = PRICES[model];
  return p ? (inTok * p.input + outTok * p.output) / 1e6 : null;
};

(async () => {
  const transcripts = [];
  for (const [i, file] of args.entries()) transcripts.push({ name: `transcript ${i + 1}`, text: await readTranscript(file) });

  const runs = [];
  let first = true;
  for (const model of models) {
    for (const t of transcripts) {
      for (const n of COUNTS) {
        if (!first) await sleep(PAUSE_MS);
        first = false;
        const run = { model, task: `${t.name}, ${n} questions`, n };
        const started = Date.now();
        try {
          const { questions, attempts } = await generateQuiz({ text: t.text, n, model, key });
          Object.assign(run, { attempts, valid: questions.length, success: questions.length === n });
        } catch (err) {
          Object.assign(run, { attempts: [], valid: 0, success: false, error: err.message });
        }
        run.latencyMs = Date.now() - started;
        run.inputTokens = run.attempts.reduce((s, a) => s + a.inputTokens, 0);
        run.outputTokens = run.attempts.reduce((s, a) => s + a.outputTokens, 0);
        run.cost = costOf(model, run.inputTokens, run.outputTokens);
        runs.push(run);
        console.log(`${model} | ${run.task} | ${run.success ? "OK" : "FAIL"} | attempts ${run.attempts.length} | ` +
          `${(run.latencyMs / 1000).toFixed(1)} s${run.error ? ` | ${run.error}` : ""}`);
      }
    }
  }

  const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : "n/a");
  const rows = models.map((model) => {
    const rs = runs.filter((r) => r.model === model);
    const atts = rs.flatMap((r) => r.attempts);
    const firstTry = rs.filter((r) => r.attempts[0]?.ok).length;
    const costs = rs.map((r) => r.cost).filter((c) => c !== null);
    const avgCost = costs.length ? costs.reduce((s, c) => s + c, 0) / costs.length : null;
    return `| ${model} | ${rs.filter((r) => r.success).length}/${rs.length} (${pct(rs.filter((r) => r.success).length, rs.length)}) | ` +
      `${pct(atts.filter((a) => a.validJson).length, atts.length)} | ${pct(firstTry, rs.length)} | ` +
      `${rs.filter((r) => r.attempts.length > 1).length} | ` +
      `${(rs.reduce((s, r) => s + r.latencyMs, 0) / rs.length / 1000).toFixed(1)} s | ` +
      `${avgCost === null ? "n/a" : "$" + avgCost.toFixed(5)} |`;
  });

  const detail = runs.map((r) =>
    `| ${r.model} | ${r.task} | ${r.success ? "yes" : "no"} | ${r.valid}/${r.n} | ${r.attempts.length} | ` +
    `${(r.latencyMs / 1000).toFixed(1)} s | ${r.inputTokens} / ${r.outputTokens} | ` +
    `${r.cost === null ? "n/a" : "$" + r.cost.toFixed(5)} | ${r.error || r.attempts.find((a) => !a.ok)?.errors[0] || ""} |`);

  const md = `# Results

Run on ${new Date().toISOString().slice(0, 10)} with \`node bench/run.js\`. Task set: ${transcripts.length} lecture transcript(s) x ${COUNTS.join(", ")} questions = ${COUNTS.length * transcripts.length} tasks per model. Each task uses the extension's prompt, JSON schema, validation and retry-once logic.

| Model | Success | Valid JSON (all attempts) | Valid on 1st try | Retries | Avg latency | Avg cost / task |
|---|---|---|---|---|---|---|
${rows.join("\n")}

- **Success:** the task ended with exactly the requested number of valid questions, after at most one retry.
- **Valid JSON:** share of all API replies (first tries and retries) that parsed as JSON and had a \`questions\` array.
- **Valid on 1st try:** share of tasks whose first reply passed every validation rule, with no retry needed.
- **Retries:** tasks that needed the retry, which sends the validation errors back to the model.
- **Avg latency:** wall-clock time per task, including the retry when there was one.
- **Cost:** tokens the API reported for the task (all attempts, thinking included) at list prices (USD per 1M tokens, input / output: ${Object.entries(PRICES).map(([m, p]) => `${m} $${p.input} / $${p.output}`).join("; ")}).

## Every run

| Model | Task | Success | Valid questions | Attempts | Latency | Tokens in / out | Cost | First validation error |
|---|---|---|---|---|---|---|---|---|
${detail.join("\n")}
`;
  fs.writeFileSync(path.join(__dirname, "..", "RESULTS.md"), md);
  fs.writeFileSync(path.join(__dirname, "results.json"), JSON.stringify(runs, null, 2));
  console.log("\nWrote RESULTS.md and bench/results.json");
})();
