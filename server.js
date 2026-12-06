const express = require("express");
const multer = require("multer");
const path = require("path");

const app = express();
const port = process.env.PORT || 3000;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter(_req, file, callback) {
    if (!file.mimetype.startsWith("image/")) {
      return callback(new Error("画像ファイルを選択してください。"));
    }
    callback(null, true);
  },
});

app.use(express.static(path.join(__dirname, "public")));

app.post("/api/generate", upload.single("image"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "画像ファイルを選択してください。" });
  }
  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({ error: "問題生成を利用するには、Render の環境変数 OPENAI_API_KEY を設定してください。" });
  }

  const count = Math.min(20, Math.max(1, Number.parseInt(req.body.count, 10) || 5));
  const level = String(req.body.level || "標準").slice(0, 40);
  const topic = String(req.body.topic || "").slice(0, 200);
  const image = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: "あなたは日本語の学習問題を作成するアシスタントです。画像の教材を読み取り、指定条件に合う問題を作成してください。必ずJSONオブジェクト {\"items\":[{\"question\":\"...\",\"answer\":\"...\",\"explanation\":\"...\"}]} のみを返してください。画像から判読できない内容を推測で補わないでください。",
          },
          {
            role: "user",
            content: [
              { type: "text", text: `画像の内容に基づいて日本語の問題を${count}問作成してください。難易度: ${level}。${topic ? `重点テーマ: ${topic}。` : ""}各問題には簡潔な答えと学習に役立つ補足を付けてください。items配列の要素数は可能な範囲で指定数に合わせてください。` },
              { type: "image_url", image_url: { url: image, detail: "high" } },
            ],
          },
        ],
        max_tokens: 3000,
      }),
    });

    const result = await response.json();
    if (!response.ok) {
      console.error("OpenAI API error:", result.error?.message || response.statusText);
      return res.status(502).json({ error: "問題を生成できませんでした。API キーや利用状況を確認して、もう一度お試しください。" });
    }

    const content = result.choices?.[0]?.message?.content;
    const parsed = JSON.parse(content || "{}");
    const items = Array.isArray(parsed.items)
      ? parsed.items
          .filter((item) => item && typeof item.question === "string" && typeof item.answer === "string")
          .slice(0, 20)
          .map((item) => ({
            question: item.question.slice(0, 2000),
            answer: item.answer.slice(0, 2000),
            explanation: typeof item.explanation === "string" ? item.explanation.slice(0, 3000) : "",
          }))
      : [];

    if (!items.length) {
      return res.status(502).json({ error: "画像から問題を作成できませんでした。別の画像をお試しください。" });
    }
    return res.json({ items });
  } catch (error) {
    console.error("Question generation failed:", error.message);
    return res.status(502).json({ error: "問題の生成中にエラーが発生しました。時間をおいて再度お試しください。" });
  }
});

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "画像のサイズは10MB以下にしてください。" });
  }
  return res.status(400).json({ error: error.message || "リクエストを処理できませんでした。" });
});

app.listen(port, () => console.log(`Study Forge listening on port ${port}`));
