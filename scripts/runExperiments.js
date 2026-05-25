const fs = require("fs/promises");
const path = require("path");
const { RESULTS_DIR } = require("../src/config");
const { evaluateSample, aggregateResults } = require("../src/experimentRunner");
const { writeJson, nowStamp } = require("../src/utils");

async function getLatestGeneratedFile() {
  const files = await fs.readdir(RESULTS_DIR);
  const generatedFiles = files.filter((name) => /^generated_.*\.json$/.test(name)).sort();
  if (!generatedFiles.length) {
    throw new Error("No generated_*.json file found. Run scripts/generateDescriptions.js first.");
  }
  return path.join(RESULTS_DIR, generatedFiles[generatedFiles.length - 1]);
}

async function main() {
  const generatedFile = await getLatestGeneratedFile();
  const raw = await fs.readFile(generatedFile, "utf8");
  const generated = JSON.parse(raw);

  const samples = generated.map((item) => {
    const metrics = evaluateSample({
      reference: item.reference_description,
      generated: item.generated_description
    });
    return {
      id: item.id,
      category: item.category,
      metrics
    };
  });

  const summary = aggregateResults(samples);
  const report = {
    source_file: generatedFile,
    summary,
    samples
  };

  const reportPath = path.join(RESULTS_DIR, `experiment_report_${nowStamp()}.json`);
  await writeJson(reportPath, report);

  console.log("Experiment complete.");
  console.log(JSON.stringify(summary, null, 2));
  console.log(`Saved report to: ${reportPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
