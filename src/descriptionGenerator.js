const { generateWithDeepSeek } = require("./deepseekClient");

function buildPrompt({ templates, code }) {
  const examplesBlock = templates.few_shot_examples
    .map((ex, idx) => {
      return `Example ${idx + 1}\nCode:\n${ex.code}\nDescription:\n${ex.description}`;
    })
    .join("\n\n");

  const basePrompt = templates.base_template.replace("{{CODE}}", code);
  return `${examplesBlock}\n\n${basePrompt}`;
}

async function generateDescription({ templates, code }) {
  const userPrompt = buildPrompt({ templates, code });
  const result = await generateWithDeepSeek({
    systemPrompt: templates.system_prompt,
    userPrompt,
    rawCode: code
  });
  return result;
}

module.exports = {
  buildPrompt,
  generateDescription
};
