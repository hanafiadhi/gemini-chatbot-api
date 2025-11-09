import express from "express";
import dotenv from "dotenv";
import multer from "multer";
import fs from "fs";
import cors from "cors";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
dotenv.config();
const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL_NAME = "gemini-2.5-flash";;
const upload = multer({
    storage: multer.memoryStorage(),
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`✅ Gemini API server running at http://localhost:${PORT}`);
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.post('/api/chat', async (req, res) => {
    const { messages } = req.body;
  
    try {
      if (!Array.isArray(messages)) throw new Error('messages must be an array!');
  
      const contents = messages.map(({ role, content }) => ({
        role,
        parts: [
          {
            text: content
          }
        ]
      }));
      
      const response = await genAI.models.generateContent({
        model: MODEL_NAME,
        contents
      });
  
      // ✅ FIX UTAMA: JANGAN pakai response.response.text()
      res.status(200).json({ result: response.text });
  
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
  
app.post("/generate-text", async (req, res) => {
    const { prompt } = req.body;
    if (!prompt?.trim()) {
        return res.status(400).json({ error: "Prompt is required" });
    }
    try {
        const response = await genAI.models.generateContent({ model: MODEL_NAME, contents: prompt });
        res.status(200).json({ result: response.text });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post("/generate-from-image", upload.single("image"), async (req, res) => {
    const { prompt } = req.body;

    if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
    }

    const base64Image = req.file.buffer.toString("base64");

    try {
        const response = await genAI.models.generateContent({
            model: MODEL_NAME,
            contents: [
                { text: prompt, type: "text" },
                { inlineData: { data: base64Image, mimeType: req.file.mimetype } },
            ],
        });

        res.status(200).json({ result: response.text });
    } catch (e) {
        console.log(e);
        res.status(500).json({ message: e.message });
    }
});

app.post("/generate-from-document", upload.single("document"), async (req, res) => {
    const { prompt } = req.body;

    if (!req.file) {
        return res.status(400).json({ message: "No document uploaded" });
    }

    const base64Document = req.file.buffer.toString("base64");

    try {
        const response = await genAI.models.generateContent({
            model: MODEL_NAME,
            contents: [
                {
                    role: "user",
                    parts: [
                        {
                            text: prompt ?? "Tolong buat ringkasan dari dokumen berikut."
                        },
                        {
                            inlineData: {
                                data: base64Document,
                                mimeType: req.file.mimetype
                            }
                        }
                    ]
                }
            ]
        });
        res.status(200).json({ result: response.text });
    } catch (e) {
        console.log(e);
        res.status(500).json({ message: e.message });
    }
});
  
app.post("/generate-from-audio", upload.single("audio"), async (req, res) => {
    const { prompt } = req.body;
    if (!req.file) {
      return res.status(400).json({ message: "No audio uploaded" });
    }
  
    const base64Audio = req.file.buffer.toString("base64");
  
    try {
      const response = await genAI.models.generateContent({
        model: MODEL_NAME,
        contents: [
          {
            role: "user",
            parts: [
              {
                text:
                  prompt ??
                  "Tolong buatkan transkrip dari rekaman berikut."
              },
              {
                inlineData: {
                  data: base64Audio,
                  mimeType: req.file.mimetype
                }
              }
            ]
          }
        ]
      });
      res.status(200).json({ result: response.text });
    } catch (e) {
      res.status(500).json({ message: e.message });
    }
  });
  

app.post("/api/chat-with-history", async (req, res) => {
    const { message, history } = req.body;

    if (!message?.trim()) {
        return res.status(400).json({ error: "Message is required" });
    }

    try {
        const model = genAI.getGenerativeModel({ model: MODEL_NAME });

        // Start chat dengan history jika ada
        const chat = model.startChat({
            history: history || [],
            generationConfig: {
                maxOutputTokens: 1000,
            },
        });

        const result = await chat.sendMessage(message);
        const response = await result.response;

        res.json({
            output: response.text(),
            history: await chat.getHistory()
        });
    } catch (error) {
        console.error("Chat with history error:", error);
        res.status(500).json({ error: error.message });
    }
});

app.get("/health", (req, res) => {
    res.json({
        status: "OK",
        model: MODEL_NAME,
        timestamp: new Date().toISOString()
    });
});