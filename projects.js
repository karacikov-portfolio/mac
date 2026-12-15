// =========================================================
// ДАННЫЕ ПОРТФОЛИО (Редактируйте вручную или через Админ-панель)
// =========================================================

const DEFAULT_PROFILE = {
  siteTitle: "karacikov — macOS Portfolio",
  nickname: "karacikov",
  role: "Веб-разработчик • Создатель сайтов и расширений",
  github: "https://github.com/karacikov",
  telegram: "https://t.me/karacikov",
  aboutTitle: "Привет, я karacikov 👋",
  aboutParagraphs: [
    "Занимаюсь веб-разработкой, созданием интерактивных сайтов, Telegram Mini Apps и браузерных расширений для Chrome / Chromium.",
    "Люблю минималистичные интерфейсы, продуманную логику и инструменты, которые автоматизируют рутинные задачи."
  ],
  skills: [
    "HTML5, CSS3, Modern JavaScript (ES6+)",
    "Разработка расширений для браузеров (Manifest V3)",
    "Telegram Bots & Telegram Mini Apps",
    "GitHub Pages, REST API и автоматизация"
  ]
};

// type: "site" (Сайт) или "extension" (Расширение)
const DEFAULT_PROJECTS = [
  {
    id: "karacikov-team",
    type: "site",
    title: "Karacikov Team Portal",
    icon: "🌐",
    color: "linear-gradient(135deg, #007AFF, #38BDF8)",
    status: "Web App",
    shortDesc: "Веб-портал с иерархическим реестром, админ-панелью, доской почёта, архивом и генератором приказов.",
    fullDesc: "Полнофункциональный веб-портал для управления структурой сообщества. Включает мобильную админ-панель, автоматический подсчёт состава, систему наград и генератор документов.",
    features: [
      "Адаптивная панель администратора",
      "Автоматический расчёт численности подразделений",
      "Доска почёта, система медалей и архив",
      "Встроенный генератор шаблонных приказов"
    ],
    tags: ["HTML", "CSS", "JavaScript", "GitHub Pages"],
    liveUrl: "https://github.com/karacikov",
    repoUrl: "https://github.com/karacikov"
  },
  {
    id: "raspisanie-site",
    type: "site",
    title: "Расписание онлайн",
    icon: "📅",
    color: "linear-gradient(135deg, #0EA5E9, #2563EB)",
    status: "GitHub Pages",
    shortDesc: "Быстрый и удобный веб-сайт с расписанием занятий и событий, размещённый на GitHub Pages.",
    fullDesc: "Лёгкое веб-приложение для моментального просмотра актуального расписания с телефона и компьютера без лишних загрузок.",
    features: [
      "Мгновенная загрузка и адаптация под iPhone / ПК",
      "Удобная навигация по дням недели",
      "Хостинг на GitHub Pages"
    ],
    tags: ["HTML", "CSS", "JS", "GitHub Pages"],
    liveUrl: "https://karacikov-raspisanie.github.io",
    repoUrl: "https://github.com/karacikov"
  },
  {
    id: "forum-helper-ext",
    type: "extension",
    title: "Forum Helper (Manifest V3)",
    icon: "🧩",
    color: "linear-gradient(135deg, #7C3AED, #C084FC)",
    status: "Chrome / Chromium",
    shortDesc: "Расширение для Chromium: быстрые шаблоны ответов, форматирование текста и подсветка непроверенных тем.",
    fullDesc: "Браузерное расширение на базе Manifest V3 для ускорения модерации и работы на форуме: готовые шаблоны ответов в один клик, скрытие обработанных тем и визуальная кастомизация профиля.",
    features: [
      "Быстрые шаблоны ответов и rich-text оформление",
      "Подсветка непроверенных заявок и скрытие закрытых тем",
      "Открытие вложенных ссылок в один клик",
      "Построено на современном стандарте Manifest V3"
    ],
    tags: ["Manifest V3", "JavaScript", "Chrome API", "CSS"],
    liveUrl: "https://github.com/karacikov",
    repoUrl: "https://github.com/karacikov"
  },
  {
    id: "tg-mini-apps",
    type: "site",
    title: "Telegram Mini Apps & Bots",
    icon: "🤖",
    color: "linear-gradient(135deg, #10B981, #059669)",
    status: "Telegram WebApp",
    shortDesc: "Набор интерактивных мини-приложений и ботов для Telegram: планировщик задач, дайджест новостей и игры.",
    fullDesc: "Экосистема мини-приложений, встроенных прямо в интерфейс Telegram с поддержкой тем оформления мессенджера и интерактивной логикой.",
    features: [
      "Интеграция с Telegram WebApp SDK",
      "Ежедневный планировщик и новостной дайджест",
      "Интерактивные игровые механики"
    ],
    tags: ["Telegram API", "JavaScript", "HTML5", "CSS3"],
    liveUrl: "https://github.com/karacikov",
    repoUrl: "https://github.com/karacikov"
  },
  {
    id: "rsl-dictionary",
    type: "site",
    title: "Интерактивный справочник РЖЯ",
    icon: "🤟",
    color: "linear-gradient(135deg, #F59E0B, #EA580C)",
    status: "Web Reference",
    shortDesc: "Интерактивный веб-словарь русского жестового языка с быстрым поиском и привязкой слов к жестам.",
    fullDesc: "Веб-справочник для изучения и быстрого поиска жестов русского жестового языка с удобной категоризацией и мгновенным переходом к демонстрации.",
    features: [
      "Быстрый поиск слов и фраз",
      "Интерактивный разбор текстов по жестам",
      "Минималистичный интерфейс"
    ],
    tags: ["HTML", "CSS", "JavaScript"],
    liveUrl: "https://github.com/karacikov",
    repoUrl: "https://github.com/karacikov"
  }
];
