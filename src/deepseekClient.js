// Импортируем конфигурационные параметры из соседнего файла конфигурации config.js
// Здесь хранятся настройки провайдера, API-ключи, URL-адреса и флаги отладки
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

/**
 * Локальная эвристическая функция (заглушка/Mock).
 * Анализирует структуру JS-кода с помощью регулярных выражений и собирает базовое техническое описание
 * без обращения к искусственному интеллекту. Используется для тестов и экономии баланса.
 * @param {string} code - Сырой исходный код на JavaScript для анализа
 * @returns {string} - Сгенерированный шаблон технического описания
 */
function localHeuristicDescription(code) {
  // Проверяем наличие ключевых слов асинхронности (async или await)
  const hasAsync = /\basync\b|\bawait\b/.test(code);
  // Проверяем, объявлен ли в коде класс (Объектно-ориентированный стиль)
  const hasClass = /\bclass\s+\w+/.test(code);
  // Ищем блоки перехвата и обработки исключений try { ... } catch { ... }
  const hasTryCatch = /\btry\b[\s\S]*\bcatch\b/.test(code);
  // Проверяем наличие циклов итерации (for или while)
  const hasLoop = /\bfor\b|\bwhile\b/.test(code);
  // Проверяем, выполняет ли код сетевые запросы через встроенный fetch()
  const hasFetch = /\bfetch\s*\(/.test(code);
  
  // Пытаемся вырезать имя функции или название класса для подстановки в отчет
  const functionNameMatch = code.match(/function\s+([A-Za-z_$][\w$]*)|\bclass\s+([A-Za-z_$][\w$]*)/);
  // Если имя найдено — берем его, иначе используем нейтральное слово "Фрагмент"
  const entityName = functionNameMatch ? (functionNameMatch[1] || functionNameMatch[2]) : "Фрагмент";

  // Динамически собираем массив технологических особенностей кода
  const details = [];
  if (hasAsync) details.push("использует асинхронные конструкции");
  if (hasFetch) details.push("выполняет HTTP-запрос");
  if (hasTryCatch) details.push("содержит обработку ошибок через try/catch");
  if (hasLoop) details.push("применяет итерационный алгоритм");
  if (hasClass) details.push("реализован в объектно-ориентированном стиле");
  // Если ни один паттерн не подошел, пишем, что это простая синхронная утилита
  if (!details.length) details.push("реализован как синхронная утилитарная логика");

  // Возвращаем строго структурированный технический отчет, склеенный через перенос строки (\n)
  return [
    `- Purpose: ${entityName} реализует прикладную операцию над входными данными.`,
    `- Input/Output: Принимает аргументы функции/метода и возвращает вычисленный результат либо структуру данных в зависимости от сценария.`,
    `- Implementation details: Код ${details.join(", ")}.`,
    `- Complexity/Risks: Оценка сложности зависит от размера входных данных; рекомендуется валидация типов и обработка крайних случаев.`
  ].join("\n");
}

/**
 * Вспомогательная функция для определения текущего провайдера нейросети.
 * Читает настройки и возвращает объект с нужными заголовками, ключами и URL.
 * @returns {Object} Конфигурация для выполнения HTTP-запроса
 */
function getProviderConfig() {
  // Если в конфигурации указан OpenRouter, собираем параметры под его спецификацию
  if (MODEL_PROVIDER === "openrouter") {
    return {
      providerName: "OpenRouter",
      apiKey: OPENROUTER_API_KEY,
      apiUrl: OPENROUTER_API_URL,
      model: OPENROUTER_MODEL,
      // OpenRouter требует дополнительные заголовки для ранжирования приложения в их рейтинге
      extraHeaders: {
        "HTTP-Referer": "https://local-coursework-js-techdoc", // URL вашего проекта
        "X-Title": "JS Tech Description Coursework"            // Название проекта
      }
    };
  }

  // По умолчанию возвращаем конфигурацию для прямого подключения к серверам DeepSeek
  return {
    providerName: "DeepSeek",
    apiKey: DEEPSEEK_API_KEY,
    apiUrl: DEEPSEEK_API_URL,
    model: DEEPSEEK_MODEL,
    extraHeaders: {} // Дополнительные специфичные заголовки не требуются
  };
}

/**
 * Главная асинхронная функция генерации технического описания.
 * Передает промпты провайдеру ИИ или перехватывает управление в Mock-режим.
 * @param {Object} params - Параметры запроса
 * @param {string} params.systemPrompt - Системная инструкция, задающая роль для ИИ
 * @param {string} params.userPrompt - Конкретное задание для ИИ (запрос пользователя)
 * @param {string} [params.rawCode=""] - Исходный код (нужен для локального эвристического анализа)
 * @param {number} [params.temperature=0.1] - Степень креативности модели (0.1 — строгие технические ответы)
 * @returns {Promise<Object>} Объект с готовым текстом и техническим именем модели
 */
async function generateWithDeepSeek({ systemPrompt, userPrompt, rawCode = "", temperature = 0.1 }) {
  // Получаем параметры активного на данный момент провайдера (DeepSeek или OpenRouter)
  const provider = getProviderConfig();
  
  // Проверяем условия для включения режима заглушки:
  // Если принудительно включен USE_MOCK_MODEL ИЛИ в конфиге забыли указать API-ключ
  if (USE_MOCK_MODEL || !provider.apiKey) {
    return {
      // Запускаем локальный синтаксический анализатор регулярных выражений
      content: localHeuristicDescription(rawCode || userPrompt),
      model: "mock-deepseek-coder" // Имитируем имя реальной модели в отчете
    };
  }

  // Отправляем асинхронный сетевой POST-запрос к выбранному API через встроенный fetch
  const response = await fetch(provider.apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",            // Передаем данные строго в формате JSON
      Authorization: `Bearer ${provider.apiKey}`,   // Авторизуем наш аккаунт по токену
      ...provider.extraHeaders                      // Подмешиваем специфичные для провайдера заголовки (если есть)
    },
    // Формируем стандартное тело запроса для чат-моделей
    body: JSON.stringify({
      model: provider.model, // Какую именно модель запускать на сервере
      temperature,           // Уровень вариативности ответов
      messages: [            // Массив контекста диалога
        { role: "system", content: systemPrompt }, // Инструкция поведения
        { role: "user", content: userPrompt }     // JavaScript-код на документирование
      ]
    })
  });

  // Если статус-код ответа сервера не лежит в диапазоне 200-299 (например, 401 ошибка авторизации)
  if (!response.ok) {
    const text = await response.text(); // Читаем текстовое описание ошибки от сервера
    throw new Error(`${provider.providerName} API error: ${response.status} ${text}`);
  }

  // Парсим успешный ответ сервера из формата JSON в JavaScript-объект
  const data = await response.json();
  // Извлекаем текст сообщения по стандартному пути разметки ответов языковых моделей
  const content = data.choices?.[0]?.message?.content;
  
  // Если ответ пришел пустой, генерируем исключение, чтобы не ломать цепочку конвейера
  if (!content) {
    throw new Error(`${provider.providerName} API returned empty content.`);
  }

  // Возвращаем финальный результат работы
  return {
    content, // Чистый текст сгенерированной технической документации
    model: data.model || provider.model // Имя модели, которая фактически выполнила генерацию
  };
}

// Экспортируем функцию наружу, чтобы сценарии из папки scripts/ могли её использовать
module.exports = {
  generateWithDeepSeek
};
