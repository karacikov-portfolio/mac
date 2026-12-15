// =========================================================
// ДАННЫЕ ПОРТФОЛИО (Редактируйте вручную или через Админ-панель)
// =========================================================

const DEFAULT_SETTINGS = {
  adminPassword: "808",
  defaultTheme: "dark",
  footerNote: "© 2026 karacikov. Все права защищены."
};

const DEFAULT_CATEGORIES = [
  {
    id: "site",
    sidebarName: "Сайты",
    badgeName: "Сайт",
    color: "#007AFF"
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
  siteTitle: "karacikov — Портфолио разработчика",
  badgeText: "K",
  nickname: "karacikov",
  statusPill: "Разработка сайтов, Telegram-ботов и расширений",
  heroHeadline: "Создаю быстрые веб-сайты, Telegram-ботов и расширения для браузера",
  heroDescription: "Проектирую удобные веб-сервисы, Telegram Mini Apps и инструменты автоматизации на базе Manifest V3 с акцентом на чистый интерфейс и стабильную работу.",
  github: "https://github.com/karacikov",
  telegram: "https://t.me/karacikov",
  extraContactLabel: "",
  extraContactUrl: "",
  aboutTitle: "О разработчике",
  aboutParagraphs: [
    "Привет! Я karacikov — занимаюсь веб-разработкой, созданием интерактивных сайтов, Telegram-ботов, Mini Apps и браузерных расширений для Chrome / Chromium.",
    "Делаю упор на скорость работы, понятную логику и аккуратный современный дизайн без перегруженных элементов."
  ],
  skills: [
    "HTML5, CSS3, Modern JavaScript (ES6+)",
    "Разработка Telegram-ботов и Telegram Mini Apps",
    "Браузерные расширения на стандарте Manifest V3",
    "GitHub Pages, REST API и автоматизация задач"
  ]
};

const DEFAULT_PROJECTS = [
  {
    id: "karacikov-team",
    type: "site",
    featured: true,
    title: "Karacikov Team Portal",
    subtitle: "Web App",
    icon: "🌐",
    color: "linear-gradient(135deg, #007AFF, #0284C7)",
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
    featured: true,
    title: "Forum Helper (Manifest V3)",
    subtitle: "Chrome / Chromium",
    icon: "🧩",
    color: "linear-gradient(135deg, #7C3AED, #6D28D9)",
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
    featured: false,
    title: "Расписание онлайн",
    subtitle: "GitHub Pages",
    icon: "📅",
    color: "linear-gradient(135deg, #0EA5E9, #2563EB)",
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
    featured: false,
    title: "Telegram Бот — Планировщик",
    subtitle: "Telegram Bot",
    icon: "🤖",
    color: "linear-gradient(135deg, #10B981, #059669)",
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
    featured: false,
    title: "Telegram Бот — Дайджест новостей",
    subtitle: "Telegram Bot",
    icon: "📰",
    color: "linear-gradient(135deg, #06B6D4, #0284C7)",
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
    featured: false,
    title: "Telegram Mini Apps",
    subtitle: "Telegram WebApp",
    icon: "🎮",
    color: "linear-gradient(135deg, #14B8A6, #0D9488)",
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
    featured: false,
    title: "Интерактивный справочник РЖЯ",
    subtitle: "Web Reference",
    icon: "🤟",
    color: "linear-gradient(135deg, #F59E0B, #D97706)",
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
