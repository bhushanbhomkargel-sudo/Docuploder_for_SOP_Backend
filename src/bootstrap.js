import dotenv from "dotenv";

// Explicit path, Windows-safe
dotenv.config({ path: ".env" });

console.log(
  "BOOTSTRAP ENV CHECK:",
  process.env.GROQ_API_KEY ? "GROQ KEY LOADED ✅" : "GROQ KEY MISSING ❌"
);
