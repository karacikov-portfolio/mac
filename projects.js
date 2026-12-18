// =========================================================
// ПОДКЛЮЧЕНИЕ К БАЗЕ ДАННЫХ SUPABASE
// =========================================================
const SUPABASE_CONFIG = {
  url: "https://cpdkkzkizftmuceydyqp.supabase.co",
  anonKey: "sb_publishable_De1nR8_tXRlkV-7BQB17IA_JZ30nQAt",
  table: "portfolio_config",
  rowId: "main"
};

// =========================================================
// ДАННЫЕ ПОРТФОЛИО KARACIKOV (Редактируйте вручную или в Админ-панели)
// =========================================================

const DEFAULT_SETTINGS = {
  adminPassword: "808",
  defaultTheme: "dark",
  footerNote: "© 2026 karacikov"
};

const DEFAULT_CATEGORIES = [
  {
    id: "site",
    sidebarName: "Сайты",
    badgeName: "Сайт",
    color: "#3B82F6"
  },
  {
    id: "extension",
    sidebarName: "Расширения",
    badgeName: "Расширение",
    color: "#8B5CF6"
  },
  {
    id: "bot",
    sidebarName: "Telegram боты",
    badgeName: "Telegram бот",
    color: "#10B981"
  }
];

const DEFAULT_PROFILE = {
  siteTitle: "karacikov — Портфолио: сайты, Telegram-боты и расширения",
  badgeText: "K",
  nickname: "karacikov",
  statusPill: "Веб-разработка • Telegram-боты • Расширения Chrome",
  heroHeadlineStart: "Создаю удобные ",
  heroHeadlineGradient: "веб-сервисы, Telegram-ботов",
  heroHeadlineEnd: " и расширения для браузера",
  heroDescription: "Разрабатываю сайты с админ-панелями, веб-мессенджеры, справочники, Telegram Mini Apps и расширения Manifest V3 для автоматизации ежедневных задач.",
  github: "https://github.com/timabelorusskih533-stack",
  telegram: "https://t.me/botkaracikovbot",
  extraContactLabel: "Telegram Mini App Бот",
  extraContactUrl: "https://t.me/karacikovgiftbot",
  aboutTitle: "О разработчике и проектах",
  aboutParagraphs: [
    "Привет! Я karacikov — создаю практичные веб-приложения, Telegram-ботов, Mini Apps и браузерные расширения для Chrome и Chromium.",
    "Каждый проект решает конкретную задачу: от удобного расписания вуза и справочника НПА до таблиц отчётности с админ-панелью и расширений для автоматизации."
  ],
  skills: [
    "Веб-сайты, порталы и админ-панели (HTML5, CSS3, JavaScript)",
    "Браузерные расширения для Chrome / Chromium (Manifest V3)",
    "Telegram-боты с напоминаниями и новостными сводками",
    "Интерактивные Telegram Mini Apps и публикация на GitHub Pages"
  ]
};

