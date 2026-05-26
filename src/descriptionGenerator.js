// Импортируем функцию-клиент для взаимодействия с API (или переключения в Mock-режим)
const { generateWithDeepSeek } = require("./deepseekClient");

/**
 * Вспомогательная функция сборки финального промпта.
 * Объединяет Few-Shot примеры и текущий анализируемый код в единый текст.
 * @param {Object} params - Параметры сборки подсказки
 * @param {Object} params.templates - Объект с шаблонами из prompt_templates.json
 * @param {string} params.code - Исходный код на JavaScript, который необходимо задокументировать
 * @returns {string} - Полный структурированный текст запроса для отправки ИИ
 */
function buildPrompt({ templates, code }) {
  // Трансформируем массив Few-Shot примеров из JSON-файла в единый читаемый текстовый блок
  const examplesBlock = templates.few_shot_examples
    .map((ex, idx) => {
      // Для каждого примера формируем понятную для нейросети разметку с указанием порядкового номера
      return `Example ${idx + 1}\nCode:\n${ex.code}\nDescription:\n${ex.description}`;
    })
    .join("\n\n"); // Склеиваем примеры между собой двойным переносом строки для лучшей читаемости

  // Берем базовый текстовый шаблон и заменяем в нем технический тег-заполнитель {{CODE}} на реальный JS-код проекта
  const basePrompt = templates.base_template.replace("{{CODE}}", code);
  
  // Возвращаем итоговую склейку: сначала идут обучающие примеры (Few-Shot), а затем — основное задание с кодом
  return `${examplesBlock}\n\n${basePrompt}`;
}

/**
 * Главная экспортируемая функция модуля для генерации технической документации.
 * На основе шаблонов формирует полный промпт и передает управление API-клиенту.
 * @param {Object} params - Параметры генерации
 * @param {Object} params.templates - Объект с шаблонами системных и пользовательских инструкций
 * @param {string} params.code - Исходный код, для которого нужно составить описание
 * @returns {Promise<Object>} - Объект с результатом генерации (текст описания и имя модели)
 */
async function generateDescription({ templates, code }) {
  // Вызываем функцию сборки пользовательского промпта, объединяя примеры и целевой код
  const userPrompt = buildPrompt({ templates, code });
  
  // Вызываем асинхронный клиент отправки сетевого запроса к выбранной ИИ-модели
  const result = await generateWithDeepSeek({
    systemPrompt: templates.system_prompt, // Передаем глобальную роль (например, "Ты профессиональный разработчик")
    userPrompt,                            // Передаем собранный блок с примерами и кодом
    rawCode: code                          // Передаем сырой код отдельно (необходим для работы локальной эвристики в Mock-режиме)
  });
  
  // Возвращаем объект ответа { content: "текст_описания", model: "имя_модели" } наружу в конвейер выполнения
  return result;
}

// Экспортируем функции, чтобы их могли использовать пакетные скрипты из папки scripts/
module.exports = {
  buildPrompt,
  generateDescription
};
