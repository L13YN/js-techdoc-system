// Подключаем встроенный модуль Node.js 'path' для безопасной работы с путями файловой системы независимо от ОС (Windows/Linux)
const path = require("path");
// Подключаем встроенный модуль Node.js 'fs' (File System) для чтения файлов и проверки их существования
const fs = require("fs");

// Вычисляем абсолютный путь к корневой директории проекта. 
// __dirname — это текущая папка (src/), а ".." поднимает нас на один уровень выше (в корень проекта).
const ROOT_DIR = path.resolve(__dirname, "..");

// Формируем точный путь к локальному конфигурационному файлу со скрытыми ключами (.env.local) в корне проекта
const LOCAL_ENV_PATH = path.join(ROOT_DIR, ".env.local");

/**
 * Читает текстовый файл .env.local и вручную загружает настройки в глобальный объект process.env.
 * Это избавляет проект от обязательной зависимости от внешней библиотеки dotenv.
 * @param {string} filePath - Абсолютный путь к файлу конфигурации окружения
 */
function loadLocalEnv(filePath) {
  // Если файла .env.local физически не существует в корне, прерываем функцию, чтобы не вызвать ошибку сбоя
  if (!fs.existsSync(filePath)) return;
  
  // Читаем всё содержимое файла в виде одной большой строки в кодировке UTF-8
  const raw = fs.readFileSync(filePath, "utf8");
  
  // Разбиваем текст на массив строк, учитывая особенности переноса строк как на Windows (\r\n), так и на Linux (\n)
  const lines = raw.split(/\r?\n/);
  
  // Перебираем каждую строчку файла в цикле
  for (const line of lines) {
    // Удаляем лишние пробелы в начале и в конце строки
    const trimmed = line.trim();
    
    // Если строка оказалась пустой или является комментарием (начинается с символа решетки #) — пропускаем её
    if (!trimmed || trimmed.startsWith("#")) continue;
    
    // Ищем индекс первого знака равенства "=", который разделяет КЛЮЧ и ЗНАЧЕНИЕ
    const eqIndex = trimmed.indexOf("=");
    // Если знака равенства нет или ключ пустой (например, строка начинается сразу с "="), пропускаем строку
    if (eqIndex <= 0) continue;
    
    // Вырезаем имя переменной (Ключ) от начала строки до знака "=" и убираем случайные пробелы
    const key = trimmed.slice(0, eqIndex).trim();
    // Вырезаем значение переменной от знака "=" до конца строки и убираем пробелы
    let value = trimmed.slice(eqIndex + 1).trim();
    
    // Очищаем значение от возможных кавычек
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      // Срезаем первый и последний символы (кавычки)
      value = value.slice(1, -1);
    }
    
    // Записываем очищенный КЛЮЧ и ЗНАЧЕНИЕ в глобальный системный объект конфигурации Node.js
    process.env[key] = value;
  }
}

// Принудительно запускаем функцию парсинга перед экспортом конфигурации
loadLocalEnv(LOCAL_ENV_PATH);

// Экспортируем готовый объект настроек, который будет использоваться во всех модулях системы
module.exports = {
  // Корень проекта
  ROOT_DIR,
  
  // Абсолютный путь к файлу датасета, где лежат примеры JS-кода и эталонные описания
  DATASET_PATH: path.join(ROOT_DIR, "dataset", "js_techdesc_dataset.jsonl"),
  
  // Абсолютный путь к файлу с шаблонами системных и пользовательских промптов для нейросети
  PROMPTS_PATH: path.join(ROOT_DIR, "prompts", "prompt_templates.json"),
  
  // Путь к папке результатов, куда скрипты будут сохранять готовые отчеты и сгенерированные тексты
  RESULTS_DIR: path.join(ROOT_DIR, "results"),
  
  // Текущий провайдер нейросети (deepseek или openrouter). Переводится в нижний регистр для защиты от опечаток типа "DeepSeek"
  MODEL_PROVIDER: (process.env.MODEL_PROVIDER || "deepseek").toLowerCase(),
  
  // URL-эндпоинт для отправки запросов напрямую к DeepSeek
  DEEPSEEK_API_URL: process.env.DEEPSEEK_API_URL || "https://api.deepseek.com/chat/completions",
  // Имя используемой модели DeepSeek по умолчанию
  DEEPSEEK_MODEL: process.env.DEEPSEEK_MODEL || "deepseek-coder",
  // Секретный токен авторизации DeepSeek (если не задан в .env.local, будет пустой строкой)
  DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY || "",
  
  // URL-эндпоинт для отправки запросов через агрегатор OpenRouter
  OPENROUTER_API_URL: process.env.OPENROUTER_API_URL || "https://openrouter.ai/api/v1/chat/completions",
  // Имя модели на OpenRouter (по умолчанию используется базовая версия чата v3 от марта 2024)
  OPENROUTER_MODEL: process.env.OPENROUTER_MODEL || "deepseek/deepseek-chat-v3-0324",
  // Секретный токен авторизации OpenRouter
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY || "",
  
  // Логический флаг включения Mock-режима (эмуляция ответов локально без затрат денег на API).
  // Читает строку из .env.local, переводит в нижний регистр и строго сравнивает со строкой "true"
  USE_MOCK_MODEL: (process.env.USE_MOCK_MODEL || "false").toLowerCase() === "true"
};
