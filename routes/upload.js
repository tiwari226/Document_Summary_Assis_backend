import express from "express";
import multer from "multer";
import { extractTextFromBuffer } from "../services/extractor.js";
import { summarizeText } from "../services/summarizer.js";

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // allow up to 10MB
});

// Helper: remove non-UTF8 characters
const cleanText = (str) => {
  if (!str) return "";
  return String(str)
    .replace(/\uFFFD/g, "'") // replacement char -> apostrophe
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\uFFFF]/g, ""); // remove weird control chars
};

const VALID_TYPES = new Set(["short", "medium", "long", "all"]);

router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    // read requested summary type from form-data (defaults to 'short')
    let summaryType = (req.body?.summaryType || "short").toString().toLowerCase();
    if (!VALID_TYPES.has(summaryType)) summaryType = "short";

    const fileType = req.file.originalname.split(".").pop().toLowerCase();
    console.log("➡ Extracting text from:", fileType);

    console.time("extract");
    let text = await extractTextFromBuffer(req.file.buffer, fileType);
    console.timeEnd("extract");

    text = cleanText(text);
    console.log("✅ Extracted text length:", text?.length);

    console.log(`➡ Summarizing (${summaryType})...`);
    console.time("summarize");
    let summary = await summarizeText(text, summaryType); // summarizeText must accept type
    console.timeEnd("summarize");

    // sanitize summary: if object, clean each field; if string, clean directly
    if (summary && typeof summary === "object") {
      for (const k of Object.keys(summary)) {
        summary[k] = cleanText(summary[k]);
      }
    } else {
      summary = cleanText(summary);
    }

    console.log("✅ Summarization done");

    return res.json({ text, summary });
  } catch (err) {
    console.error("Upload error:", err);
    return res.status(500).json({ error: "Failed to extract or summarize text" });
  }
});

export default router;
