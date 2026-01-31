// /**
//  * Stable Ollama AI Service (Windows-safe)
//  * - llama3 model
//  * - Small context
//  * - Timeout-safe
//  * - Forgiving JSON parsing
//  * - Always returns exactly 10 Q&A
//  */

// const SYSTEM_PROMPT = `
// You are an assistant that generates questions and answers
// based ONLY on the given document.

// Rules:
// - Use only the document text
// - Do not use external knowledge
// - Do not guess or assume
// - If information is missing, answer: "Not found in document"
// - Generate exactly 10 question–answer pairs
// - Keep answers short and factual

// Output format (VERY IMPORTANT):
// Return ONLY valid JSON.
// Do not add any extra text.

// JSON structure:
// {
//   "summary": "short summary of the document",
//   "qa": [
//     { "question": "Question 1?", "answer": "Answer 1" },
//     { "question": "Question 2?", "answer": "Answer 2" }
//   ]
// }
// `;

// const MAX_INPUT_CHARS = 900; // 🔥 slightly lower for llama3 stability

// const trimText = (text = "") => text.slice(0, MAX_INPUT_CHARS);

// /**
//  * Forgiving JSON extractor
//  * - Never throws
//  */
// const extractJsonSafely = (text = "") => {
//   const start = text.indexOf("{");
//   const end = text.lastIndexOf("}");

//   if (start === -1 || end === -1) return null;

//   try {
//     return JSON.parse(text.slice(start, end + 1));
//   } catch {
//     return null;
//   }
// };

// export const analyzeDocumentWithAI = async (
//   documentText,
//   instructions = ""
// ) => {
//   const prompt = `
// ${SYSTEM_PROMPT}

// DOCUMENT:
// """
// ${trimText(documentText)}
// """

// USER INSTRUCTION:
// ${instructions || "Generate 10 questions and answers"}
// `;

//   const controller = new AbortController();
//   const timeoutId = setTimeout(
//     () => controller.abort(),
//     120_000 // ⏱️ llama3 needs more time
//   );

//   let response;
//   try {
//     response = await fetch("http://localhost:11434/api/generate", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({
//         model: "llama3", // ✅ using llama3 as requested
//         prompt,
//         stream: false,
//       }),
//       signal: controller.signal,
//     });
//   } catch (err) {
//     if (err.name === "AbortError") {
//       throw new Error("Ollama request timed out (llama3 is slow on CPU)");
//     }
//     throw err;
//   } finally {
//     clearTimeout(timeoutId);
//   }

//   if (!response.ok) {
//     throw new Error("Ollama API call failed");
//   }

//   const data = await response.json();

//   // 🛡️ Safe parse
//   let result = extractJsonSafely(data.response);

//   if (!result) {
//     console.warn("⚠️ AI returned malformed JSON. Using fallback.");
//     result = { summary: "", qa: [] };
//   }

//   // 🔒 Enforce schema
//   if (typeof result.summary !== "string") {
//     result.summary = "";
//   }

//   if (!Array.isArray(result.qa)) {
//     result.qa = [];
//   }

//   // Normalize Q&A
//   result.qa = result.qa
//     .filter(q => q && typeof q.question === "string")
//     .map(q => ({
//       question: q.question,
//       answer:
//         typeof q.answer === "string"
//           ? q.answer
//           : "Not found in document",
//     }));

//   // Guarantee EXACTLY 10 Q&A
//   while (result.qa.length < 10) {
//     result.qa.push({
//       question: `Auto-generated question ${result.qa.length + 1}?`,
//       answer: "Not found in document",
//     });
//   }

//   result.qa = result.qa.slice(0, 10);

//   return {
//     summary: result.summary,
//     qa: result.qa,
//   };
// };


import Groq from "groq-sdk";

/**
 * Lazy Groq client (ESM + dotenv safe)
 */
let groqClient = null;

function getGroqClient() {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY not found in environment");
  }

  if (!groqClient) {
    groqClient = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });
  }

  return groqClient;
}

/**
 * SYSTEM PROMPT
 */
const SYSTEM_PROMPT = `
You are an assistant that generates questions and answers
based ONLY on the given document.

Rules:
- Use only the document text
- Do not use external knowledge
- Do not guess or assume
- If information is missing, answer: "Not found in document"
- Generate exactly 10 question–answer pairs
- Keep answers short and factual

Output format (VERY IMPORTANT):
Return ONLY valid JSON.
Do not add any extra text.

JSON structure:
{
  "summary": "short summary of the document",
  "qa": [
    { "question": "Question 1?", "answer": "Answer 1" }
  ]
}
`;

/**
 * MAIN AI FUNCTION
 * Returns a JS OBJECT (not string)
 */
export const analyzeDocumentWithAI = async (
  documentText,
  instructions = ""
) => {
  const groq = getGroqClient();

  const prompt = `
DOCUMENT:
"""
${documentText}
"""

USER INSTRUCTION:
${instructions || "Generate 10 questions and answers"}
`;

  const completion = await groq.chat.completions.create({
    model: "llama-3.1-8b-instant",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ],
    temperature: 0,
    max_tokens: 1200,
  });

  const content = completion.choices[0].message.content;

  let result;
  try {
    result = JSON.parse(content);
  } catch (err) {
    throw new Error("Groq returned invalid JSON");
  }

  // 🔒 Enforce schema
  if (typeof result.summary !== "string") {
    result.summary = "";
  }

  if (!Array.isArray(result.qa)) {
    result.qa = [];
  }

  result.qa = result.qa
    .filter(q => q && typeof q.question === "string")
    .map(q => ({
      question: q.question,
      answer:
        typeof q.answer === "string"
          ? q.answer
          : "Not found in document",
    }))
    .slice(0, 10);

  // Guarantee exactly 10 Q&A
  while (result.qa.length < 10) {
    result.qa.push({
      question: `Auto-generated question ${result.qa.length + 1}?`,
      answer: "Not found in document",
    });
  }

  return {
    summary: result.summary,
    qa: result.qa,
  };
};
