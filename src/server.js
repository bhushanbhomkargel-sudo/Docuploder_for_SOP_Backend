import "./bootstrap.js"; // 👈 MUST be first, no exceptions

import express from "express";
import cors from "cors";

import analyzeRoute from "./routes/analyze.route.js";
import chatRoutes from "./routes/chat.route.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api", analyzeRoute);
app.use("/api/chats", chatRoutes);

app.get("/", (req, res) => {
  res.send("Server running fine ✅");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("Server running on port", PORT);
});
