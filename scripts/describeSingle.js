const fs = require("fs/promises");
const path = require("path");
const { PROMPTS_PATH, RESULTS_DIR } = require("../src/config");
const { readJson, writeJson, nowStamp } = require("../src/utils");
const { generateDescription } = require("../src/descriptionGenerator");

function parseArgs(argv) {
  const args = { code: "", file: "", category: "custom", id: "" };
  for (let i = 2; i < argv.length; i++) {
    const current = argv[i];
    if (current === "--code") {
      args.code = argv[++i] || "";
    } else if (current === "--file") {
      args.file = argv[++i] || "";
    } else if (current === "--category") {
      args.category = argv[++i] || "custom";
    } else if (current === "--id") {
      args.id = argv[++i] || "";
    }
  }
  return args;
}

function printHelp() {
  console.log("Usage:");
  console.log("  node .\\scripts\\describeSingle.js --file .\\path\\to\\snippet.js [--id js-999] [--category custom]");
  console.log("  node .\\scripts\\describeSingle.js --code \"function x(){ return 1; }\" [--id js-999] [--category custom]");
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.code && !args.file) {
    printHelp();
    process.exit(1);
  }

  const code = args.file
    ? await fs.readFile(path.resolve(args.file), "utf8")
    : args.code;

  if (!code.trim()) {
    throw new Error("Input code is empty.");
  }

  const templates = await readJson(PROMPTS_PATH);
  const { content, model } = await generateDescription({ templates, code });

  const output = {
    id: args.id || `single-${nowStamp()}`,
    category: args.category,
    model,
    code,
    generated_description: content,
    created_at: new Date().toISOString()
  };

  const outPath = path.join(RESULTS_DIR, `single_description_${nowStamp()}.json`);
  await writeJson(outPath, output);

  console.log("Generated technical description:");
  console.log("-----");
  console.log(content);
  console.log("-----");
  console.log(`Saved to: ${outPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
