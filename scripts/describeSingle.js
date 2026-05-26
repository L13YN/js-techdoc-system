// Подключаем асинхронный модуль Node.js 'fs/promises' для чтения целевых JS-файлов с диска
const fs = require("fs/promises");
// Подключаем модуль 'path' для корректной сборки путей к файлам на любой ОС
const path = require("path");

// Импортируем пути к промптам и папке результатов из нашего конфигурационного файла config.js
const { PROMPTS_PATH, RESULTS_DIR } = require("../src/config");
// Импортируем утилиты для чтения/записи JSON и генерации уникальных временных меток
const { readJson, writeJson, nowStamp } = require("../src/utils");
// Импортируем генератор описаний, который отвечает за Prompt Engineering и вызов ИИ-клиента
const { generateDescription } = require("../src/descriptionGenerator");

/**
 * Функция ручного парсинга аргументов командной строки (флагов).
 * Перебирает массив параметров process.argv и извлекает значения для флагов --code, --file, --category и --id.
 * @param {string[]} argv - Системный массив аргументов process.argv
 * @returns {Object} Объект с распарсенными параметрами запуска
 */
function parseArgs(argv) {
  // Задаем начальные пустые значения по умолчанию
  const args = { code: "", file: "", category: "custom", id: "" };
  
  // Цикл начинается с индекса 2, так как индекс 0 — это путь к Node.exe, а индекс 1 — путь к самому скрипту
  for (let i = 2; i < argv.length; i++) {
    const current = argv[i];
    
    // Если находим флаг --code, забираем следующий элемент массива в качестве строки кода
    if (current === "--code") {
      args.code = argv[++i] || ""; // Оператор ++i сдвигает указатель вперед, чтобы прочитать значение флага
    // Если находим флаг --file, сохраняем путь к файлу с кодом
    } else if (current === "--file") {
      args.file = argv[++i] || "";
    // Категория кода (например: async, loops, oop) для последующей классификации в отчетах
    } else if (current === "--category") {
      args.category = argv[++i] || "custom";
    // Уникальный идентификатор проверяемого фрагмента
    } else if (current === "--id") {
      args.id = argv[++i] || "";
    }
  }
  return args; // Возвращаем собранный объект аргументов
}

/**
 * Функция вывода справочной информации (Help) в консоль.
 * Показывает пользователю примеры правильного запуска скрипта через терминал.
 */
function printHelp() {
  console.log("Usage:");
  console.log("  node .\\scripts\\describeSingle.js --file .\\path\\to\\snippet.js [--id js-999] [--category custom]");
  console.log("  node .\\scripts\\describeSingle.js --code \"function x(){ return 1; }\" [--id js-999] [--category custom]");
}

/**
 * Главная управляющая функция скрипта.
 */
async function main() {
  // Парсим аргументы, переданные пользователем при старте скрипта
  const args = parseArgs(process.argv);
  
  // Критическая валидация: если не передан ни код строкой, ни путь к файлу, запускать нечего
  if (!args.code && !args.file) {
    printHelp();      // Выводим инструкцию по использованию
    process.exit(1);  // Завершаем работу процесса с кодом ошибки 1
  }

  // Тернарный оператор для выбора источника исходного кода:
  // Если передан флаг --file, асинхронно читаем код с диска, иначе используем строку из флага --code
  const code = args.file
    ? await fs.readFile(path.resolve(args.file), "utf8")
    : args.code;

  // Если код после удаления пробелов оказался пустым, генерируем ошибку выполнения
  if (!code.trim()) {
    throw new Error("Input code is empty.");
  }

  // Асинхронно считываем JSON-файл с шаблонами системных и пользовательских промптов
  const templates = await readJson(PROMPTS_PATH);
  
  // Передаем код и шаблоны в ядро генератора. Получаем текст описания и техническое имя модели
  const { content, model } = await generateDescription({ templates, code });

  // Формируем структурированный результирующий JSON-объект для сохранения истории генерации
  const output = {
    id: args.id || `single-${nowStamp()}`, // Если ID не передан, генерируем уникальный на основе даты
    category: args.category,              // Категория фрагмента
    model,                                // Какая модель обработала запрос (или mock)
    code,                                 // Сам исходный код
    generated_description: content,       // Полученный технический текст от ИИ
    created_at: new Date().toISOString()  // Метка времени создания записи в формате ISO
  };

  // Собираем уникальный путь для сохранения файла (результаты складываются в папку results/)
  const outPath = path.join(RESULTS_DIR, `single_description_${nowStamp()}.json`);
  // Записываем сформированный JSON-объект на жесткий диск с красивыми отступами в 2 пробела
  await writeJson(outPath, output);

  // Выводим результат работы пользователю прямо перед глазами в терминал
  console.log("Generated technical description:");
  console.log("-----");
  console.log(content); // Сам текст технической документации от нейросети
  console.log("-----");
  console.log(`Saved to: ${outPath}`); // Информационное сообщение о пути к сохраненному файлу
}

// Запускаем главную функцию проекта и подписываемся на перехват непредвиденных ошибок (try/catch аналог)
main().catch((error) => {
  console.error(error); // Выводим стек ошибки в консоль
  process.exit(1);      // Аварийно останавливаем приложение
});
