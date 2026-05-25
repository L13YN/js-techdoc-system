const {
  MODEL_PROVIDER,
  DEEPSEEK_API_KEY,
  DEEPSEEK_API_URL,
  DEEPSEEK_MODEL,
  OPENROUTER_API_KEY,
  OPENROUTER_API_URL,
  OPENROUTER_MODEL,
  USE_MOCK_MODEL
} = require("./config");

function localHeuristicDescription(code) {
  const hasAsync = /\basync\b|\bawait\b/.test(code);
  const hasClass = /\bclass\s+\w+/.test(code);
  const hasTryCatch = /\btry\b[\s\S]*\bcatch\b/.test(code);
  const hasLoop = /\bfor\b|\bwhile\b/.test(code);
  const hasFetch = /\bfetch\s*\(/.test(code);
  const functionNameMatch = code.match(/function\s+([A-Za-z_$][\w$]*)|\bclass\s+([A-Za-z_$][\w$]*)/);
  const entityName = functionNameMatch ? (functionNameMatch[1] || functionNameMatch[2]) : "Фрагмент";

  const details = [];
  if (hasAsync) details.push("использует асинхронные конструкции");
  if (hasFetch) details.push("выполняет HTTP-запрос");
  if (hasTryCatch) details.push("содержит обработку ошибок через try/catch");
  if (hasLoop) details.push("применяет итерационный алгоритм");
  if (hasClass) details.push("реализован в объектно-ориентированном стиле");
  if (!details.length) details.push("реализован как синхронная утилитарная логика");

  return [
    `- Purpose: ${entityName} реализует прикладную операцию над входными данными.`,
    `- Input/Output: Принимает аргументы функции/метода и возвращает вычисленный результат либо структуру данных в зависимости от сценария.`,
    `- Implementation details: Код ${details.join(", ")}.`,
    `- Complexity/Risks: Оценка сложности зависит от размера входных данных; рекомендуется валидация типов и обработка крайних случаев.`
  ].join("\n");
}

function getProviderConfig() {
  if (MODEL_PROVIDER === "openrouter") {
    return {
      providerName: "OpenRouter",
      apiKey: OPENROUTER_API_KEY,
      apiUrl: OPENROUTER_API_URL,
      model: OPENROUTER_MODEL,
      extraHeaders: {
        "HTTP-Referer": "https://local-coursework-js-techdoc",
        "X-Title": "JS Tech Description Coursework"
      }
    };
  }

  return {
    providerName: "DeepSeek",
    apiKey: DEEPSEEK_API_KEY,
    apiUrl: DEEPSEEK_API_URL,
    model: DEEPSEEK_MODEL,
    extraHeaders: {}
  };
}

async function generateWithDeepSeek({ systemPrompt, userPrompt, rawCode = "", temperature = 0.1 }) {
  const provider = getProviderConfig();
  if (USE_MOCK_MODEL || !provider.apiKey) {
    return {
      content: localHeuristicDescription(rawCode || userPrompt),
      model: "mock-deepseek-coder"
    };
  }

  const response = await fetch(provider.apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${provider.apiKey}`,
      ...provider.extraHeaders
    },
    body: JSON.stringify({
      model: provider.model,
      temperature,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ]
    })
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${provider.providerName} API error: ${response.status} ${text}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error(`${provider.providerName} API returned empty content.`);
  }

  return {
    content,
    model: data.model || provider.model
  };
}

module.exports = {
  generateWithDeepSeek
};