const DEFAULT_PROJECTS = [
  {
    id: "zapisnaya-kniga",
    type: "site",
    featured: true,
    title: "Записная книжка",
    subtitle: "Web Notebook",
    status: "Веб-приложение",
    previewImage: "images/proj-notebook.png",
    shortDesc: "Удобная онлайн записная книжка для заметок, списков дел и важных записей с быстрым доступом с телефона и ПК.",
    fullDesc: "Веб-приложение записной книжки для создания, редактирования и структурирования личных заметок, списков задач и важной информации прямо в браузере.",
    features: [
      "Быстрое создание, редактирование и сохранение заметок",
      "Удобная структура для списков дел и важных записей",
      "Адаптивный интерфейс для смартфона и компьютера"
    ],
    tags: ["HTML", "CSS", "JavaScript", "Web App", "GitHub Pages"],
    primaryBtnText: "Открыть книжку ↗",
    liveUrl: "https://zapisnaya-kniga.github.io/karacikov/",
    secondaryBtnText: "GitHub ↗",
    repoUrl: "https://github.com/timabelorusskih533-stack"
  },
  {
    id: "uni-schedule",
    type: "site",
    featured: true,
    title: "Удобное расписание вуза",
    subtitle: "GitHub Pages",
    status: "Веб-приложение",
    previewImage: "images/proj-schedule.png",
    shortDesc: "Быстрый и наглядный сайт с расписанием занятий вуза, адаптированный под телефон и компьютер.",
    fullDesc: "Веб-сервис для мгновенного просмотра актуального расписания занятий с удобной навигацией и быстрой загрузкой без лишних элементов.",
    features: [
      "Удобный просмотр расписания с телефона и ПК",
      "Быстрая загрузка и понятная структура занятий",
      "Актуализация данных в связке с браузерным расширением"
    ],
    tags: ["HTML", "CSS", "JavaScript", "GitHub Pages"],
    primaryBtnText: "Открыть сайт ↗",
    liveUrl: "https://karacikov-raspisanie.github.io/",
    secondaryBtnText: "GitHub ↗",
    repoUrl: "https://github.com/timabelorusskih533-stack"
  },
  {
    id: "team-board",
    type: "site",
    featured: false,
    title: "Информационная доска о команде",
    subtitle: "Karacikov Team",
    status: "Веб-портал",
    previewImage: "images/proj-team.png",
    shortDesc: "Информационный портал команды с реестром состава, структурой подразделений и актуальными сведениями.",
    fullDesc: "Веб-портал для информационной доски команды: наглядная структура, карточки участников, актуальные объявления и быстрая навигация.",
    features: [
      "Структурированная информационная доска команды",
      "Удобное отображение состава и разделов",
      "Адаптивная вёрстка под любые экраны"
    ],
    tags: ["HTML", "CSS", "JavaScript", "GitHub Pages"],
    primaryBtnText: "Открыть сайт ↗",
    liveUrl: "https://karacikov-npa.github.io/team/",
    secondaryBtnText: "GitHub ↗",
    repoUrl: "https://github.com/timabelorusskih533-stack"
  },
  {
    id: "web-messenger",
    type: "site",
    featured: true,
    title: "Мой веб-мессенджер",
    subtitle: "Web Messenger",
    status: "Веб-приложение",
    previewImage: "images/proj-messenger.png",
    shortDesc: "Собственный веб-мессенджер с современным интерфейсом диалогов, чатами и быстрым обменом сообщениями.",
    fullDesc: "Веб-приложение мессенджера с продуманным интерфейсом списка диалогов, окном переписки и адаптацией под десктоп и мобильные устройства.",
    features: [
      "Современный интерфейс списка чатов и сообщений",
      "Быстрая отправка и отображение переписки",
      "Адаптивный дизайн для компьютера и смартфона"
    ],
    tags: ["JavaScript", "HTML5", "CSS3", "Web App"],
    primaryBtnText: "Открыть мессенджер ↗",
    liveUrl: "https://timabelorusskih533-stack.github.io/karacikov/",
    secondaryBtnText: "GitHub ↗",
    repoUrl: "https://github.com/timabelorusskih533-stack"
  },
  {
    id: "referaty-table",
    type: "site",
    featured: false,
    title: "Таблица отчётов по рефератам",
    subtitle: "С админ-панелью",
    status: "Web App + Admin",
    previewImage: "images/proj-referaty.png",
    shortDesc: "Интерактивная веб-таблица для учёта и отчётности по рефератам со встроенной панелью администратора.",
    fullDesc: "Веб-система учёта рефератов: наглядная таблица статусов, фильтрация и удобная админ-панель для редактирования и контроля выполнения.",
    features: [
      "Наглядная таблица статусов сдачи рефератов",
      "Встроенная админ-панель для управления записями",
      "Быстрый поиск и фильтрация по списку"
    ],
    tags: ["HTML", "CSS", "JavaScript", "Admin Panel"],
    primaryBtnText: "Открыть таблицу ↗",
    liveUrl: "https://timabelorusskih533-stack.github.io/referaty/",
    secondaryBtnText: "GitHub ↗",
    repoUrl: "https://github.com/timabelorusskih533-stack"
  },
  {
    id: "npa-codex",
    type: "site",
    featured: false,
    title: "Удобный сборник НПА для курсантов",
    subtitle: "Справочник НПА",
    status: "Веб-справочник",
    previewImage: "images/proj-npa.png",
    shortDesc: "Структурированный онлайн-справочник нормативно-правовых актов для курсантов с быстрым поиском.",
    fullDesc: "Специализированный веб-сборник нормативно-правовых актов для курсантов: удобное оглавление, быстрый переход к нужным статьям и комфортное чтение с телефона.",
    features: [
      "Удобная структура разделов и нормативных актов",
      "Мгновенный поиск нужных материалов",
      "Оптимизация для быстрого доступа со смартфона"
    ],
    tags: ["HTML", "CSS", "JavaScript", "Справочник"],
    primaryBtnText: "Открыть сборник ↗",
    liveUrl: "https://karacikov-npa.github.io/",
    secondaryBtnText: "GitHub ↗",
    repoUrl: "https://github.com/timabelorusskih533-stack"
  },
  {
    id: "macos-portfolio",
    type: "site",
    featured: false,
    title: "Сайт-портфолио в стиле macOS",
    subtitle: "macOS Concept",
    status: "Web Concept",
    previewImage: "images/proj-macos.png",
    shortDesc: "Интерактивный сайт-портфолио, выполненный в стилистике рабочего стола macOS с окнами и панелью Dock.",
    fullDesc: "Экспериментальная версия сайта-портфолио с имитацией оконного интерфейса macOS, строкой меню, панелью Dock и встроенными мини-приложениями.",
    features: [
      "Оконный интерфейс с перетаскиванием и панелью Dock",
      "Переключение светлой и тёмной темы оформления",
      "Размещено на GitHub Pages"
    ],
    tags: ["HTML", "CSS", "JavaScript", "UI Concept"],
    primaryBtnText: "Открыть сайт ↗",
    liveUrl: "https://karacikov-portfolio.github.io/mac/",
    secondaryBtnText: "GitHub ↗",
    repoUrl: "https://github.com/timabelorusskih533-stack"
  },
  {
    id: "ext-schedule-sync",
    type: "extension",
    featured: false,
    title: "Актуализация сайта с расписанием",
    subtitle: "Chrome Extension",
    status: "Manifest V3",
    previewImage: "images/proj-ext-schedule.png",
    shortDesc: "Браузерное расширение для автоматического обновления и актуализации информации на сайте с расписанием.",
    fullDesc: "Расширение для браузера Chrome / Chromium (ID: bhlecblelmejghapibjpnkjealjgeena), которое упрощает и ускоряет актуализацию данных на сайте с расписанием вуза.",
    features: [
      "Быстрая актуализация данных расписания прямо из браузера",
      "Автоматизация рутинных действий при обновлении",
      "ID расширения: bhlecblelmejghapibjpnkjealjgeena"
    ],
    tags: ["Chrome Extension", "Manifest V3", "JavaScript"],
    primaryBtnText: "Скопировать ссылку ↗",
    liveUrl: "chrome://extensions/?id=bhlecblelmejghapibjpnkjealjgeena",
    secondaryBtnText: "GitHub ↗",
    repoUrl: "https://github.com/timabelorusskih533-stack"
  },
  {
    id: "ext-forum-helper",
    type: "extension",
    featured: false,
    title: "Расширение для удобства на форуме",
    subtitle: "Chrome Extension",
    status: "Manifest V3",
    previewImage: "images/proj-ext-forum.png",
    shortDesc: "Расширение для браузера: быстрые шаблоны ответов, подсветка тем и ускорение работы на форуме.",
    fullDesc: "Браузерное расширение (ID: mfaddhdjdbeeegcaebfhploeeodfjmga) для комфортной работы на форуме: быстрые кнопки ответов, удобная навигация по темам и экономия времени.",
    features: [
      "Быстрые шаблоны ответов и форматирование в один клик",
      "Удобная навигация и выделение важных разделов форума",
      "ID расширения: mfaddhdjdbeeegcaebfhploeeodfjmga"
    ],
    tags: ["Chrome Extension", "Manifest V3", "JavaScript", "CSS"],
    primaryBtnText: "Скопировать ссылку ↗",
    liveUrl: "chrome://extensions/?id=mfaddhdjdbeeegcaebfhploeeodfjmga",
    secondaryBtnText: "GitHub ↗",
    repoUrl: "https://github.com/timabelorusskih533-stack"
  },
  {
    id: "bot-reminders-news",
    type: "bot",
    featured: true,
    title: "Бот с напоминаниями и новостями",
    subtitle: "@botkaracikovbot",
    status: "Telegram Bot",
    previewImage: "images/proj-bot-news.png",
    shortDesc: "Удобный Telegram-бот для создания персональных напоминаний и получения актуальных новостных подборок.",
    fullDesc: "Многофункциональный Telegram-бот @botkaracikovbot: помогает не забывать о важных задачах с помощью гибких напоминаний и присылает свежие новости прямо в чат.",
    features: [
      "Удобное создание и управление напоминаниями в Telegram",
      "Автоматическая рассылка актуальных новостей",
      "Быстрый отклик и простое меню управления"
    ],
    tags: ["Telegram Bot", "Напоминания", "Новости", "Automation"],
    primaryBtnText: "Открыть бота ↗",
    liveUrl: "https://t.me/botkaracikovbot",
    secondaryBtnText: "GitHub ↗",
    repoUrl: "https://github.com/timabelorusskih533-stack"
  },
  {
    id: "bot-mini-apps",
    type: "bot",
    featured: false,
    title: "Бот для мини ТГ приложений (Mini App)",
    subtitle: "@karacikovgiftbot",
    status: "Telegram Mini App",
    previewImage: "images/proj-bot-miniapp.png",
    shortDesc: "Telegram-бот для запуска интерактивных мини-приложений (Mini Apps) прямо внутри мессенджера.",
    fullDesc: "Бот @karacikovgiftbot, объединяющий интерактивные Telegram Mini Apps с современным интерфейсом, запускаемые в один клик внутри Telegram.",
    features: [
      "Мгновенный запуск Telegram Mini Apps внутри чата",
      "Интерактивный интерфейс с поддержкой тем Telegram",
      "Удобная точка входа в мини-приложения"
    ],
    tags: ["Telegram Mini App", "WebApp SDK", "JavaScript"],
    primaryBtnText: "Запустить Mini App ↗",
    liveUrl: "https://t.me/karacikovgiftbot",
    secondaryBtnText: "GitHub ↗",
    repoUrl: "https://github.com/timabelorusskih533-stack"
  }
];
