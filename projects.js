// =========================================================
// ДАННЫЕ ПОРТФОЛИО (Редактируйте вручную или через Админ-панель)
// =========================================================

const DEFAULT_SETTINGS = {
  adminPassword: "808",
  defaultTheme: "light",
  footerNote: "© 2026 karacikov"
};

const DEFAULT_CATEGORIES = [
  {
    id: "site",
    sidebarName: "Сайты",
    badgeName: "Сайт",
    color: "#2563EB"
  },
  {
    id: "bot",
    sidebarName: "Telegram боты",
    badgeName: "Telegram бот",
    color: "#10B981"
  },
  {
    id: "extension",
    sidebarName: "Расширения",
    badgeName: "Расширение",
    color: "#8B5CF6"
  }
];

const DEFAULT_PROFILE = {
  siteTitle: "karacikov — Веб-разработка, Telegram-боты и расширения",
  badgeText: "K",
  nickname: "karacikov",
  statusPill: "Доступен для проектов • Web, Telegram Bots & Extensions",
  heroHeadline: "Проектирую и разрабатываю сайты, Telegram-ботов и расширения",
  heroDescription: "Создаю быстрые веб-сервисы, Telegram Mini Apps и браузерные расширения на Manifest V3 — с продуманной архитектурой и чистым интерфейсом.",
  github: "https://github.com/karacikov",
  telegram: "https://t.me/karacikov",
  extraContactLabel: "",
  extraContactUrl: "",
  aboutTitle: "О разработчике",
  aboutParagraphs: [
    "Привет! Я karacikov — создаю веб-приложения, Telegram-ботов, Mini Apps и браузерные расширения для Chrome и Chromium.",
    "Фокусируюсь на скорости работы, понятной логике и инструментах, которые реально упрощают повседневные задачи."
  ],
  skills: [
    "Веб-сайты и SPA на HTML5, CSS3 и Modern JavaScript (ES6+)",
    "Telegram-боты и интерактивные Telegram Mini Apps",
    "Браузерные расширения на стандарте Chrome Manifest V3",
    "Автоматизация, парсинг RSS-лент и деплой на GitHub Pages"
  ]
};

