function tokenize(text) {
  return (text || "")
    .toLowerCase()
    .replace(/[^a-zа-я0-9_\s-]/gi, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function jaccardScore(aText, bText) {
  const a = new Set(tokenize(aText));
  const b = new Set(tokenize(bText));
  if (!a.size && !b.size) return 1;
  const intersection = [...a].filter((token) => b.has(token)).length;
  const union = new Set([...a, ...b]).size;
  return union ? intersection / union : 0;
}

function structureScore(text) {
  const required = ["Purpose:", "Input/Output:", "Implementation details:", "Complexity/Risks:"];
  const found = required.filter((item) => text.includes(item)).length;
  return found / required.length;
}

function correctnessHeuristic(generated) {
  const hasDangerousClaims = /100%|always|never fails/i.test(generated);
  const base = 0.85;
  return hasDangerousClaims ? Math.max(0, base - 0.25) : base;
}

function evaluateSample({ reference, generated }) {
  const semantic = jaccardScore(reference, generated);
  const structure = structureScore(generated);
  const correctness = correctnessHeuristic(generated);
  const total = semantic * 0.5 + structure * 0.3 + correctness * 0.2;

  return {
    semantic_score: Number(semantic.toFixed(4)),
    structure_score: Number(structure.toFixed(4)),
    correctness_score: Number(correctness.toFixed(4)),
    total_score: Number(total.toFixed(4))
  };
}

function aggregateResults(samples) {
  const n = samples.length || 1;
  const sum = samples.reduce(
    (acc, item) => {
      acc.semantic += item.metrics.semantic_score;
      acc.structure += item.metrics.structure_score;
      acc.correctness += item.metrics.correctness_score;
      acc.total += item.metrics.total_score;
      return acc;
    },
    { semantic: 0, structure: 0, correctness: 0, total: 0 }
  );

  return {
    sample_count: samples.length,
    average_semantic_score: Number((sum.semantic / n).toFixed(4)),
    average_structure_score: Number((sum.structure / n).toFixed(4)),
    average_correctness_score: Number((sum.correctness / n).toFixed(4)),
    average_total_score: Number((sum.total / n).toFixed(4))
  };
}

module.exports = {
  evaluateSample,
  aggregateResults
};
