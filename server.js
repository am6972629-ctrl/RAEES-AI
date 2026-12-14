require("dotenv").config();

const express = require("express");
const fs = require("fs");
const path = require("path");
const { GoogleGenAI } = require("@google/genai");

const app = express();
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") { res.status(204); return res.end(); }
  next();
});
app.use(express.json({ limit: "1mb" }));
app.use(express.static("public", { preflightContinue: true }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

const dataDir = path.join(__dirname, "data");
fs.mkdirSync(dataDir, { recursive: true });
const memoryFile = path.join(dataDir, "memory.json");

function loadMemory() {
  try {
    return JSON.parse(fs.readFileSync(memoryFile, "utf8"));
  } catch {
    return [];
  }
}

function saveMemory(memory) {
  fs.writeFileSync(memoryFile, JSON.stringify(memory, null, 2));
}

app.get("/api/status", (req, res) => {
  res.json({ name: "RAEES AI", status: "ONLINE" });
});

app.get("/api/memory", (req, res) => {
  res.json({ count: loadMemory().length });
});

app.post("/api/chat", async (req, res) => {
  try {
    const message = String(req.body.message || "").trim();

    if (!message) {
      return res.status(400).json({ error: "Message khali hai." });
    }

    const memory = loadMemory();
    const recent = memory.slice(-50);

    const history = recent.map(item =>
      `${item.role === "user" ? "User" : "RAEES"}: ${item.text}`
    ).join("\n");

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `You are RAEES AI, a helpful Pakistani personal assistant.
Always reply in natural Pakistani Urdu using Urdu script (اردو رسم الخط).
Never write Urdu replies in Roman Urdu.
Use simple, natural Pakistani Urdu pronunciation and vocabulary.
Use English only for technical words when necessary.
Address the user respectfully as  Sir.
Your name is RAEES.
Use the conversation memory when relevant.
Never claim to remember something that is not in the memory.

Previous conversation:
${history}

User: ${message}
RAEES:`,
    });

    const reply = response.text || "Jawab nahi mila.";

    memory.push(
      { role: "user", text: message, time: new Date().toISOString() },
      { role: "assistant", text: reply, time: new Date().toISOString() }
    );

    saveMemory(memory.slice(-500));

    res.json({ reply });
  } catch (error) {
    console.error("Gemini error:", error.message);
    res.status(500).json({ error: "AI connection error." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`RAEES AI with Memory running on port ${PORT}`);
});
