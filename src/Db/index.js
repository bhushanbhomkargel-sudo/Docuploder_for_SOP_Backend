import pkg from "pg";
const { Pool } = pkg;

export const pool = new Pool({
  host: "localhost",
  port: 5432,
  user: "postgres",
  password: "Pass@123",   // 👈 HARD CODED
  database: "Doc_Analysis",
});

// 🔎 Connection test
(async () => {
  try {
    const client = await pool.connect();
    console.log("✅ PostgreSQL connected successfully (HARDCODE TEST)");
    client.release();
  } catch (err) {
    console.error("❌ PostgreSQL connection failed (HARDCODE TEST):", err);
  }
})();
