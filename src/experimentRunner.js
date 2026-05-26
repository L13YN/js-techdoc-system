/**
 * Функция токенизации и очистки текста.
 * Переводит текст в нижний регистр, заменяет все спецсимволы на пробелы и разбивает на массив отдельных слов.
 * @param {string} text - Исходный сырой текст для обработки
 * @returns {string[]} - Очищенный массив слов (токенов)
 */
function tokenize(text) {
  return (text || "")
    .toLowerCase()                         // Приводим к нижнему регистру для исключения разницы регистров (Регистр != регистр)
    .replace(/[^a-zа-я0-9_\s-]/gi, " ")   // Регулярным выражением заменяем знаки препинания на пробелы, оставляя буквы, цифры и дефисы
    .split(/\s+/)                          // Разбиваем строку на элементы по любому количеству идущих подряд пробельных символов
    .filter(Boolean);                      // Удаляем из получившегося массива пустые строки (артефакты разбиения)
}

/**
 * Расчет индекса (коэффициента) сходства Жаккара.
 * Математическая метрика для оценки семантического сходства двух текстов на основе пересечения множеств слов.
 * Формула: J(A, B) = |A ∩ B| / |A ∪ B| (Размер пересечения делить на размер объединения).
 * @param {string} aText - Сгенерированное нейросетью описание
 * @param {string} bText - Эталонное описание из датасета
 * @returns {number} - Значение от 0 (нет общих слов) до 1 (полное совпадение уникальных слов)
 */
function jaccardScore(aText, bText) {
  // Превращаем массивы слов в Множества (Set), чтобы оставить только уникальные слова и исключить повторения
  const a = new Set(tokenize(aText));
  const b = new Set(tokenize(bText));
  
  // Крайний случай: если оба текста оказались абсолютно пустыми, считаем их идентичными (100% сходство)
  if (!a.size && !b.size) return 1;
  
  // Вычисляем мощность (количество элементов) пересечения: ищем слова из множества 'a', которые также присутствуют в множестве 'b'
  const intersection = [...a].filter((token) => b.has(token)).length;
  
  // Вычисляем мощность объединения двух множеств (все уникальные слова из обоих текстов вместе)
  const union = new Set([...a, ...b]).size;
  
  // Чтобы избежать деления на ноль, проверяем существование объединения и возвращаем итоговый коэффициент
  return union ? intersection / union : 0;
}

/**
 * Валидатор структуры сгенерированного отчета.
 * Проверяет наличие строго обязательных заголовков разделов технической документации в ответе ИИ.
 * @param {string} text - Текст, сгенерированный нейросетью
 * @returns {number} - Доля успешно найденных обязательных разделов (от 0 до 1)
 */
function structureScore(text) {
  // Список обязательных маркеров структуры, которые ИИ должен был воссоздать по промпту
  const required = ["Purpose:", "Input/Output:", "Implementation details:", "Complexity/Risks:"];
  
  // Фильтруем массив и оставляем только те маркеры, которые физически подстрокой содержатся в ответе ИИ
  const found = required.filter((item) => text.includes(item)).length;
  
  // Возвращаем отношение найденных разделов к общему числу требуемых (например, 3 из 4 вернет 0.75)
  return found / required.length;
}

/**
 * Эвристический анализатор корректности и технической сдержанности.
 * Наказывает модель штрафными баллами за избыточную категоричность, самоуверенность или маркетинговые заявления.
 * @param {string} generated - Текст описания от ИИ
 * @returns {number} - Итоговый балл корректности
 */
function correctnessHeuristic(generated) {
  // Ищем маркеры "непрофессионального" тона: заявления о 100% стабильности, слова "всегда" или "никогда не ломается"
  const hasDangerousClaims = /100%|always|never fails/i.test(generated);
  
  const base = 0.85; // Базовая оценка корректности для строгого технического тона
  
  // Если опасные фразы найдены, штрафуем модель на 0.25 балла, но следим, чтобы оценка не упала ниже нуля
  return hasDangerousClaims ? Math.max(0, base - 0.25) : base;
}

/**
 * Комплексная оценка одного конкретного тестового примера (сэмпла).
 * Рассчитывает три метрики и выводит взвешенную общую оценку (Total Score).
 * Веса: Семантика (Жаккар) = 50%, Структура = 30%, Корректность = 20%.
 * @param {Object} params - Объект с эталоном и генерацией
 * @param {string} params.reference - Идеальное описание
 * @param {string} params.generated - Ответ ИИ
 * @returns {Object} - Объект с округленными до 4 знаков оценками
 */
function evaluateSample({ reference, generated }) {
  const semantic = jaccardScore(reference, generated); // Считаем семантическое сходство слов
  const structure = structureScore(generated);         // Проверяем наличие разделов документации
  const correctness = correctnessHeuristic(generated); // Проверяем техническую строгость текста
  
  // Вычисляем итоговый интегральный показатель на основе весовых коэффициентов
  const total = semantic * 0.5 + structure * 0.3 + correctness * 0.2;

  // Возвращаем результаты, принудительно округляя числа до четырех знаков после запятой (0.xxxx)
  return {
    semantic_score: Number(semantic.toFixed(4)),
    structure_score: Number(structure.toFixed(4)),
    correctness_score: Number(correctness.toFixed(4)),
    total_score: Number(total.toFixed(4))
  };
}

/**
 * Агрегатор общих результатов эксперимента по всему датасету.
 * Аккумулирует оценки всех протестированных примеров и выводит средние арифметические значения.
 * @param {Object[]} samples - Массив объектов проведенных тестов, содержащих метрики
 * @returns {Object} - Сводный научный отчет по эксперименту
 */
function aggregateResults(samples) {
  // Определяем количество тестов (защита от деления на ноль: если массив пуст, берем 1)
  const n = samples.length || 1;
  
  // С помощью метода .reduce() суммируем баллы по каждой метрике среди всех элементов массива
  const sum = samples.reduce(
    (acc, item) => {
      acc.semantic += item.metrics.semantic_score;
      acc.structure += item.metrics.structure_score;
      acc.correctness += item.metrics.correctness_score;
      acc.total += item.metrics.total_score;
      return acc; // Возвращаем аккумулятор для следующей итерации цикла
    },
    // Начальное состояние аккумулятора (нули по всем показателям)
    { semantic: 0, structure: 0, correctness: 0, total: 0 }
  );

  // Формируем итоговый объект статистики, рассчитывая средние значения и округляя их до 4 знаков
  return {
    sample_count: samples.length, // Общее количество проанализированных примеров
    average_semantic_score: Number((sum.semantic / n).toFixed(4)),
    average_structure_score: Number((sum.structure / n).toFixed(4)),
    average_correctness_score: Number((sum.correctness / n).toFixed(4)),
    average_total_score: Number((sum.total / n).toFixed(4)) // Финальная общая оценка эффективности системы
  };
}

// Экспортируем методы для вызова в скрипте scripts/runExperiments.js, который собирает итоговые отчеты
module.exports = {
  evaluateSample,
  aggregateResults
};
