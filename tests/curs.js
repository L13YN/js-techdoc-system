const puppeteer = require('puppeteer');

(async () => {
  // Запускаем браузер Google Chrome через Puppeteer
  const browser = await puppeteer.launch({
    headless: false, // Видимый режим, чтобы видеть браузер
    channel: 'chrome' // Используем установленный Google Chrome
  });

  // Открываем новую страницу
  const page = await browser.newPage();

  // Переходим на главную страницу Google
  await page.goto('https://www.google.com', { waitUntil: 'networkidle2' });

  // Ждем появления поисковой строки и вводим текст
  await page.type('input[name="q"]', 'тестовое сообщение', { delay: 100 });

  // Нажимаем Enter для поиска (опционально)
  await page.keyboard.press('Enter');

  // Ждем 5 секунд, чтобы увидеть результат
  await new Promise(resolve => setTimeout(resolve, 5000));

  // Закрываем браузер
  await browser.close();
})();