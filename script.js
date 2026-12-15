// =========================================================
// Cyber-Editorial Portfolio Logic & Extended Admin Panel
// =========================================================

document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "karacikov_portfolio_v6";

  const COLOR_PRESETS = [
    "linear-gradient(135deg, #2563EB, #06B6D4)",
    "linear-gradient(135deg, #10B981, #059669)",
    "linear-gradient(135deg, #7C3AED, #6366F1)",
    "linear-gradient(135deg, #0284C7, #2563EB)",
    "linear-gradient(135deg, #D97706, #EA580C)",
    "linear-gradient(135deg, #DB2777, #9333EA)"
  ];

  // Векторные SVG-иконки вместо стандартных эмодзи
  const SVG_ICONS = {
    globe: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
    bot: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>`,
    puzzle: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.24c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.24c-.464.18-.894.527-.967 1.02Z"/></svg>`,
    calendar: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
    news: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8V6Z"/></svg>`,
    gamepad: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="6" x2="10" y1="12" y2="12"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="15" x2="15.01" y1="13" y2="13"/><line x1="18" x2="18.01" y1="11" y2="11"/><rect width="20" height="12" x="2" y="6" rx="2"/></svg>`,
    book: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`,
    code: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`
  };

  const ICON_LABELS = {
    globe: "Глобус (Сайт)",
    bot: "Самолёт (Telegram Бот)",
    puzzle: "Пазл (Расширение)",
    calendar: "Календарь",
    news: "Новости / RSS",
    gamepad: "Игра / Mini App",
    book: "Справочник / База",
    code: "Код / Утилита"
  };

  function getIconSvg(iconType, fallbackCategory) {
    if (iconType && SVG_ICONS[iconType]) return SVG_ICONS[iconType];
    if (fallbackCategory === "bot") return SVG_ICONS.bot;
    if (fallbackCategory === "extension") return SVG_ICONS.puzzle;
    return SVG_ICONS.globe;
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadPortfolioData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.profile && Array.isArray(parsed.projects)) {
          return {
            settings: Object.assign(clone(DEFAULT_SETTINGS), parsed.settings || {}),
            categories: Array.isArray(parsed.categories) && parsed.categories.length
              ? parsed.categories
              : clone(DEFAULT_CATEGORIES),
            profile: Object.assign(clone(DEFAULT_PROFILE), parsed.profile),
            projects: parsed.projects
          };
        }
      }
    } catch (err) {
      console.warn("Ошибка чтения сохранённых данных:", err);
    }
    return {
      settings: clone(DEFAULT_SETTINGS),
      categories: clone(DEFAULT_CATEGORIES),
      profile: clone(DEFAULT_PROFILE),
      projects: clone(DEFAULT_PROJECTS)
    };
  }

  let state = loadPortfolioData();

  function savePortfolioData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    renderAll();
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function hexToRgba(hex, alpha) {
    const clean = String(hex || "#3B82F6").replace("#", "").trim();
    if (clean.length === 6) {
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
      }
    }
    return `rgba(59, 130, 246, ${alpha})`;
  }

  function getCategoryInfo(typeId) {
    const found = state.categories.find(c => c.id === typeId);
    if (found) return found;
    return {
      id: typeId || "site",
      sidebarName: "Проекты",
      badgeName: "Проект",
      color: "#3B82F6"
    };
  }

  function getSortedProjects(list) {
    return [...list].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  }

  // Эффект подсветки карточек за курсором
  document.addEventListener("mousemove", (e) => {
    document.querySelectorAll(".spotlight-surface").forEach(el => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      el.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  });

  // ---------------------------------------------------------
  // 1. Theme Switcher
  // ---------------------------------------------------------
  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("karacikov_theme_v6", theme);
    const sun = document.getElementById("icon-sun");
    const moon = document.getElementById("icon-moon");
    if (theme === "dark") {
      sun.style.display = "inline";
      moon.style.display = "none";
    } else {
      sun.style.display = "none";
      moon.style.display = "inline";
    }
  }

  setTheme(localStorage.getItem("karacikov_theme_v6") || state.settings.defaultTheme || "dark");

  document.getElementById("theme-toggle").addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    setTheme(cur === "dark" ? "light" : "dark");
  });

  // ---------------------------------------------------------
  // 2. Hero, Interactive Console & About Render
  // ---------------------------------------------------------
  let consoleCatId = state.categories[0]?.id || "site";

  function renderHeroAndProfile() {
    document.title = state.profile.siteTitle || "karacikov — Портфолио";
    document.getElementById("brand-badge-text").textContent = state.profile.badgeText || "K";
    document.getElementById("footer-badge").textContent = state.profile.badgeText || "K";
    document.getElementById("nav-nickname").textContent = state.profile.nickname || "karacikov";
    document.getElementById("hero-status-text").textContent = state.profile.statusPill || "";
    document.getElementById("hero-title").textContent = state.profile.heroHeadline || "";
    document.getElementById("hero-desc").textContent = state.profile.heroDescription || "";
    document.getElementById("hero-tg-btn").href = state.profile.telegram || "#";
    document.getElementById("hero-gh-btn").href = state.profile.github || "#";
    document.getElementById("footer-copy").textContent = state.settings.footerNote || "© 2026 karacikov";

    // Metrics
    const statsEl = document.getElementById("hero-stats");
    statsEl.innerHTML = state.categories.map(cat => {
      const count = state.projects.filter(p => p.type === cat.id).length;
      return `
        <div class="metric-item">
          <span class="metric-val" style="color:${escapeHtml(cat.color)};">${count}</span>
          <span class="metric-lbl">${escapeHtml(cat.sidebarName)}</span>
        </div>
      `;
    }).join("");

    // Interactive Console on Hero Right
    if (!state.categories.some(c => c.id === consoleCatId)) {
      consoleCatId = state.categories[0]?.id || "site";
    }

    const consoleTabsEl = document.getElementById("hero-console-tabs");
    consoleTabsEl.innerHTML = state.categories.map(cat => `
      <button class="console-tab ${consoleCatId === cat.id ? "active" : ""}" data-console-cat="${escapeHtml(cat.id)}">
        ${escapeHtml(cat.sidebarName)}
      </button>
    `).join("");

    consoleTabsEl.querySelectorAll("[data-console-cat]").forEach(btn => {
      btn.addEventListener("click", () => {
        consoleCatId = btn.dataset.consoleCat;
        renderHeroAndProfile();
      });
    });

    const consoleBodyEl = document.getElementById("hero-console-body");
    const sampleList = getSortedProjects(state.projects.filter(p => p.type === consoleCatId)).slice(0, 3);
    if (sampleList.length === 0) {
      consoleBodyEl.innerHTML = `<p style="color:var(--text-dim); font-size:13.5px;">В этой категории пока нет проектов.</p>`;
    } else {
      consoleBodyEl.innerHTML = sampleList.map(p => `
        <div class="console-mini-card" data-console-open="${escapeHtml(p.id)}">
          <div class="cmc-left">
            <div class="cmc-svg" style="background:${escapeHtml(p.color)};">
              ${getIconSvg(p.iconType, p.type)}
            </div>
            <div class="cmc-info">
              <h4>${escapeHtml(p.title)}</h4>
              <p>${escapeHtml(p.shortDesc)}</p>
            </div>
          </div>
          <span class="cmc-arrow">↗</span>
        </div>
      `).join("");

      consoleBodyEl.querySelectorAll("[data-console-open]").forEach(card => {
        card.addEventListener("click", () => openProjectModal(card.dataset.consoleOpen));
      });
    }

    // About & Skills
    document.getElementById("about-card").innerHTML = `
      <span class="sec-kicker">// ABOUT</span>
      <h2>${escapeHtml(state.profile.aboutTitle || "О разработчике")}</h2>
      ${(state.profile.aboutParagraphs || []).map(p => `<p>${escapeHtml(p)}</p>`).join("")}
    `;

    document.getElementById("skills-card").innerHTML = `
      <span class="sec-kicker">// FOCUS</span>
      <h3>Специализация и стек</h3>
      <ul class="stack-items">
        ${(state.profile.skills || []).map(s => `<li>${escapeHtml(s)}</li>`).join("")}
      </ul>
    `;

    // Contacts
    const extraHtml = state.profile.extraContactLabel && state.profile.extraContactUrl
      ? `<a class="contact-link-box" href="${escapeHtml(state.profile.extraContactUrl)}" target="_blank" rel="noopener noreferrer">
           <strong>${escapeHtml(state.profile.extraContactLabel)} ↗</strong>
           <span>${escapeHtml(state.profile.extraContactUrl.replace(/^https?:\/\//, ""))}</span>
         </a>`
      : "";

    document.getElementById("contacts-links").innerHTML = `
      <a class="contact-link-box" href="${escapeHtml(state.profile.telegram)}" target="_blank" rel="noopener noreferrer">
        <strong>Telegram ↗</strong>
        <span>${escapeHtml(state.profile.telegram.replace(/^https?:\/\//, ""))}</span>
      </a>
      <a class="contact-link-box" href="${escapeHtml(state.profile.github)}" target="_blank" rel="noopener noreferrer">
        <strong>GitHub ↗</strong>
        <span>${escapeHtml(state.profile.github.replace(/^https?:\/\//, ""))}</span>
      </a>
      ${extraHtml}
    `;
  }

  // ---------------------------------------------------------
  // 3. Projects Filter & Grid Render
  // ---------------------------------------------------------
  let currentCategory = "all";
  let currentQuery = "";

  const categoryTabsEl = document.getElementById("category-tabs");
  const projectsGridEl = document.getElementById("projects-grid");
  const searchInputEl = document.getElementById("project-search");

  function renderCategoryTabs() {
    const tabs = [
      { id: "all", label: "Все", count: state.projects.length },
      ...state.categories.map(c => ({
        id: c.id,
        label: c.sidebarName,
        count: state.projects.filter(p => p.type === c.id).length
      }))
    ];

    categoryTabsEl.innerHTML = tabs.map(t => `
      <button class="seg-btn ${currentCategory === t.id ? "active" : ""}" data-cat="${escapeHtml(t.id)}">
        <span>${escapeHtml(t.label)}</span>
        <span class="seg-count">${t.count}</span>
      </button>
    `).join("");

    categoryTabsEl.querySelectorAll(".seg-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        currentCategory = btn.dataset.cat;
        renderCategoryTabs();
        renderProjectsGrid();
      });
    });
  }

  function renderProjectsGrid() {
    const q = currentQuery.trim().toLowerCase();
    const list = getSortedProjects(
      state.projects.filter(p => {
        const matchCat = currentCategory === "all" || p.type === currentCategory;
        const matchQuery =
          !q ||
          p.title.toLowerCase().includes(q) ||
          (p.subtitle || "").toLowerCase().includes(q) ||
          p.shortDesc.toLowerCase().includes(q) ||
          (p.tags || []).some(t => t.toLowerCase().includes(q));
        return matchCat && matchQuery;
      })
    );

    if (list.length === 0) {
      projectsGridEl.innerHTML = `
        <div class="work-card spotlight-surface" style="grid-column: 1 / -1; text-align:center; color:var(--text-dim);">
          Ничего не найдено по вашему запросу.
        </div>
      `;
      return;
    }

    projectsGridEl.innerHTML = list.map(project => {
      const cat = getCategoryInfo(project.type);
      const pillBg = hexToRgba(cat.color, 0.16);
      const previewImg = project.previewImage
        ? `<img class="work-card-img" src="${escapeHtml(project.previewImage)}" alt="${escapeHtml(project.title)}" />`
        : "";

      return `
        <article class="work-card spotlight-surface">
          ${previewImg}
          <div class="work-top">
            <div class="work-icon-box" style="background: ${escapeHtml(project.color)};">
              ${getIconSvg(project.iconType, project.type)}
            </div>
            <div class="work-badges">
              ${project.featured ? `<span class="pin-pill">★ Топ</span>` : ""}
              <span class="cat-pill" style="background:${pillBg}; color:${escapeHtml(cat.color)};">
                ${escapeHtml(cat.badgeName)}
              </span>
            </div>
          </div>

          <div class="work-heading">
            <h3>${escapeHtml(project.title)}</h3>
            ${project.subtitle ? `<span class="work-sub">${escapeHtml(project.subtitle)}</span>` : ""}
          </div>

          <p class="work-desc">${escapeHtml(project.shortDesc)}</p>

          <div class="work-tags">
            ${(project.tags || []).map(tag => `<span class="tech-tag">${escapeHtml(tag)}</span>`).join("")}
          </div>

          <div class="work-footer">
            <button class="btn-outline btn-sm" data-open-details="${escapeHtml(project.id)}">Подробнее</button>
            <a class="btn-solid btn-sm" href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener noreferrer">
              ${escapeHtml(project.primaryBtnText || "Открыть ↗")}
            </a>
          </div>
        </article>
      `;
    }).join("");

    projectsGridEl.querySelectorAll("[data-open-details]").forEach(btn => {
      btn.addEventListener("click", () => openProjectModal(btn.dataset.openDetails));
    });
  }

  searchInputEl.addEventListener("input", (e) => {
    currentQuery = e.target.value;
    renderProjectsGrid();
  });

  // ---------------------------------------------------------
  // 4. Project Detail Modal
  // ---------------------------------------------------------
  const projectModal = document.getElementById("project-modal");
  const projectModalContent = document.getElementById("project-modal-content");

  function openProjectModal(projectId) {
    const project = state.projects.find(p => p.id === projectId);
    if (!project) return;
    const cat = getCategoryInfo(project.type);

    const previewImg = project.previewImage
      ? `<img class="dm-img" src="${escapeHtml(project.previewImage)}" alt="${escapeHtml(project.title)}" />`
      : "";

    const secondaryBtn = project.repoUrl
      ? `<a class="btn-outline" href="${escapeHtml(project.repoUrl)}" target="_blank" rel="noopener noreferrer">
           ${escapeHtml(project.secondaryBtnText || "GitHub ↗")}
         </a>`
      : "";

    projectModalContent.innerHTML = `
      <div class="dm-head">
        <div class="dm-icon" style="background:${escapeHtml(project.color)};">
          ${getIconSvg(project.iconType, project.type)}
        </div>
        <div>
          <span class="cat-pill" style="display:inline-block; margin-bottom:8px; background:${hexToRgba(cat.color, 0.16)}; color:${escapeHtml(cat.color)};">
            ${escapeHtml(cat.badgeName)}${project.status ? " • " + escapeHtml(project.status) : ""}
          </span>
          <h2>${escapeHtml(project.title)}</h2>
          <p>${escapeHtml(project.fullDesc || project.shortDesc)}</p>
        </div>
      </div>

      ${previewImg}

      <div class="dm-sub">Ключевые возможности</div>
      <ul class="dm-list">
        ${(project.features || []).map(f => `<li>${escapeHtml(f)}</li>`).join("")}
      </ul>

      <div class="dm-sub">Стек технологий</div>
      <div class="work-tags">
        ${(project.tags || []).map(t => `<span class="tech-tag">${escapeHtml(t)}</span>`).join("")}
      </div>

      <div class="dm-cta">
        <a class="btn-solid" href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener noreferrer">
          ${escapeHtml(project.primaryBtnText || "Открыть проект ↗")}
        </a>
        ${secondaryBtn}
      </div>
    `;

    projectModal.classList.add("open");
    projectModal.setAttribute("aria-hidden", "false");
  }

  function closeProjectModal() {
    projectModal.classList.remove("open");
    projectModal.setAttribute("aria-hidden", "true");
  }

  document.getElementById("close-project-modal").addEventListener("click", closeProjectModal);
  projectModal.addEventListener("click", (e) => {
    if (e.target === projectModal) closeProjectModal();
  });

  // ---------------------------------------------------------
  // 5. Extended Admin Panel (Password: 808)
  // ---------------------------------------------------------
  const adminModal = document.getElementById("admin-modal");
  const adminBody = document.getElementById("admin-body");
  const adminHeaderActions = document.getElementById("admin-header-actions");

  let isAdminUnlocked = sessionStorage.getItem("karacikov_admin_v6") === "1";
  let adminTab = "projects";
  let adminProjectFilter = "all";
  let editingProjectId = null;
  let editingCatId = null;
  let adminToastText = "";

  function openAdminModal() {
    adminModal.classList.add("open");
    adminModal.setAttribute("aria-hidden", "false");
    renderAdminPanel();
  }

  function closeAdminModal() {
    adminModal.classList.remove("open");
    adminModal.setAttribute("aria-hidden", "true");
  }

  document.getElementById("open-admin-btn").addEventListener("click", openAdminModal);
  document.getElementById("footer-admin-btn").addEventListener("click", openAdminModal);
  document.getElementById("close-admin-modal").addEventListener("click", closeAdminModal);
  adminModal.addEventListener("click", (e) => {
    if (e.target === adminModal) closeAdminModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeProjectModal();
      closeAdminModal();
    }
  });

  function showAdminToast(msg) {
    adminToastText = msg;
    renderAdminPanel();
    setTimeout(() => {
      if (adminToastText === msg) {
        adminToastText = "";
        const el = document.getElementById("admin-toast");
        if (el) el.textContent = "";
      }
    }, 3200);
  }

  function generateProjectsJsContent() {
    return `// =========================================================
// ДАННЫЕ ПОРТФОЛИО (Сгенерировано в Админ-панели)
// =========================================================

const DEFAULT_SETTINGS = ${JSON.stringify(state.settings, null, 2)};

const DEFAULT_CATEGORIES = ${JSON.stringify(state.categories, null, 2)};

const DEFAULT_PROFILE = ${JSON.stringify(state.profile, null, 2)};

const DEFAULT_PROJECTS = ${JSON.stringify(state.projects, null, 2)};
`;
  }

  function renderAdminPanel() {
    if (!isAdminUnlocked) {
      adminHeaderActions.innerHTML = "";
      adminBody.innerHTML = `
        <div class="admin-auth-card">
          <h3>Вход в Админ-панель</h3>
          <p>Введите пароль администратора для управления проектами, категориями, текстами и экспорта на GitHub.</p>
          <form id="admin-login-form" style="display:flex; flex-direction:column; gap:10px;">
            <input type="password" id="admin-pass-input" class="adm-input" placeholder="Пароль..." autocomplete="off" />
            <button type="submit" class="btn-solid">Войти</button>
            <div class="adm-err" id="admin-login-error"></div>
          </form>
        </div>
      `;

      const passInput = document.getElementById("admin-pass-input");
      setTimeout(() => passInput && passInput.focus(), 40);

      document.getElementById("admin-login-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const expected = String(state.settings.adminPassword || "808");
        if (passInput.value.trim() === expected) {
          isAdminUnlocked = true;
          sessionStorage.setItem("karacikov_admin_v6", "1");
          renderAdminPanel();
        } else {
          document.getElementById("admin-login-error").textContent = "Неверный пароль";
          passInput.value = "";
          passInput.focus();
        }
      });
      return;
    }

    adminHeaderActions.innerHTML = `
      <button class="btn-outline btn-sm" id="admin-logout-btn">Выйти</button>
    `;
    document.getElementById("admin-logout-btn").addEventListener("click", () => {
      isAdminUnlocked = false;
      editingProjectId = null;
      editingCatId = null;
      sessionStorage.removeItem("karacikov_admin_v6");
      renderAdminPanel();
    });

    let tabHtml = "";

    if (adminTab === "projects") {
      let formHtml = "";
      if (editingProjectId !== null) {
        const isNew = editingProjectId === "NEW";
        const defaultType = adminProjectFilter !== "all" ? adminProjectFilter : (state.categories[0]?.id || "site");
        const item = isNew
          ? {
              id: "proj-" + Date.now(),
              type: defaultType,
              featured: false,
              title: "",
              subtitle: "",
              iconType: defaultType === "bot" ? "bot" : defaultType === "extension" ? "puzzle" : "globe",
              color: defaultType === "bot" ? COLOR_PRESETS[1] : defaultType === "extension" ? COLOR_PRESETS[2] : COLOR_PRESETS[0],
              status: defaultType === "bot" ? "Telegram Bot" : defaultType === "extension" ? "Manifest V3" : "Web App",
              shortDesc: "",
              fullDesc: "",
              previewImage: "",
              features: ["Удобный интерфейс", "Быстрая работа"],
              tags: ["JavaScript"],
              primaryBtnText: defaultType === "bot" ? "Открыть бота ↗" : defaultType === "extension" ? "Открыть расширение ↗" : "Открыть сайт ↗",
              liveUrl: "https://",
              secondaryBtnText: "GitHub ↗",
              repoUrl: state.profile.github
            }
          : state.projects.find(p => p.id === editingProjectId);

        if (item) {
          formHtml = `
            <form class="adm-form" id="admin-project-form">
              <strong>${isNew ? "Новый проект" : "Редактирование: " + escapeHtml(item.title)}</strong>
              <div class="adm-grid">
                <div class="adm-field">
                  <label>Категория</label>
                  <select class="adm-select" name="type">
                    ${state.categories.map(c => `
                      <option value="${escapeHtml(c.id)}" ${item.type === c.id ? "selected" : ""}>${escapeHtml(c.badgeName)} (${escapeHtml(c.sidebarName)})</option>
                    `).join("")}
                  </select>
                </div>
                <div class="adm-field">
                  <label>Название проекта</label>
                  <input class="adm-input" name="title" required value="${escapeHtml(item.title)}" placeholder="Например: Бот-планировщик" />
                </div>
                <div class="adm-field">
                  <label>Подзаголовок / Версия / @username</label>
                  <input class="adm-input" name="subtitle" value="${escapeHtml(item.subtitle || "")}" placeholder="@bot_name или v1.0" />
                </div>
                <div class="adm-field">
                  <label>Плашка / Статус</label>
                  <input class="adm-input" name="status" value="${escapeHtml(item.status || "")}" placeholder="Telegram Bot / Manifest V3" />
                </div>
                <div class="adm-field">
                  <label>Векторная иконка</label>
                  <select class="adm-select" name="iconType">
                    ${Object.entries(ICON_LABELS).map(([k, lbl]) => `
                      <option value="${k}" ${(item.iconType || "globe") === k ? "selected" : ""}>${lbl}</option>
                    `).join("")}
                  </select>
                </div>
                <div class="adm-field">
                  <label>Цвет иконки</label>
                  <div class="color-swatches">
                    ${COLOR_PRESETS.map(c => `
                      <button type="button" class="swatch-btn ${item.color === c ? "active" : ""}" data-pick-color="${c}" style="background:${c};"></button>
                    `).join("")}
                  </div>
                  <input class="adm-input" style="margin-top:4px;" name="color" id="admin-color-input" value="${escapeHtml(item.color)}" />
                </div>
                <div class="adm-field full">
                  <label class="adm-check">
                    <input type="checkbox" name="featured" ${item.featured ? "checked" : ""} />
                    <span>Закрепить проект сверху списка (★ Топ)</span>
                  </label>
                </div>
                <div class="adm-field full">
                  <label>Краткое описание (на карточке)</label>
                  <textarea class="adm-textarea" name="shortDesc" required>${escapeHtml(item.shortDesc)}</textarea>
                </div>
                <div class="adm-field full">
                  <label>Полное описание (в окне «Подробнее»)</label>
                  <textarea class="adm-textarea" name="fullDesc">${escapeHtml(item.fullDesc || "")}</textarea>
                </div>
                <div class="adm-field full">
                  <label>Ссылка на скриншот / обложку (необязательно)</label>
                  <input class="adm-input" name="previewImage" value="${escapeHtml(item.previewImage || "")}" placeholder="https://..." />
                </div>
                <div class="adm-field full">
                  <label>Основные возможности (каждая с новой строки)</label>
                  <textarea class="adm-textarea" name="features">${escapeHtml((item.features || []).join("\n"))}</textarea>
                </div>
                <div class="adm-field full">
                  <label>Технологии / теги (через запятую)</label>
                  <input class="adm-input" name="tags" value="${escapeHtml((item.tags || []).join(", "))}" />
                </div>
                <div class="adm-field">
                  <label>Текст главной кнопки</label>
                  <input class="adm-input" name="primaryBtnText" value="${escapeHtml(item.primaryBtnText || "Открыть ↗")}" />
                </div>
                <div class="adm-field">
                  <label>Главная ссылка (URL)</label>
                  <input class="adm-input" name="liveUrl" value="${escapeHtml(item.liveUrl)}" />
                </div>
                <div class="adm-field">
                  <label>Текст второй кнопки</label>
                  <input class="adm-input" name="secondaryBtnText" value="${escapeHtml(item.secondaryBtnText || "GitHub ↗")}" />
                </div>
                <div class="adm-field">
                  <label>Вторая ссылка (оставьте пустой, чтобы скрыть)</label>
                  <input class="adm-input" name="repoUrl" value="${escapeHtml(item.repoUrl || "")}" />
                </div>
              </div>
              <div style="display:flex; gap:10px; margin-top:4px;">
                <button type="submit" class="btn-solid btn-sm">Сохранить проект</button>
                <button type="button" class="btn-outline btn-sm" id="admin-cancel-project">Отмена</button>
              </div>
            </form>
          `;
        }
      }

      const visibleProjects = adminProjectFilter === "all"
        ? state.projects
        : state.projects.filter(p => p.type === adminProjectFilter);

      tabHtml = `
        <div class="adm-bar">
          <div class="adm-pills">
            <button class="adm-pill ${adminProjectFilter === "all" ? "active" : ""}" data-adm-filter="all">Все (${state.projects.length})</button>
            ${state.categories.map(c => {
              const cnt = state.projects.filter(p => p.type === c.id).length;
              return `<button class="adm-pill ${adminProjectFilter === c.id ? "active" : ""}" data-adm-filter="${escapeHtml(c.id)}">${escapeHtml(c.sidebarName)} (${cnt})</button>`;
            }).join("")}
          </div>
          <button class="btn-solid btn-sm" id="admin-add-project-btn">+ Добавить проект</button>
        </div>
        ${formHtml}
        <div class="adm-rows">
          ${visibleProjects.map(p => {
            const globalIdx = state.projects.indexOf(p);
            const cat = getCategoryInfo(p.type);
            return `
              <div class="adm-item">
                <div class="adm-item-left">
                  <div class="adm-item-icon" style="background:${escapeHtml(p.color)};">
                    ${getIconSvg(p.iconType, p.type)}
                  </div>
                  <div class="adm-item-meta">
                    <h4>${p.featured ? "★ " : ""}${escapeHtml(p.title)} <span class="tech-tag" style="margin-left:6px;">${escapeHtml(cat.badgeName)}</span></h4>
                    <p>${escapeHtml(p.shortDesc)}</p>
                  </div>
                </div>
                <div class="adm-item-actions">
                  <button class="btn-outline btn-sm" data-move-up="${globalIdx}" ${globalIdx === 0 ? "disabled" : ""}>↑</button>
                  <button class="btn-outline btn-sm" data-move-down="${globalIdx}" ${globalIdx === state.projects.length - 1 ? "disabled" : ""}>↓</button>
                  <button class="btn-outline btn-sm" data-dup-proj="${escapeHtml(p.id)}">Копия</button>
                  <button class="btn-outline btn-sm" data-edit-proj="${escapeHtml(p.id)}">Изменить</button>
                  <button class="btn-danger-soft btn-sm" data-del-proj="${escapeHtml(p.id)}">Удалить</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else if (adminTab === "categories") {
      let catFormHtml = "";
      if (editingCatId !== null) {
        const isNewCat = editingCatId === "NEW";
        const catObj = isNewCat
          ? { id: "cat-" + Date.now(), sidebarName: "", badgeName: "", color: "#3B82F6" }
          : state.categories.find(c => c.id === editingCatId);

        if (catObj) {
          catFormHtml = `
            <form class="adm-form" id="admin-cat-form">
              <strong>${isNewCat ? "Новая категория" : "Редактирование категории"}</strong>
              <div class="adm-grid">
                <div class="adm-field">
                  <label>Название вкладки (множ. число)</label>
                  <input class="adm-input" name="sidebarName" required value="${escapeHtml(catObj.sidebarName)}" placeholder="Например: Telegram боты" />
                </div>
                <div class="adm-field">
                  <label>Плашка на карточке (ед. число)</label>
                  <input class="adm-input" name="badgeName" required value="${escapeHtml(catObj.badgeName)}" placeholder="Например: Telegram бот" />
                </div>
                <div class="adm-field full">
                  <label>Акцентный цвет (HEX)</label>
                  <input type="color" name="color" value="${escapeHtml(catObj.color)}" style="width:46px; height:36px; border:none; background:transparent; cursor:pointer;" />
                </div>
              </div>
              <div style="display:flex; gap:10px;">
                <button type="submit" class="btn-solid btn-sm">Сохранить категорию</button>
                <button type="button" class="btn-outline btn-sm" id="admin-cancel-cat">Отмена</button>
              </div>
            </form>
          `;
        }
      }

      tabHtml = `
        <div class="adm-bar">
          <span style="font-size:13px; color:var(--text-dim);">Управляйте разделами портфолио (Сайты, Telegram боты, Расширения и др.).</span>
          <button class="btn-solid btn-sm" id="admin-add-cat-btn">+ Добавить категорию</button>
        </div>
        ${catFormHtml}
        <div class="adm-rows">
          ${state.categories.map(c => {
            const cnt = state.projects.filter(p => p.type === c.id).length;
            return `
              <div class="adm-item">
                <div class="adm-item-left">
                  <span style="width:14px; height:14px; border-radius:50%; background:${escapeHtml(c.color)}; display:inline-block;"></span>
                  <div class="adm-item-meta">
                    <h4>${escapeHtml(c.sidebarName)} <span class="tech-tag" style="margin-left:6px;">${escapeHtml(c.badgeName)}</span></h4>
                    <p>Проектов в разделе: ${cnt}</p>
                  </div>
                </div>
                <div class="adm-item-actions">
                  <button class="btn-outline btn-sm" data-edit-cat="${escapeHtml(c.id)}">Изменить</button>
                  <button class="btn-danger-soft btn-sm" data-del-cat="${escapeHtml(c.id)}">Удалить</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else if (adminTab === "profile") {
      tabHtml = `
        <form class="adm-form" id="admin-profile-form">
          <div class="adm-grid">
            <div class="adm-field">
              <label>Заголовок вкладки браузера</label>
              <input class="adm-input" name="siteTitle" value="${escapeHtml(state.profile.siteTitle || "")}" />
            </div>
            <div class="adm-field">
              <label>Символ логотипа (1-2 символа)</label>
              <input class="adm-input" name="badgeText" maxlength="3" value="${escapeHtml(state.profile.badgeText || "K")}" />
            </div>
            <div class="adm-field">
              <label>Никнейм</label>
              <input class="adm-input" name="nickname" value="${escapeHtml(state.profile.nickname || "")}" />
            </div>
            <div class="adm-field">
              <label>Плашка статуса в шапке</label>
              <input class="adm-input" name="statusPill" value="${escapeHtml(state.profile.statusPill || "")}" />
            </div>
            <div class="adm-field full">
              <label>Главный заголовок (Hero)</label>
              <input class="adm-input" name="heroHeadline" value="${escapeHtml(state.profile.heroHeadline || "")}" />
            </div>
            <div class="adm-field full">
              <label>Подзаголовок на первом экране</label>
              <textarea class="adm-textarea" name="heroDescription">${escapeHtml(state.profile.heroDescription || "")}</textarea>
            </div>
            <div class="adm-field">
              <label>Ссылка на GitHub</label>
              <input class="adm-input" name="github" value="${escapeHtml(state.profile.github || "")}" />
            </div>
            <div class="adm-field">
              <label>Ссылка на Telegram</label>
              <input class="adm-input" name="telegram" value="${escapeHtml(state.profile.telegram || "")}" />
            </div>
            <div class="adm-field">
              <label>Доп. контакт — название (необязательно)</label>
              <input class="adm-input" name="extraContactLabel" value="${escapeHtml(state.profile.extraContactLabel || "")}" />
            </div>
            <div class="adm-field">
              <label>Доп. контакт — ссылка</label>
              <input class="adm-input" name="extraContactUrl" value="${escapeHtml(state.profile.extraContactUrl || "")}" />
            </div>
            <div class="adm-field full">
              <label>Заголовок блока «О себе»</label>
              <input class="adm-input" name="aboutTitle" value="${escapeHtml(state.profile.aboutTitle || "")}" />
            </div>
            <div class="adm-field full">
              <label>Текст «О себе» (каждый абзац с новой строки)</label>
              <textarea class="adm-textarea" style="min-height:90px;" name="aboutParagraphs">${escapeHtml((state.profile.aboutParagraphs || []).join("\n"))}</textarea>
            </div>
            <div class="adm-field full">
              <label>Навыки и стек (каждый пункт с новой строки)</label>
              <textarea class="adm-textarea" style="min-height:90px;" name="skills">${escapeHtml((state.profile.skills || []).join("\n"))}</textarea>
            </div>
          </div>
          <div style="margin-top:4px;">
            <button type="submit" class="btn-solid btn-sm">Сохранить профиль</button>
          </div>
        </form>
      `;
    } else if (adminTab === "system") {
      tabHtml = `
        <form class="adm-form" id="admin-system-form">
          <div class="adm-grid">
            <div class="adm-field">
              <label>Тема по умолчанию</label>
              <select class="adm-select" name="defaultTheme">
                <option value="dark" ${state.settings.defaultTheme === "dark" ? "selected" : ""}>Тёмная тема</option>
                <option value="light" ${state.settings.defaultTheme === "light" ? "selected" : ""}>Светлая тема</option>
              </select>
            </div>
            <div class="adm-field">
              <label>Пароль от Админ-панели</label>
              <input class="adm-input" name="adminPassword" required value="${escapeHtml(state.settings.adminPassword || "808")}" />
            </div>
            <div class="adm-field full">
              <label>Текст в подвале сайта (Footer)</label>
              <input class="adm-input" name="footerNote" value="${escapeHtml(state.settings.footerNote || "")}" />
            </div>
          </div>
          <div style="margin-top:4px;">
            <button type="submit" class="btn-solid btn-sm">Применить настройки</button>
          </div>
        </form>
      `;
    } else if (adminTab === "export") {
      const codeStr = generateProjectsJsContent();
      tabHtml = `
        <div class="adm-form">
          <strong>Сохранение изменений для GitHub Pages</strong>
          <p style="font-size:13px; color:var(--text-dim);">
            Все правки сразу применяются в вашем браузере. Чтобы обновить сайт для всех посетителей на GitHub, скачайте обновлённый файл <strong>projects.js</strong> и замените им старый файл в репозитории.
          </p>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            <button class="btn-solid btn-sm" id="admin-download-js">Скачать projects.js</button>
            <button class="btn-outline btn-sm" id="admin-copy-js">Скопировать код</button>
            <button class="btn-danger-soft btn-sm" id="admin-reset-data">Сбросить к исходным</button>
          </div>
          <textarea class="adm-textarea adm-code" readonly id="admin-export-code">${escapeHtml(codeStr)}</textarea>
        </div>
      `;
    }

    adminBody.innerHTML = `
      <div class="adm-nav">
        <div class="adm-tabs">
          <button class="adm-tab ${adminTab === "projects" ? "active" : ""}" data-admin-tab="projects">Проекты (${state.projects.length})</button>
          <button class="adm-tab ${adminTab === "categories" ? "active" : ""}" data-admin-tab="categories">Категории (${state.categories.length})</button>
          <button class="adm-tab ${adminTab === "profile" ? "active" : ""}" data-admin-tab="profile">Профиль и тексты</button>
          <button class="adm-tab ${adminTab === "system" ? "active" : ""}" data-admin-tab="system">Настройки</button>
          <button class="adm-tab ${adminTab === "export" ? "active" : ""}" data-admin-tab="export">Сохранить для GitHub</button>
        </div>
        <span class="adm-toast" id="admin-toast">${escapeHtml(adminToastText)}</span>
      </div>
      ${tabHtml}
    `;

    adminBody.querySelectorAll("[data-admin-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        adminTab = btn.dataset.adminTab;
        editingProjectId = null;
        editingCatId = null;
        renderAdminPanel();
      });
    });

    adminBody.querySelectorAll("[data-adm-filter]").forEach(btn => {
      btn.addEventListener("click", () => {
        adminProjectFilter = btn.dataset.admFilter;
        editingProjectId = null;
        renderAdminPanel();
      });
    });

    const addBtn = document.getElementById("admin-add-project-btn");
    if (addBtn) {
      addBtn.addEventListener("click", () => {
        editingProjectId = "NEW";
        renderAdminPanel();
      });
    }

    adminBody.querySelectorAll("[data-pick-color]").forEach(btn => {
      btn.addEventListener("click", () => {
        const inp = document.getElementById("admin-color-input");
        if (inp) inp.value = btn.dataset.pickColor;
        adminBody.querySelectorAll("[data-pick-color]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });

    const cancelProjBtn = document.getElementById("admin-cancel-project");
    if (cancelProjBtn) {
      cancelProjBtn.addEventListener("click", () => {
        editingProjectId = null;
        renderAdminPanel();
      });
    }

    const projForm = document.getElementById("admin-project-form");
    if (projForm) {
      projForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(projForm);
        const featuresList = String(fd.get("features") || "").split("\n").map(s => s.trim()).filter(Boolean);
        const tagsList = String(fd.get("tags") || "").split(",").map(s => s.trim()).filter(Boolean);

        const updatedObj = {
          id: editingProjectId === "NEW" ? "proj-" + Date.now() : editingProjectId,
          type: String(fd.get("type") || "site").trim(),
          featured: fd.get("featured") === "on",
          title: String(fd.get("title") || "").trim(),
          subtitle: String(fd.get("subtitle") || "").trim(),
          iconType: String(fd.get("iconType") || "globe").trim(),
          color: String(fd.get("color") || COLOR_PRESETS[0]).trim(),
          status: String(fd.get("status") || "").trim(),
          shortDesc: String(fd.get("shortDesc") || "").trim(),
          fullDesc: String(fd.get("fullDesc") || fd.get("shortDesc") || "").trim(),
          previewImage: String(fd.get("previewImage") || "").trim(),
          features: featuresList.length ? featuresList : ["Удобный интерфейс"],
          tags: tagsList.length ? tagsList : ["Project"],
          primaryBtnText: String(fd.get("primaryBtnText") || "Открыть ↗").trim(),
          liveUrl: String(fd.get("liveUrl") || "#").trim(),
          secondaryBtnText: String(fd.get("secondaryBtnText") || "GitHub ↗").trim(),
          repoUrl: String(fd.get("repoUrl") || "").trim()
        };

        if (editingProjectId === "NEW") {
          state.projects.unshift(updatedObj);
        } else {
          const idx = state.projects.findIndex(p => p.id === editingProjectId);
          if (idx !== -1) state.projects[idx] = updatedObj;
        }

        editingProjectId = null;
        savePortfolioData();
        showAdminToast("Проект сохранён ✓");
      });
    }

    adminBody.querySelectorAll("[data-edit-proj]").forEach(btn => {
      btn.addEventListener("click", () => {
        editingProjectId = btn.dataset.editProj;
        renderAdminPanel();
      });
    });

    adminBody.querySelectorAll("[data-dup-proj]").forEach(btn => {
      btn.addEventListener("click", () => {
        const orig = state.projects.find(p => p.id === btn.dataset.dupProj);
        if (!orig) return;
        const copy = clone(orig);
        copy.id = "proj-" + Date.now();
        copy.title = orig.title + " (копия)";
        state.projects.unshift(copy);
        savePortfolioData();
        showAdminToast("Создана копия ✓");
      });
    });

    adminBody.querySelectorAll("[data-del-proj]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.delProj;
        const proj = state.projects.find(p => p.id === id);
        if (!proj) return;
        if (confirm(`Удалить проект «${proj.title}»?`)) {
          state.projects = state.projects.filter(p => p.id !== id);
          if (editingProjectId === id) editingProjectId = null;
          savePortfolioData();
          showAdminToast("Проект удалён");
        }
      });
    });

    adminBody.querySelectorAll("[data-move-up]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.moveUp);
        if (idx > 0) {
          [state.projects[idx - 1], state.projects[idx]] = [state.projects[idx], state.projects[idx - 1]];
          savePortfolioData();
          renderAdminPanel();
        }
      });
    });

    adminBody.querySelectorAll("[data-move-down]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.moveDown);
        if (idx < state.projects.length - 1) {
          [state.projects[idx], state.projects[idx + 1]] = [state.projects[idx + 1], state.projects[idx]];
          savePortfolioData();
          renderAdminPanel();
        }
      });
    });

    const addCatBtn = document.getElementById("admin-add-cat-btn");
    if (addCatBtn) {
      addCatBtn.addEventListener("click", () => {
        editingCatId = "NEW";
        renderAdminPanel();
      });
    }

    const cancelCatBtn = document.getElementById("admin-cancel-cat");
    if (cancelCatBtn) {
      cancelCatBtn.addEventListener("click", () => {
        editingCatId = null;
        renderAdminPanel();
      });
    }

    const catForm = document.getElementById("admin-cat-form");
    if (catForm) {
      catForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(catForm);
        const catData = {
          id: editingCatId === "NEW" ? "cat-" + Date.now() : editingCatId,
          sidebarName: String(fd.get("sidebarName") || "").trim(),
          badgeName: String(fd.get("badgeName") || "").trim(),
          color: String(fd.get("color") || "#3B82F6").trim()
        };

        if (editingCatId === "NEW") {
          state.categories.push(catData);
        } else {
          const idx = state.categories.findIndex(c => c.id === editingCatId);
          if (idx !== -1) state.categories[idx] = catData;
        }

        editingCatId = null;
        savePortfolioData();
        showAdminToast("Категория сохранена ✓");
      });
    }

    adminBody.querySelectorAll("[data-edit-cat]").forEach(btn => {
      btn.addEventListener("click", () => {
        editingCatId = btn.dataset.editCat;
        renderAdminPanel();
      });
    });

    adminBody.querySelectorAll("[data-del-cat]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (state.categories.length <= 1) {
          alert("Нельзя удалить последнюю категорию.");
          return;
        }
        const id = btn.dataset.delCat;
        const cat = state.categories.find(c => c.id === id);
        if (!cat) return;
        if (confirm(`Удалить категорию «${cat.sidebarName}»?`)) {
          state.categories = state.categories.filter(c => c.id !== id);
          if (currentCategory === id) currentCategory = "all";
          savePortfolioData();
          showAdminToast("Категория удалена");
        }
      });
    });

    const profileForm = document.getElementById("admin-profile-form");
    if (profileForm) {
      profileForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(profileForm);
        state.profile = {
          siteTitle: String(fd.get("siteTitle") || "").trim(),
          badgeText: String(fd.get("badgeText") || "K").trim() || "K",
          nickname: String(fd.get("nickname") || "karacikov").trim(),
          statusPill: String(fd.get("statusPill") || "").trim(),
          heroHeadline: String(fd.get("heroHeadline") || "").trim(),
          heroDescription: String(fd.get("heroDescription") || "").trim(),
          github: String(fd.get("github") || "").trim(),
          telegram: String(fd.get("telegram") || "").trim(),
          extraContactLabel: String(fd.get("extraContactLabel") || "").trim(),
          extraContactUrl: String(fd.get("extraContactUrl") || "").trim(),
          aboutTitle: String(fd.get("aboutTitle") || "").trim(),
          aboutParagraphs: String(fd.get("aboutParagraphs") || "").split("\n").map(s => s.trim()).filter(Boolean),
          skills: String(fd.get("skills") || "").split("\n").map(s => s.trim()).filter(Boolean)
        };
        savePortfolioData();
        showAdminToast("Профиль обновлён ✓");
      });
    }

    const sysForm = document.getElementById("admin-system-form");
    if (sysForm) {
      sysForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(sysForm);
        state.settings = {
          defaultTheme: fd.get("defaultTheme") === "light" ? "light" : "dark",
          adminPassword: String(fd.get("adminPassword") || "808").trim() || "808",
          footerNote: String(fd.get("footerNote") || "").trim()
        };
        setTheme(state.settings.defaultTheme);
        savePortfolioData();
        showAdminToast("Настройки сохранены ✓");
      });
    }

    const dlBtn = document.getElementById("admin-download-js");
    if (dlBtn) {
      dlBtn.addEventListener("click", () => {
        const blob = new Blob([generateProjectsJsContent()], { type: "application/javascript;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "projects.js";
        a.click();
        URL.revokeObjectURL(url);
        showAdminToast("Файл projects.js скачан ✓");
      });
    }

    const copyBtn = document.getElementById("admin-copy-js");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(generateProjectsJsContent());
          showAdminToast("Код скопирован в буфер обмена ✓");
        } catch {
          const box = document.getElementById("admin-export-code");
          if (box) {
            box.select();
            document.execCommand("copy");
            showAdminToast("Код скопирован ✓");
          }
        }
      });
    }

    const resetBtn = document.getElementById("admin-reset-data");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        if (confirm("Сбросить локальные изменения и вернуть данные из файла projects.js?")) {
          localStorage.removeItem(STORAGE_KEY);
          state = loadPortfolioData();
          renderAll();
          showAdminToast("Сброшено к исходным данным");
        }
      });
    }
  }

  function renderAll() {
    renderHeroAndProfile();
    renderCategoryTabs();
    renderProjectsGrid();
  }

  renderAll();
});
