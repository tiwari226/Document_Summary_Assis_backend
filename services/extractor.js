import pkg from "pdf-parse/lib/pdf-parse.js";
const pdf = pkg;
import Tesseract from "tesseract.js";

/**
 * Extract text from a buffer (PDF or image)
 * @param {Buffer} buffer - file buffer from multer
 * @param {string} ext - file extension (pdf, jpg, png)
 */
export async function extractTextFromBuffer(buffer, ext) {
  ext = ext.toLowerCase();
  let text = "";

  if (ext === "pdf") {
    try {
      const data = await pdf(buffer);
      text = data.text.trim();

      // Fallback to OCR if scanned PDF
      if (text.length < 30) {
        console.log("Scanned PDF detected, running OCR...");
        text = await ocrImage(buffer);
      }
    } catch (err) {
      console.error("PDF parse error, falling back to OCR:", err.message);
      text = await ocrImage(buffer);
    }
  } else if (["jpg", "jpeg", "png"].includes(ext)) {
    // Images → OCR directly
    text = await ocrImage(buffer);
  } else {
    throw new Error("Unsupported file type: " + ext);
  }

  return text || "No text extracted.";
}

async function ocrImage(buffer) {
  const result = await Tesseract.recognize(buffer, "eng");
  return result.data.text;
}
