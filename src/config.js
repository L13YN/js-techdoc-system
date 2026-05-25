const path = require("path");
const fs = require("fs");

const ROOT_DIR = path.resolve(__dirname, "..");
const LOCAL_ENV_PATH = path.join(ROOT_DIR, ".env.local");

function loadLocalEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, "utf8");
  const lines = raw.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

loadLocalEnv(LOCAL_ENV_PATH);

module.exports = {
  ROOT_DIR,
  DATASET_PATH: path.join(ROOT_DIR, "dataset", "js_techdesc_dataset.jsonl"),
  PROMPTS_PATH: path.join(ROOT_DIR, "prompts", "prompt_templates.json"),
  RESULTS_DIR: path.join(ROOT_DIR, "results"),
  MODEL_PROVIDER: (process.env.MODEL_PROVIDER || "deepseek").toLowerCase(),
  DEEPSEEK_API_URL: process.env.DEEPSEEK_API_URL || "https://api.deepseek.com/chat/completions",
  DEEPSEEK_MODEL: process.env.DEEPSEEK_MODEL || "deepseek-coder",
  DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY || "",
  OPENROUTER_API_URL: process.env.OPENROUTER_API_URL || "https://openrouter.ai/api/v1/chat/completions",
  OPENROUTER_MODEL: process.env.OPENROUTER_MODEL || "deepseek/deepseek-chat-v3-0324",
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY || "",
  USE_MOCK_MODEL: (process.env.USE_MOCK_MODEL || "false").toLowerCase() === "true"
};
