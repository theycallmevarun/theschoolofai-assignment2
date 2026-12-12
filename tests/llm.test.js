// Run with: node --test tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const { checkReply, generateQuiz } = require("../llm.js");

const q = (i) => ({
  question: `Question number ${i}?`,
  options: ["alpha", "beta", "gamma", "delta"],
  correctIndex: i % 4,
  explanation: "Because the lecture says so.",
});
const reply = (obj) => ({
  ok: true,
  json: async () => ({
    content: [{ type: "text", text: typeof obj === "string" ? obj : JSON.stringify(obj) }],
    stop_reason: "end_turn",
    usage: { input_tokens: 100, output_tokens: 50 },
  }),
});

// Replaces fetch with a queue of canned replies and records request bodies.
function mockFetch(replies) {
  const bodies = [];
  global.fetch = async (_url, init) => { bodies.push(JSON.parse(init.body)); return replies.shift(); };
  return bodies;
}

test("checkReply flags invalid JSON, bad shape, bad questions and short lists", () => {
  assert.equal(checkReply("{oops", 2).validJson, false);
  assert.match(checkReply('{"items":[]}', 2).errors[0], /questions/);
  const r = checkReply(JSON.stringify({ questions: [q(1), { ...q(2), correctIndex: 7 }] }), 2);
  assert.equal(r.ok, false);
  assert.match(r.errors.join(" "), /question 2: correctIndex/);
  assert.match(r.errors.join(" "), /expected 2 valid questions, got 1/);
  assert.equal(checkReply(JSON.stringify({ questions: [q(1), q(2)] }), 2).ok, true);
});

test("valid first reply: one call, no retry", async () => {
  const bodies = mockFetch([reply({ questions: [q(1), q(2)] })]);
  const { questions, attempts } = await generateQuiz({ text: "t", n: 2, key: "k" });
  assert.equal(bodies.length, 1);
  assert.equal(questions.length, 2);
  assert.equal(attempts[0].ok, true);
});

test("invalid first reply: retries once and sends the error message back", async () => {
  const bodies = mockFetch([reply("not json"), reply({ questions: [q(1), q(2)] })]);
  const { questions, attempts } = await generateQuiz({ text: "t", n: 2, key: "k" });
  assert.equal(bodies.length, 2);
  const retryTurns = bodies[1].messages;
  assert.equal(retryTurns[1].role, "assistant");
  assert.equal(retryTurns[1].content[0].text, "not json");
  assert.match(retryTurns[2].content, /failed validation:[\s\S]*not valid JSON/);
  assert.equal(bodies[1].output_config.format.type, "json_schema");
  assert.deepEqual(attempts.map((a) => a.ok), [false, true]);
  assert.equal(questions.length, 2);
});

test("retries only once, then keeps the best valid questions", async () => {
  const bodies = mockFetch([reply({ questions: [q(1)] }), reply("still not json"), reply("unused")]);
  const { questions, attempts } = await generateQuiz({ text: "t", n: 2, key: "k" });
  assert.equal(bodies.length, 2);
  assert.equal(attempts.length, 2);
  assert.equal(questions.length, 1);
});

test("throws when neither attempt yields a usable question", async () => {
  mockFetch([reply("x"), reply("y")]);
  await assert.rejects(generateQuiz({ text: "t", n: 2, key: "k" }), /no usable questions/);
});

test("a refusal is reported as an error, not retried", async () => {
  const bodies = mockFetch([{ ok: true, json: async () => ({ content: [], stop_reason: "refusal", usage: {} }) }]);
  await assert.rejects(generateQuiz({ text: "t", n: 2, key: "k" }), /declined/);
  assert.equal(bodies.length, 1);
});
