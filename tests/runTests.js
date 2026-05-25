const assert = require("assert");
const { buildPrompt } = require("../src/descriptionGenerator");
const { evaluateSample, aggregateResults } = require("../src/experimentRunner");

function testBuildPrompt() {
  const templates = {
    base_template: "Code:\n{{CODE}}",
    few_shot_examples: [{ code: "function a(){}", description: "desc" }]
  };
  const prompt = buildPrompt({ templates, code: "function b(){}" });
  assert(prompt.includes("function a(){}"), "Few-shot example should be included.");
  assert(prompt.includes("function b(){}"), "Code snippet should be embedded.");
}

function testEvaluateSample() {
  const generated = "- Purpose:\n- Input/Output:\n- Implementation details:\n- Complexity/Risks:";
  const metrics = evaluateSample({ reference: "test reference", generated });
  assert(metrics.structure_score === 1, "Structure score should be 1 for full template.");
  assert(metrics.total_score > 0, "Total score should be positive.");
}

function testAggregateResults() {
  const samples = [
    { metrics: { semantic_score: 0.5, structure_score: 1, correctness_score: 0.8, total_score: 0.69 } },
    { metrics: { semantic_score: 0.7, structure_score: 0.75, correctness_score: 0.8, total_score: 0.735 } }
  ];
  const summary = aggregateResults(samples);
  assert(summary.sample_count === 2, "Sample count should match input.");
  assert(summary.average_semantic_score === 0.6, "Average semantic score mismatch.");
}

function run() {
  testBuildPrompt();
  testEvaluateSample();
  testAggregateResults();
  console.log("All tests passed.");
}

run();
