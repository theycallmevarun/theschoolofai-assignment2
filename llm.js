// Claude request + validate + retry-once, shared by the extension (importScripts in
// background.js) and the benchmark (require in bench/run.js). Needs schema.js loaded first.
//
// Uses plain fetch against the Messages API: the extension has no build step, so the
// Anthropic SDK can't be bundled in. The "dangerous-direct-browser-access" header is
// required for calls from a browser; it's acceptable here only because the key is the
// user's own and never leaves their machine.

const S = typeof module !== "undefined"
  ? require("./schema.js")
  : { QUIZ_RESPONSE_SCHEMA, validateQuizResponse };

const API_URL = "https://api.anthropic.com/v1/messages";
const DEFAULT_MODEL = "claude-haiku-5-5"; // cheapest current Claude model

function buildInstructions(n) {
  return (
    `You are given a lecture transcript. Write exactly ${n} multiple-choice questions that test the MOST ` +
    `IMPORTANT concepts a student must understand from this lecture, most important first. Cover key ideas ` +
    `across the whole lecture, not just the beginning. Prefer "why", "how" and "what is the difference" ` +
    `questions over trivia: nothing about names, dates, greetings, course logistics, or things only visible ` +
    `on screen. Ignore filler and transcription errors. Each question has exactly 4 options: one correct, three ` +
    `plausible but clearly wrong to someone who understood the lecture, all similar in length and style. ` +
    `Do not use "all of the above" or "none of the above". Keep the question under 30 words and each option ` +
    `under 18 words. Give a one-sentence explanation of why the correct option is right, based only on the transcript.`
  );
}

class LlmError extends Error {
  constructor(kind, message, status = 0) {
    super(message);
    this.kind = kind; // "network" | "timeout" | "http" | "refusal" | "empty"
    this.status = status;
  }
}

// One Messages API call. Returns { raw, content, usage, stopReason }.
async function callClaude({ model, key, system, messages, timeoutMs }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2026-10-21",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model,
        max_tokens: 16000,
        system,
        messages,
        output_config: {
          effort: "low", // a short structured task: keep thinking (and cost) small
          format: { type: "json_schema", schema: S.QUIZ_RESPONSE_SCHEMA },
        },
      }),
      signal: controller.signal,
    });
  } catch (err) {
    throw err.name === "AbortError"
      ? new LlmError("timeout", "request timed out")
      : new LlmError("network", "couldn't reach the Claude API");
  } finally {
    clearTimeout(timer);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new LlmError("http", data?.error?.message || `HTTP ${res.status}`, res.status);
  if (data.stop_reason === "refusal") throw new LlmError("refusal", "Claude declined this request");
  const content = data.content || [];
  const raw = content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return { raw, content, usage: data.usage || {}, stopReason: data.stop_reason };
}

// Checks one raw reply. ok = valid JSON, right shape, every question valid, and n of them.
function checkReply(raw, n, stopReason) {
  const cutOff = stopReason === "max_tokens" ? " (the reply was cut off at the token limit)" : "";
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    return { ok: false, validJson: false, questions: [], errors: [`reply is not valid JSON${cutOff} (${err.message})`] };
  }
  let result;
  try {
    result = S.validateQuizResponse(parsed, n);
  } catch (err) {
    return { ok: false, validJson: true, questions: [], errors: [err.message] };
  }
  const errors = result.rejected.map((r) => `question ${r.index + 1}: ${r.errors.join("; ")}`);
  if (result.questions.length < n) errors.push(`expected ${n} valid questions, got ${result.questions.length}`);
  return { ok: errors.length === 0, validJson: true, questions: result.questions, errors };
}

// Generates a quiz. If the first reply fails validation, retries once, sending Claude its
// own reply plus the validation errors. Returns { questions, attempts }, where attempts
// records each call (for logging and the benchmark). Throws only if no usable questions
// came back. HTTP/network errors are thrown immediately (not retried here).
async function generateQuiz({ text, n, key, model = DEFAULT_MODEL, timeoutMs = 120_000 }) {
  const system = buildInstructions(n);
  const messages = [{ role: "user", content: `TRANSCRIPT:\n\n${text}` }];
  const attempts = [];
  let best = [];

  for (let attempt = 1; attempt <= 2; attempt++) {
    const started = Date.now();
    const { raw, content, usage, stopReason } = await callClaude({ model, key, system, messages, timeoutMs });
    const check = checkReply(raw, n, stopReason);
    attempts.push({
      attempt,
      latencyMs: Date.now() - started,
      inputTokens: usage.input_tokens || 0,
      outputTokens: usage.output_tokens || 0, // includes thinking tokens
      validJson: check.validJson,
      ok: check.ok,
      errors: check.errors,
    });
    if (check.questions.length > best.length) best = check.questions;
    if (check.ok) break;

    // Retry: pass Claude's reply back unchanged, then exactly what was wrong with it.
    messages.push(
      { role: "assistant", content: content.length ? content : [{ type: "text", text: "(empty reply)" }] },
      {
        role: "user",
        content:
          `Your previous reply failed validation:\n- ${check.errors.join("\n- ")}\n\n` +
          `Reply again with the complete corrected JSON: exactly ${n} questions, each with exactly 4 distinct ` +
          `options, a correctIndex from 0 to 3, and a non-empty explanation.`,
      },
    );
  }

  if (!best.length) throw new LlmError("empty", "no usable questions after retry");
  return { questions: best, attempts };
}

if (typeof module !== "undefined") {
  module.exports = { API_URL, DEFAULT_MODEL, LlmError, buildInstructions, callClaude, checkReply, generateQuiz };
}
