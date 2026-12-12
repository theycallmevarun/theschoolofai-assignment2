// Schema and validation for the multiple-choice questions Gemini returns.
//
// Two layers:
//   1. QUIZ_RESPONSE_SCHEMA is sent to Gemini as `responseSchema`, so the model is
//      constrained to produce JSON of this shape.
//   2. validateQuizResponse() checks the parsed reply anyway, because the schema
//      can't express every rule (unique options, non-blank text, no "all of the above",
//      no duplicate questions) and the model can still return bad values.
//
// Loaded by the service worker with importScripts(); also exported for Node tests.

const OPTION_COUNT = 4;
const LIMITS = {
  questionChars: 400,
  optionChars: 250,
  explanationChars: 600,
};
const BANNED_OPTION = /\b(all|none|both|neither) of the (above|options)\b/i;

// Gemini's responseSchema format (an OpenAPI 3.0 subset, uppercase type names).
const QUIZ_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING", description: "The question, under 30 words." },
          options: {
            type: "ARRAY",
            description: "Exactly 4 answer options, each under 18 words.",
            items: { type: "STRING" },
            minItems: OPTION_COUNT,
            maxItems: OPTION_COUNT,
          },
          correctIndex: {
            type: "INTEGER",
            description: "Zero-based index of the correct option in `options`.",
            minimum: 0,
            maximum: OPTION_COUNT - 1,
          },
          explanation: { type: "STRING", description: "One sentence on why the correct option is right." },
        },
        required: ["question", "options", "correctIndex", "explanation"],
        propertyOrdering: ["question", "options", "correctIndex", "explanation"],
      },
    },
  },
  required: ["questions"],
};

const isNonBlankString = (v) => typeof v === "string" && v.trim().length > 0;

// Returns a list of problems with one question; an empty list means it's valid.
function validateQuestion(q) {
  if (!q || typeof q !== "object" || Array.isArray(q)) return ["not an object"];
  const errors = [];

  if (!isNonBlankString(q.question)) errors.push("question must be a non-empty string");
  else if (q.question.trim().length > LIMITS.questionChars) errors.push(`question is longer than ${LIMITS.questionChars} characters`);

  if (!Array.isArray(q.options)) {
    errors.push("options must be an array");
  } else {
    if (q.options.length !== OPTION_COUNT) errors.push(`options must have exactly ${OPTION_COUNT} items (got ${q.options.length})`);
    q.options.forEach((o, i) => {
      if (!isNonBlankString(o)) errors.push(`option ${i} must be a non-empty string`);
      else if (o.trim().length > LIMITS.optionChars) errors.push(`option ${i} is longer than ${LIMITS.optionChars} characters`);
      else if (BANNED_OPTION.test(o)) errors.push(`option ${i} uses "all/none of the above"`);
    });
    const normalized = q.options.filter(isNonBlankString).map((o) => o.trim().toLowerCase());
    if (new Set(normalized).size !== normalized.length) errors.push("options must be distinct");
  }

  if (!Number.isInteger(q.correctIndex)) errors.push("correctIndex must be an integer");
  else if (q.correctIndex < 0 || q.correctIndex >= OPTION_COUNT) errors.push(`correctIndex must be between 0 and ${OPTION_COUNT - 1} (got ${q.correctIndex})`);

  if (!isNonBlankString(q.explanation)) errors.push("explanation must be a non-empty string");
  else if (q.explanation.trim().length > LIMITS.explanationChars) errors.push(`explanation is longer than ${LIMITS.explanationChars} characters`);

  return errors;
}

// Validates the whole parsed reply. Bad questions are dropped, not fatal:
// returns { questions, rejected } where questions are valid, trimmed and de-duplicated
// (at most `max`), and rejected lists { index, errors } for everything dropped.
// Throws only if the reply itself has the wrong shape.
function validateQuizResponse(parsed, max = Infinity) {
  if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.questions)) {
    throw new Error('reply must be an object with a "questions" array');
  }

  const questions = [];
  const rejected = [];
  const seen = new Set();

  parsed.questions.forEach((q, index) => {
    const errors = validateQuestion(q);
    if (!errors.length) {
      const key = q.question.trim().toLowerCase();
      if (seen.has(key)) errors.push("duplicate of an earlier question");
      seen.add(key);
    }
    if (errors.length) return rejected.push({ index, errors });
    if (questions.length >= max) return;
    questions.push({
      question: q.question.trim(),
      options: q.options.map((o) => o.trim()),
      correctIndex: q.correctIndex,
      explanation: q.explanation.trim(),
    });
  });

  return { questions, rejected };
}

if (typeof module !== "undefined") {
  module.exports = { QUIZ_RESPONSE_SCHEMA, OPTION_COUNT, validateQuestion, validateQuizResponse };
}
