// Run with: node --test tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const { validateQuestion, validateQuizResponse } = require("../schema.js");

const good = () => ({
  question: "Why does gradient descent use a learning rate?",
  options: ["To control step size", "To pick the loss", "To add layers", "To shuffle data"],
  correctIndex: 0,
  explanation: "The learning rate scales each update step.",
});

test("accepts a well-formed question", () => {
  assert.deepEqual(validateQuestion(good()), []);
});

test("rejects missing or wrong-typed fields", () => {
  assert.deepEqual(validateQuestion(null), ["not an object"]);
  assert.match(validateQuestion({ ...good(), question: "  " })[0], /question/);
  assert.match(validateQuestion({ ...good(), options: "a,b,c,d" })[0], /options must be an array/);
  assert.match(validateQuestion({ ...good(), correctIndex: "0" })[0], /integer/);
  assert.match(validateQuestion({ ...good(), explanation: undefined })[0], /explanation/);
});

test("rejects wrong option count, blank, duplicate or banned options", () => {
  assert.match(validateQuestion({ ...good(), options: ["a", "b", "c"] })[0], /exactly 4/);
  assert.match(validateQuestion({ ...good(), options: ["a", "b", "", "d"] })[0], /option 2/);
  assert.match(validateQuestion({ ...good(), options: ["a", "B", "b ", "d"] })[0], /distinct/);
  assert.match(validateQuestion({ ...good(), options: ["a", "b", "c", "All of the above"] })[0], /above/);
});

test("rejects out-of-range correctIndex", () => {
  assert.match(validateQuestion({ ...good(), correctIndex: 4 })[0], /between 0 and 3/);
  assert.match(validateQuestion({ ...good(), correctIndex: -1 })[0], /between 0 and 3/);
});

test("validateQuizResponse throws on a bad top-level shape", () => {
  assert.throws(() => validateQuizResponse(null));
  assert.throws(() => validateQuizResponse({ questions: "nope" }));
});

test("validateQuizResponse keeps valid, drops invalid and duplicates, trims, caps at max", () => {
  const dup = { ...good(), question: "  WHY does gradient descent use a learning rate? " };
  const other = { ...good(), question: "  What is overfitting? ", options: [" x ", "y", "z", "w"] };
  const third = { ...good(), question: "What is a loss function?" };
  const { questions, rejected } = validateQuizResponse(
    { questions: [good(), { ...good(), correctIndex: 9 }, dup, other, third] }, 2);

  assert.equal(questions.length, 2);
  assert.equal(questions[1].question, "What is overfitting?");
  assert.equal(questions[1].options[0], "x");
  assert.deepEqual(rejected.map((r) => r.index), [1, 2]);
  assert.match(rejected[1].errors[0], /duplicate/);
});
