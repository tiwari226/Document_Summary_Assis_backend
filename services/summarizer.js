import { pipeline } from "@xenova/transformers";

let summarizer;

/** Load model once and cache it */
async function getSummarizer() {
  if (!summarizer) {
    // JS-compatible, smaller model for faster inference
    summarizer = await pipeline("summarization", "Xenova/distilbart-cnn-6-6", {
      cache_dir: "./models",
    });
  }
  return summarizer;
}

export async function summarizeText(text, type = "short") {
  try {
    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return type === "all"
        ? { short: "", medium: "", long: "" }
        : "";
    }

    const model = await getSummarizer();

    // Truncate differently depending on requested type to save time
    const limits = {
      short: 800,
      medium: 1600,
      long: 3000,
    };

    const params = {
      short: { max_length: 100, min_length: 50 },
      medium: { max_length: 200, min_length: 75 },
      long: { max_length: 300, min_length: 100 },
    };

    // Helper to run summarization for one spec
    const runOne = async (mode) => {
      const chunk = text.slice(0, limits[mode]);
      const out = await model(chunk, params[mode]);
      return out?.[0]?.summary_text ?? "";
    };

    type = (type || "short").toString().toLowerCase();

    if (type === "all") {
      // Run short & medium & long in parallel (costlier) — useful for "all" use-case
      const [s, m, l] = await Promise.all([
        runOne("short"),
        runOne("medium"),
        runOne("long"),
      ]);
      return { short: s, medium: m, long: l };
    }

    if (type === "short" || type === "medium" || type === "long") {
      const result = await runOne(type);
      return result;
    }

    // fallback: return short summary
    return await runOne("short");
  } catch (err) {
    console.error("Summarizer error:", err);
    // graceful fallback values
    if (type === "all") {
      return {
        short: "Failed to generate summary.",
        medium: "Failed to generate summary.",
        long: "Failed to generate summary.",
      };
    }
    return "Failed to generate summary.";
  }
}
