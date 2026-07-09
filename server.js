const express = require("express");
const fs = require("fs");
const path = require("path");
const fetch = global.fetch; // Node 18+ a fetch natif

const app = express();
app.use(express.json());

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const MODEL = process.env.OPENROUTER_MODEL || "anthropic/claude-3-haiku";

// --- Construction du prompt système à partir de tous les fichiers "part-XX-....txt" du dossier racine ---
// Structure à plat : tous les fichiers sont au même niveau que server.js (pas de sous-dossiers).
// Pour ajouter une nouvelle partie : dépose un fichier "part-16-....txt" à la racine et redémarre.
function buildSystemPrompt() {
  const files = fs
    .readdirSync(__dirname)
    .filter((f) => /^part-\d+.*\.txt$/i.test(f))
    .sort(); // tri alphabétique -> respecte part-01, part-02, ...

  const sections = files.map((f) => fs.readFileSync(path.join(__dirname, f), "utf-8").trim());

  console.log(`[CMO PRO] Prompt système assemblé à partir de ${files.length} fichier(s) :`, files);

  return sections.join("\n\n" + "=".repeat(60) + "\n\n");
}

let SYSTEM_PROMPT = buildSystemPrompt();

// --- Historique de conversation en mémoire, par session simple ---
const conversations = {};

// Sert la page de chat directement (index.html est à la racine)
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.post("/api/chat", async (req, res) => {
  try {
    const { sessionId, message } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message manquant." });
    }
    if (!OPENROUTER_API_KEY) {
      return res.status(500).json({ error: "Clé API OpenRouter non configurée sur le serveur." });
    }

    const sid = sessionId || "default";
    if (!conversations[sid]) conversations[sid] = [];

    conversations[sid].push({ role: "user", content: message });
    const trimmedHistory = conversations[sid].slice(-20);

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...trimmedHistory],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Erreur OpenRouter:", errText);
      return res.status(502).json({ error: "Erreur lors de l'appel au modèle IA." });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || "(Réponse vide)";

    conversations[sid].push({ role: "assistant", content: reply });

    res.json({ reply });
  } catch (err) {
    console.error("Erreur serveur:", err);
    res.status(500).json({ error: "Erreur interne du serveur." });
  }
});

app.post("/admin/reload-prompt", (req, res) => {
  SYSTEM_PROMPT = buildSystemPrompt();
  res.json({ status: "ok", message: "Prompt système rechargé." });
});

app.get("/admin/prompt-status", (req, res) => {
  const files = fs.readdirSync(__dirname).filter((f) => /^part-\d+.*\.txt$/i.test(f)).sort();
  res.json({
    totalParties: files.length,
    fichiers: files,
    tailleCaracteres: SYSTEM_PROMPT.length,
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`CMO PRO en écoute sur le port ${PORT}`);
});