// mockupType: "browser" | "telegram" | "extension"
const DEFAULT_PROJECTS = [
  {
    id: "karacikov-team",
    type: "site",
    mockupType: "browser",
    featured: true,
    title: "Karacikov Team Portal",
    subtitle: "Web App",
    status: "Web App",
    shortDesc: "Веб-портал с иерархическим реестром, мобильной админ-панелью, доской почёта, архивом и генератором приказов.",
    fullDesc: "Полнофункциональный веб-портал для управления структурой сообщества. Включает мобильную админ-панель, автоматический подсчёт состава, систему наград и генератор документов.",
    previewImage: "",
    features: [
      "Адаптивная панель администратора",
      "Автоматический расчёт численности подразделений",
      "Доска почёта, система медалей и архив",
      "Встроенный генератор шаблонных приказов"
    ],
    tags: ["HTML", "CSS", "JavaScript", "GitHub Pages"],
    primaryBtnText: "Открыть сайт ↗",
    liveUrl: "https://github.com/karacikov",
    secondaryBtnText: "GitHub ↗",
    repoUrl: "https://github.com/karacikov"
  },
  {
    id: "forum-helper-ext",
    type: "extension",
    mockupType: "extension",
    featured: true,
    title: "Forum Helper (Manifest V3)",
    subtitle: "Chrome / Chromium",
    status: "Manifest V3",
    shortDesc: "Расширение для Chromium: быстрые шаблоны ответов, форматирование текста и подсветка непроверенных тем.",
    fullDesc: "Браузерное расширение на базе Manifest V3 для ускорения модерации и работы на форуме: готовые шаблоны ответов в один клик, скрытие обработанных тем и визуальная кастомизация профиля.",
    previewImage: "",
    features: [
      "Быстрые шаблоны ответов и rich-text оформление",
      "Подсветка непроверенных заявок и скрытие закрытых тем",
      "Открытие вложенных ссылок в один клик",
      "Построено на современном стандарте Manifest V3"
    ],
    tags: ["Manifest V3", "JavaScript", "Chrome API", "CSS"],
    primaryBtnText: "Открыть расширение ↗",
    liveUrl: "https://github.com/karacikov",
    secondaryBtnText: "GitHub ↗",
    repoUrl: "https://github.com/karacikov"
  },
  {
    id: "raspisanie-site",
    type: "site",
    mockupType: "browser",
    featured: false,
    title: "Расписание онлайн",
    subtitle: "GitHub Pages",
    status: "GitHub Pages",
    shortDesc: "Быстрый веб-сайт с расписанием занятий и событий, размещённый на GitHub Pages.",
    fullDesc: "Лёгкое веб-приложение для моментального просмотра актуального расписания с телефона и компьютера без лишних загрузок.",
    previewImage: "",
    features: [
      "Мгновенная загрузка и адаптация под iPhone / ПК",
      "Удобная навигация по дням недели",
      "Хостинг на GitHub Pages"
    ],
    tags: ["HTML", "CSS", "JS", "GitHub Pages"],
    primaryBtnText: "Открыть сайт ↗",
    liveUrl: "https://karacikov-raspisanie.github.io",
    secondaryBtnText: "GitHub ↗",
    repoUrl: "https://github.com/karacikov"
  },
  {
    id: "tg-planner-bot",
    type: "bot",
    mockupType: "telegram",
    featured: false,
    title: "Telegram Бот — Планировщик",
    subtitle: "Telegram Bot",
    status: "Telegram Bot",
    shortDesc: "Telegram-бот для ведения списка задач на день, напоминаний и быстрого контроля планов прямо в мессенджере.",
    fullDesc: "Персональный бот-планировщик в Telegram: позволяет создавать задачи на день, отмечать выполненные пункты и получать уведомления по расписанию.",
    previewImage: "",
    features: [
      "Создание и отметка задач через удобное меню бота",
      "Автоматические напоминания по времени",
      "Быстрая работа без установки сторонних приложений"
    ],
    tags: ["Telegram Bot API", "Python / JS", "Automation"],
    primaryBtnText: "Открыть бота ↗",
    liveUrl: "https://t.me/karacikov",
    secondaryBtnText: "Репозиторий ↗",
    repoUrl: "https://github.com/karacikov"
  },
  {
    id: "tg-news-bot",
    type: "bot",
    mockupType: "telegram",
    featured: false,
    title: "Telegram Бот — Дайджест новостей",
    subtitle: "Telegram Bot",
    status: "Telegram Bot",
    shortDesc: "Бот для автоматического сбора RSS-лент и отправки утренних и вечерних новостных сводок в Telegram.",
    fullDesc: "Автоматизированный новостной бот, который парсит выбранные RSS-источники, фильтрует дубликаты и формирует компактные утренние и вечерние дайджесты.",
    previewImage: "",
    features: [
      "Автоматический сбор новостей из RSS-источников",
      "Отправка сводок по расписанию (утро / вечер)",
      "Фильтрация повторяющихся публикаций"
    ],
    tags: ["Telegram Bot API", "RSS", "Scheduler"],
    primaryBtnText: "Открыть бота ↗",
    liveUrl: "https://t.me/karacikov",
    secondaryBtnText: "Репозиторий ↗",
    repoUrl: "https://github.com/karacikov"
  },
  {
    id: "tg-mini-apps",
    type: "bot",
    mockupType: "telegram",
    featured: false,
    title: "Telegram Mini Apps",
    subtitle: "Telegram WebApp",
    status: "Telegram WebApp",
    shortDesc: "Интерактивные мини-приложения внутри Telegram с игровой механикой и поддержкой тем мессенджера.",
    fullDesc: "Набор интерактивных мини-приложений (WebApps), запускаемых прямо внутри Telegram с адаптацией под цветовую тему клиента.",
    previewImage: "",
    features: [
      "Интеграция с Telegram WebApp SDK",
      "Интерактивные игровые механики и симуляторы",
      "Мгновенный запуск внутри чата Telegram"
    ],
    tags: ["Telegram WebApp", "JavaScript", "HTML5", "CSS3"],
    primaryBtnText: "Открыть в Telegram ↗",
    liveUrl: "https://t.me/karacikov",
    secondaryBtnText: "Репозиторий ↗",
    repoUrl: "https://github.com/karacikov"
  },
  {
    id: "rsl-dictionary",
    type: "site",
    mockupType: "browser",
    featured: false,
    title: "Интерактивный справочник РЖЯ",
    subtitle: "Web Reference",
    status: "Web Reference",
    shortDesc: "Интерактивный веб-словарь русского жестового языка с быстрым поиском и привязкой слов к жестам.",
    fullDesc: "Веб-справочник для изучения и быстрого поиска жестов русского жестового языка с удобной категоризацией и мгновенным переходом к демонстрации.",
    previewImage: "",
    features: [
      "Быстрый поиск слов и фраз",
      "Интерактивный разбор текстов по жестам",
      "Минималистичный интерфейс"
    ],
    tags: ["HTML", "CSS", "JavaScript"],
    primaryBtnText: "Открыть сайт ↗",
    liveUrl: "https://github.com/karacikov",
    secondaryBtnText: "GitHub ↗",
    repoUrl: "https://github.com/karacikov"
  }
];
