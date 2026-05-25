const path = require("path");
const { DATASET_PATH, PROMPTS_PATH, RESULTS_DIR } = require("../src/config");
const { readJson, readJsonl, writeJson, nowStamp } = require("../src/utils");
const { generateDescription } = require("../src/descriptionGenerator");

async function main() {
  const dataset = await readJsonl(DATASET_PATH);
  const templates = await readJson(PROMPTS_PATH);

  const generated = [];
  for (const item of dataset) {
    const { content, model } = await generateDescription({
      templates,
      code: item.code
    });
    generated.push({
      id: item.id,
      category: item.category,
      code: item.code,
      reference_description: item.reference_description,
      generated_description: content,
      model
    });
    console.log(`Generated: ${item.id}`);
  }

  const filePath = path.join(RESULTS_DIR, `generated_${nowStamp()}.json`);
  await writeJson(filePath, generated);
  console.log(`Saved generated descriptions to: ${filePath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
