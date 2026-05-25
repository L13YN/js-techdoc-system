# Единая система технического описания JavaScript-кода

Проект реализует прототип курсовой работы для автоматического технического документирования JavaScript-кода.

## Реализованные задачи

1. Структурированный датасет фрагментов JavaScript с эталонными техническими описаниями.
2. Слой проектирования промптов: system prompt, базовый шаблон и few-shot примеры.
3. Интеграция с API DeepSeek-Coder и поддержка OpenRouter для генерации.
4. Конвейер экспериментов для оценки качества генерации и формирования отчётов.

## Структура проекта

- `dataset/js_techdesc_dataset.jsonl` — датасет для обучения/оценки.
- `prompts/prompt_templates.json` — шаблоны промптов и примеры.
- `src/deepseekClient.js` — клиент провайдера (DeepSeek/OpenRouter) + mock-режим.
- `src/descriptionGenerator.js` — сборка промпта и логика генерации.
- `src/experimentRunner.js` — метрики оценки и агрегация.
- `scripts/generateDescriptions.js` — пакетная генерация описаний.
- `scripts/runExperiments.js` — эксперимент и отчёт.
- `scripts/describeSingle.js` — описание одного фрагмента кода.
- `tests/runTests.js` — модульные тесты ключевых модулей.
- `run_all.ps1` — полный локальный пайплайн.

## Требования

- Node.js 18+ (протестировано на Node.js 22).
- API-ключ DeepSeek или OpenRouter для работы с реальной моделью.

## Конфигурация

Переменные окружения:

- `MODEL_PROVIDER` — `deepseek` или `openrouter`.
- `DEEPSEEK_API_KEY` — API-ключ DeepSeek.
- `DEEPSEEK_MODEL` — имя модели (по умолчанию `deepseek-coder`).
- `DEEPSEEK_API_URL` — URL эндпоинта.
- `OPENROUTER_API_KEY` — API-ключ OpenRouter.
- `OPENROUTER_MODEL` — имя модели (по умолчанию `deepseek/deepseek-chat-v3-0324`).
- `OPENROUTER_API_URL` — URL эндпоинта.
- `USE_MOCK_MODEL` — `true`/`false`. Укажите `true` для локального теста без API-ключа.

Ключи и настройки по умолчанию можно задать в файле `.env.local` в корне проекта (загружается автоматически при старте).

Пример в PowerShell:

```powershell
$env:USE_MOCK_MODEL="true"
```

Для API DeepSeek:

```powershell
$env:DEEPSEEK_API_KEY="ВАШ_КЛЮЧ"
$env:MODEL_PROVIDER="deepseek"
$env:USE_MOCK_MODEL="false"
```

Для API OpenRouter:

```powershell
$env:OPENROUTER_API_KEY="ВАШ_КЛЮЧ"
$env:MODEL_PROVIDER="openrouter"
$env:USE_MOCK_MODEL="false"
```

## Запуск

### Вариант A: полный пайплайн

```powershell
.\run_all.ps1
```

### Вариант B: по шагам

```powershell
node .\tests\runTests.js
node .\scripts\generateDescriptions.js
node .\scripts\runExperiments.js
```

### Вариант C: описание одного фрагмента (без правки датасета)

Из файла:

```powershell
node .\scripts\describeSingle.js --file .\tests\sample_input.js --id js-single-001 --category demo
```

Из строки кода:

```powershell
node .\scripts\describeSingle.js --code "function square(x){ return x * x; }" --id js-single-002 --category demo
```

## Выходные артефакты

- `results/generated_<timestamp>.json` — сгенерированные технические описания.
- `results/experiment_report_<timestamp>.json` — сводные метрики и оценки по каждому примеру.
- `results/single_description_<timestamp>.json` — описание одного фрагмента.

## Примечания

- В режиме `mock` ответы формируются локальной эвристикой для воспроизводимого офлайн-тестирования.
- В реальном режиме ответы генерируются через выбранного провайдера (DeepSeek или OpenRouter).

## Материалы для курсовой

- `docs/EXPERIMENT_AND_ANALYSIS_RU.md` — текст главы «Эксперимент и анализ результатов».
- `docs/LIMITATIONS_AND_IMPROVEMENTS_RU.md` — ограничения и направления улучшения.
- `docs/REPRODUCTION_GUIDE_RU.md` — пошаговая инструкция по воспроизведению.
- `docs/SYNTHETIC_VS_GITHUB_REPORT_RU.md` — сравнение подвыборок synthetic и GitHub.
- `docs/PRACTICAL_PART_CONCLUSION_RU.md` — заключение по практической части.
