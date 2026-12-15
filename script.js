// =========================================================
// Minimalist Studio Portfolio Logic & Extended Admin Panel
// =========================================================

document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "karacikov_portfolio_v7";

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

  function getCategoryInfo(typeId) {
    const found = state.categories.find(c => c.id === typeId);
    if (found) return found;
    return {
      id: typeId || "site",
      sidebarName: "Проекты",
      badgeName: "Проект",
      color: "#2563EB"
    };
  }

  function getSortedProjects(list) {
    return [...list].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  }

  // Генератор визуального UI-мокапа для карточки проекта
  function renderCardVisual(project, indexNum) {
    const cat = getCategoryInfo(project.type);
    const numStr = String(indexNum).padStart(2, "0");
    const badgeHtml = `
      <span class="card-index-badge">${numStr}${project.featured ? " ★" : ""}</span>
      <span class="card-cat-badge">
        <span class="cat-dot" style="background:${escapeHtml(cat.color)};"></span>
        ${escapeHtml(cat.badgeName)}
      </span>
    `;

    if (project.previewImage) {
      return `
        <div class="card-visual">
          ${badgeHtml}
          <img class="card-visual-img" src="${escapeHtml(project.previewImage)}" alt="${escapeHtml(project.title)}" />
        </div>
      `;
    }

    const mType = project.mockupType || (project.type === "bot" ? "telegram" : project.type === "extension" ? "extension" : "browser");

    if (mType === "telegram") {
      return `
        <div class="card-visual">
          ${badgeHtml}
          <div class="mockup-telegram">
            <div class="tg-head">
              <span class="tg-ava">TG</span>
              <span>${escapeHtml(project.title)}</span>
            </div>
            <div class="tg-bubble">/start — ${escapeHtml((project.features && project.features[0]) || "Готов к работе")}</div>
            <div class="tg-kbd">
              <span>Запустить</span>
              <span>Меню</span>
            </div>
          </div>
        </div>
      `;
    }

    if (mType === "extension") {
      const f1 = (project.features && project.features[0]) || "Быстрые шаблоны";
      const f2 = (project.features && project.features[1]) || "Авто-форматирование";
      return `
        <div class="card-visual">
          ${badgeHtml}
          <div class="mockup-extension">
            <div class="ext-top">
              <span>${escapeHtml(project.title)}</span>
              <span class="ext-pill">Active</span>
            </div>
            <div class="ext-toggles">
              <div class="ext-row"><span>${escapeHtml(f1.slice(0, 32))}</span><span class="ext-switch"></span></div>
              <div class="ext-row"><span>${escapeHtml(f2.slice(0, 32))}</span><span class="ext-switch"></span></div>
            </div>
          </div>
        </div>
      `;
    }

    const cleanUrl = String(project.liveUrl || "https://karacikov.github.io").replace(/^https?:\/\//, "");
    return `
      <div class="card-visual">
        ${badgeHtml}
        <div class="mockup-browser">
          <div class="mb-bar">
            <i></i><i></i><i></i>
            <div class="mb-url">${escapeHtml(cleanUrl)}</div>
          </div>
          <div class="mb-layout">
            <div class="mb-block">
              <div class="mb-line" style="width:72%;"></div>
              <div class="mb-line" style="width:92%; opacity:0.6;"></div>
              <div class="mb-line" style="width:55%; opacity:0.6;"></div>
            </div>
            <div class="mb-block">
              <div class="mb-line" style="width:60%;"></div>
              <div class="mb-line" style="width:84%; opacity:0.6;"></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ---------------------------------------------------------
  // 1. Theme Switcher
  // ---------------------------------------------------------
  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("karacikov_theme_v7", theme);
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

  setTheme(localStorage.getItem("karacikov_theme_v7") || state.settings.defaultTheme || "light");

  document.getElementById("theme-toggle").addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    setTheme(cur === "dark" ? "light" : "dark");
  });

  // ---------------------------------------------------------
  // 2. Hero, KPI Strip, Expertise & Contacts
  // ---------------------------------------------------------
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

    const kpiStrip = document.getElementById("hero-stats");
    const cells = [
      { label: "Всего проектов", count: state.projects.length },
      ...state.categories.map(c => ({
        label: c.sidebarName,
        count: state.projects.filter(p => p.type === c.id).length
      }))
    ];

    kpiStrip.innerHTML = cells.map(item => `
      <div class="kpi-cell">
        <span class="kpi-label">${escapeHtml(item.label)}</span>
        <span class="kpi-value">${String(item.count).padStart(2, "0")}</span>
      </div>
    `).join("");

    document.getElementById("about-card").innerHTML = `
      <span class="section-tag">О разработчике</span>
      <h2>${escapeHtml(state.profile.aboutTitle || "О разработчике")}</h2>
      ${(state.profile.aboutParagraphs || []).map(p => `<p>${escapeHtml(p)}</p>`).join("")}
    `;

    document.getElementById("skills-card").innerHTML = `
      <ul class="expertise-list">
        ${(state.profile.skills || []).map((s, idx) => `
          <li>
            <span class="expertise-num">${String(idx + 1).padStart(2, "0")}</span>
            <span>${escapeHtml(s)}</span>
          </li>
        `).join("")}
      </ul>
    `;

    const extraHtml = state.profile.extraContactLabel && state.profile.extraContactUrl
      ? `<a class="contact-tile" href="${escapeHtml(state.profile.extraContactUrl)}" target="_blank" rel="noopener noreferrer">
           <strong>${escapeHtml(state.profile.extraContactLabel)} ↗</strong>
           <span>${escapeHtml(state.profile.extraContactUrl.replace(/^https?:\/\//, ""))}</span>
         </a>`
      : "";

    document.getElementById("contacts-links").innerHTML = `
      <a class="contact-tile" href="${escapeHtml(state.profile.telegram)}" target="_blank" rel="noopener noreferrer">
        <strong>Telegram ↗</strong>
        <span>${escapeHtml(state.profile.telegram.replace(/^https?:\/\//, ""))}</span>
      </a>
      <a class="contact-tile" href="${escapeHtml(state.profile.github)}" target="_blank" rel="noopener noreferrer">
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
      <button class="filter-chip ${currentCategory === t.id ? "active" : ""}" data-cat="${escapeHtml(t.id)}">
        <span>${escapeHtml(t.label)}</span>
        <span class="chip-num">${t.count}</span>
      </button>
    `).join("");

    categoryTabsEl.querySelectorAll(".filter-chip").forEach(btn => {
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
        <div class="showcase-card" style="padding:32px; grid-column: 1 / -1; text-align:center; color:var(--text-secondary);">
          Ничего не найдено по вашему запросу.
        </div>
      `;
      return;
    }

    projectsGridEl.innerHTML = list.map((project, idx) => `
      <article class="showcase-card">
        ${renderCardVisual(project, idx + 1)}

        <div class="card-content">
          <div class="card-title-line">
            <h3>${escapeHtml(project.title)}</h3>
            ${project.subtitle ? `<span class="card-meta">${escapeHtml(project.subtitle)}</span>` : ""}
          </div>

          <p class="card-text">${escapeHtml(project.shortDesc)}</p>

          <div class="card-tags">
            ${(project.tags || []).map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}
          </div>

          <div class="card-btns">
            <button class="btn btn-light btn-sm" data-open-details="${escapeHtml(project.id)}">Подробнее</button>
            <a class="btn btn-dark btn-sm" href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener noreferrer">
              ${escapeHtml(project.primaryBtnText || "Открыть ↗")}
            </a>
          </div>
        </div>
      </article>
    `).join("");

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
      ? `<img class="ds-img" src="${escapeHtml(project.previewImage)}" alt="${escapeHtml(project.title)}" />`
      : "";

    const secondaryBtn = project.repoUrl
      ? `<a class="btn btn-light" href="${escapeHtml(project.repoUrl)}" target="_blank" rel="noopener noreferrer">
           ${escapeHtml(project.secondaryBtnText || "GitHub ↗")}
         </a>`
      : "";

    projectModalContent.innerHTML = `
      <div class="ds-head">
        <span class="tag">${escapeHtml(cat.badgeName)}${project.status ? " • " + escapeHtml(project.status) : ""}</span>
        <h2>${escapeHtml(project.title)}</h2>
        <p>${escapeHtml(project.fullDesc || project.shortDesc)}</p>
      </div>

      ${previewImg}

      <div class="ds-label">Основные возможности</div>
      <ul class="ds-features">
        ${(project.features || []).map(f => `<li>${escapeHtml(f)}</li>`).join("")}
      </ul>

      <div class="ds-label">Технологии</div>
      <div class="card-tags">
        ${(project.tags || []).map(t => `<span class="tag">${escapeHtml(t)}</span>`).join("")}
      </div>

      <div class="ds-actions">
        <a class="btn btn-dark" href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener noreferrer">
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

  let isAdminUnlocked = sessionStorage.getItem("karacikov_admin_v7") === "1";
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
        <div class="adm-login">
          <h3>Вход в Админ-панель</h3>
          <p>Введите пароль администратора для редактирования проектов, категорий, текстов и экспорта на GitHub.</p>
          <form id="admin-login-form" style="display:flex; flex-direction:column; gap:10px;">
            <input type="password" id="admin-pass-input" class="f-input" placeholder="Пароль..." autocomplete="off" />
            <button type="submit" class="btn btn-dark">Войти</button>
            <div class="f-err" id="admin-login-error"></div>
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
          sessionStorage.setItem("karacikov_admin_v7", "1");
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
      <button class="btn btn-light btn-sm" id="admin-logout-btn">Выйти</button>
    `;
    document.getElementById("admin-logout-btn").addEventListener("click", () => {
      isAdminUnlocked = false;
      editingProjectId = null;
      editingCatId = null;
      sessionStorage.removeItem("karacikov_admin_v7");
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
              mockupType: defaultType === "bot" ? "telegram" : defaultType === "extension" ? "extension" : "browser",
              featured: false,
              title: "",
              subtitle: "",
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
            <form class="adm-box" id="admin-project-form">
              <strong>${isNew ? "Новый проект" : "Редактирование: " + escapeHtml(item.title)}</strong>
              <div class="adm-grid">
                <div class="adm-field">
                  <label>Категория</label>
                  <select class="f-select" name="type">
                    ${state.categories.map(c => `
                      <option value="${escapeHtml(c.id)}" ${item.type === c.id ? "selected" : ""}>${escapeHtml(c.badgeName)} (${escapeHtml(c.sidebarName)})</option>
                    `).join("")}
                  </select>
                </div>
                <div class="adm-field">
                  <label>Тип превью-мокапа карточки</label>
                  <select class="f-select" name="mockupType">
                    <option value="browser" ${(item.mockupType || "browser") === "browser" ? "selected" : ""}>Окно браузера (для сайтов)</option>
                    <option value="telegram" ${item.mockupType === "telegram" ? "selected" : ""}>Чат Telegram (для ботов)</option>
                    <option value="extension" ${item.mockupType === "extension" ? "selected" : ""}>Окно расширения (для плагинов)</option>
                  </select>
                </div>
                <div class="adm-field">
                  <label>Название проекта</label>
                  <input class="f-input" name="title" required value="${escapeHtml(item.title)}" placeholder="Например: Бот-планировщик" />
                </div>
                <div class="adm-field">
                  <label>Подзаголовок / Версия / @username</label>
                  <input class="f-input" name="subtitle" value="${escapeHtml(item.subtitle || "")}" placeholder="@bot_name или GitHub Pages" />
                </div>
                <div class="adm-field">
                  <label>Статус в окне «Подробнее»</label>
                  <input class="f-input" name="status" value="${escapeHtml(item.status || "")}" placeholder="Telegram Bot / Manifest V3" />
                </div>
                <div class="adm-field" style="justify-content:center;">
                  <label class="adm-check">
                    <input type="checkbox" name="featured" ${item.featured ? "checked" : ""} />
                    <span>Закрепить проект первым (★)</span>
                  </label>
                </div>
                <div class="adm-field full">
                  <label>Краткое описание (на карточке)</label>
                  <textarea class="f-textarea" name="shortDesc" required>${escapeHtml(item.shortDesc)}</textarea>
                </div>
                <div class="adm-field full">
                  <label>Полное описание (в окне «Подробнее»)</label>
                  <textarea class="f-textarea" name="fullDesc">${escapeHtml(item.fullDesc || "")}</textarea>
                </div>
                <div class="adm-field full">
                  <label>Свой скриншот вместо мокапа (ссылка на картинку, необязательно)</label>
                  <input class="f-input" name="previewImage" value="${escapeHtml(item.previewImage || "")}" placeholder="https://..." />
                </div>
                <div class="adm-field full">
                  <label>Основные возможности (каждая с новой строки)</label>
                  <textarea class="f-textarea" name="features">${escapeHtml((item.features || []).join("\\n"))}</textarea>
                </div>
                <div class="adm-field full">
                  <label>Технологии / теги (через запятую)</label>
                  <input class="f-input" name="tags" value="${escapeHtml((item.tags || []).join(", "))}" />
                </div>
                <div class="adm-field">
                  <label>Текст главной кнопки</label>
                  <input class="f-input" name="primaryBtnText" value="${escapeHtml(item.primaryBtnText || "Открыть ↗")}" />
                </div>
                <div class="adm-field">
                  <label>Главная ссылка (URL)</label>
                  <input class="f-input" name="liveUrl" value="${escapeHtml(item.liveUrl)}" />
                </div>
                <div class="adm-field">
                  <label>Текст второй кнопки</label>
                  <input class="f-input" name="secondaryBtnText" value="${escapeHtml(item.secondaryBtnText || "GitHub ↗")}" />
                </div>
                <div class="adm-field">
                  <label>Вторая ссылка (оставьте пустой, чтобы скрыть)</label>
                  <input class="f-input" name="repoUrl" value="${escapeHtml(item.repoUrl || "")}" />
                </div>
              </div>
              <div style="display:flex; gap:10px; margin-top:4px;">
                <button type="submit" class="btn btn-dark btn-sm">Сохранить проект</button>
                <button type="button" class="btn btn-light btn-sm" id="admin-cancel-project">Отмена</button>
              </div>
            </form>
          `;
        }
      }

      const visibleProjects = adminProjectFilter === "all"
        ? state.projects
        : state.projects.filter(p => p.type === adminProjectFilter);

      tabHtml = `
        <div class="adm-controls">
          <div class="adm-filters">
            <button class="adm-filter ${adminProjectFilter === "all" ? "active" : ""}" data-adm-filter="all">Все (${state.projects.length})</button>
            ${state.categories.map(c => {
              const cnt = state.projects.filter(p => p.type === c.id).length;
              return `<button class="adm-filter ${adminProjectFilter === c.id ? "active" : ""}" data-adm-filter="${escapeHtml(c.id)}">${escapeHtml(c.sidebarName)} (${cnt})</button>`;
            }).join("")}
          </div>
          <button class="btn btn-dark btn-sm" id="admin-add-project-btn">+ Добавить проект</button>
        </div>
        ${formHtml}
        <div class="adm-list">
          ${visibleProjects.map(p => {
            const globalIdx = state.projects.indexOf(p);
            const cat = getCategoryInfo(p.type);
            return `
              <div class="adm-row">
                <div class="adm-row-info">
                  <h4>${p.featured ? "★ " : ""}${escapeHtml(p.title)} <span class="tag" style="margin-left:6px;">${escapeHtml(cat.badgeName)}</span></h4>
                  <p>${escapeHtml(p.shortDesc)}</p>
                </div>
                <div class="adm-row-btns">
                  <button class="btn btn-light btn-sm" data-move-up="${globalIdx}" ${globalIdx === 0 ? "disabled" : ""}>↑</button>
                  <button class="btn btn-light btn-sm" data-move-down="${globalIdx}" ${globalIdx === state.projects.length - 1 ? "disabled" : ""}>↓</button>
                  <button class="btn btn-light btn-sm" data-dup-proj="${escapeHtml(p.id)}">Копия</button>
                  <button class="btn btn-light btn-sm" data-edit-proj="${escapeHtml(p.id)}">Изменить</button>
                  <button class="btn btn-danger btn-sm" data-del-proj="${escapeHtml(p.id)}">Удалить</button>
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
          ? { id: "cat-" + Date.now(), sidebarName: "", badgeName: "", color: "#2563EB" }
          : state.categories.find(c => c.id === editingCatId);

        if (catObj) {
          catFormHtml = `
            <form class="adm-box" id="admin-cat-form">
              <strong>${isNewCat ? "Новая категория" : "Редактирование категории"}</strong>
              <div class="adm-grid">
                <div class="adm-field">
                  <label>Название вкладки (множ. число)</label>
                  <input class="f-input" name="sidebarName" required value="${escapeHtml(catObj.sidebarName)}" placeholder="Например: Telegram боты" />
                </div>
                <div class="adm-field">
                  <label>Плашка на карточке (ед. число)</label>
                  <input class="f-input" name="badgeName" required value="${escapeHtml(catObj.badgeName)}" placeholder="Например: Telegram бот" />
                </div>
                <div class="adm-field full">
                  <label>Цвет точки категории (HEX)</label>
                  <input type="color" name="color" value="${escapeHtml(catObj.color)}" style="width:46px; height:36px; border:none; background:transparent; cursor:pointer;" />
                </div>
              </div>
              <div style="display:flex; gap:10px;">
                <button type="submit" class="btn btn-dark btn-sm">Сохранить категорию</button>
                <button type="button" class="btn btn-light btn-sm" id="admin-cancel-cat">Отмена</button>
              </div>
            </form>
          `;
        }
      }

      tabHtml = `
        <div class="adm-controls">
          <span style="font-size:13px; color:var(--text-secondary);">Управляйте разделами портфолио (Сайты, Telegram боты, Расширения и др.).</span>
          <button class="btn btn-dark btn-sm" id="admin-add-cat-btn">+ Добавить категорию</button>
        </div>
        ${catFormHtml}
        <div class="adm-list">
          ${state.categories.map(c => {
            const cnt = state.projects.filter(p => p.type === c.id).length;
            return `
              <div class="adm-row">
                <div class="adm-row-info">
                  <h4><span class="cat-dot" style="background:${escapeHtml(c.color)}; display:inline-block; margin-right:6px;"></span>${escapeHtml(c.sidebarName)} <span class="tag" style="margin-left:6px;">${escapeHtml(c.badgeName)}</span></h4>
                  <p>Проектов в разделе: ${cnt}</p>
                </div>
                <div class="adm-row-btns">
                  <button class="btn btn-light btn-sm" data-edit-cat="${escapeHtml(c.id)}">Изменить</button>
                  <button class="btn btn-danger btn-sm" data-del-cat="${escapeHtml(c.id)}">Удалить</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else if (adminTab === "profile") {
      tabHtml = `
        <form class="adm-box" id="admin-profile-form">
          <div class="adm-grid">
            <div class="adm-field">
              <label>Заголовок вкладки браузера</label>
              <input class="f-input" name="siteTitle" value="${escapeHtml(state.profile.siteTitle || "")}" />
            </div>
            <div class="adm-field">
              <label>Символ логотипа (1-2 символа)</label>
              <input class="f-input" name="badgeText" maxlength="3" value="${escapeHtml(state.profile.badgeText || "K")}" />
            </div>
            <div class="adm-field">
              <label>Никнейм</label>
              <input class="f-input" name="nickname" value="${escapeHtml(state.profile.nickname || "")}" />
            </div>
            <div class="adm-field">
              <label>Плашка статуса в шапке</label>
              <input class="f-input" name="statusPill" value="${escapeHtml(state.profile.statusPill || "")}" />
            </div>
            <div class="adm-field full">
              <label>Главный заголовок (Hero)</label>
              <input class="f-input" name="heroHeadline" value="${escapeHtml(state.profile.heroHeadline || "")}" />
            </div>
            <div class="adm-field full">
              <label>Подзаголовок на первом экране</label>
              <textarea class="f-textarea" name="heroDescription">${escapeHtml(state.profile.heroDescription || "")}</textarea>
            </div>
            <div class="adm-field">
              <label>Ссылка на GitHub</label>
              <input class="f-input" name="github" value="${escapeHtml(state.profile.github || "")}" />
            </div>
            <div class="adm-field">
              <label>Ссылка на Telegram</label>
              <input class="f-input" name="telegram" value="${escapeHtml(state.profile.telegram || "")}" />
            </div>
            <div class="adm-field">
              <label>Доп. контакт — название (необязательно)</label>
              <input class="f-input" name="extraContactLabel" value="${escapeHtml(state.profile.extraContactLabel || "")}" />
            </div>
            <div class="adm-field">
              <label>Доп. контакт — ссылка</label>
              <input class="f-input" name="extraContactUrl" value="${escapeHtml(state.profile.extraContactUrl || "")}" />
            </div>
            <div class="adm-field full">
              <label>Заголовок блока «О разработчике»</label>
              <input class="f-input" name="aboutTitle" value="${escapeHtml(state.profile.aboutTitle || "")}" />
            </div>
            <div class="adm-field full">
              <label>Текст «О разработчике» (каждый абзац с новой строки)</label>
              <textarea class="f-textarea" style="min-height:90px;" name="aboutParagraphs">${escapeHtml((state.profile.aboutParagraphs || []).join("\\n"))}</textarea>
            </div>
            <div class="adm-field full">
              <label>Компетенции и стек (каждый пункт с новой строки)</label>
              <textarea class="f-textarea" style="min-height:90px;" name="skills">${escapeHtml((state.profile.skills || []).join("\\n"))}</textarea>
            </div>
          </div>
          <div style="margin-top:4px;">
            <button type="submit" class="btn btn-dark btn-sm">Сохранить профиль</button>
          </div>
        </form>
      `;
    } else if (adminTab === "system") {
      tabHtml = `
        <form class="adm-box" id="admin-system-form">
          <div class="adm-grid">
            <div class="adm-field">
              <label>Тема по умолчанию</label>
              <select class="f-select" name="defaultTheme">
                <option value="light" ${state.settings.defaultTheme === "light" ? "selected" : ""}>Светлая тема</option>
                <option value="dark" ${state.settings.defaultTheme === "dark" ? "selected" : ""}>Тёмная тема</option>
              </select>
            </div>
            <div class="adm-field">
              <label>Пароль от Админ-панели</label>
              <input class="f-input" name="adminPassword" required value="${escapeHtml(state.settings.adminPassword || "808")}" />
            </div>
            <div class="adm-field full">
              <label>Текст в подвале сайта (Footer)</label>
              <input class="f-input" name="footerNote" value="${escapeHtml(state.settings.footerNote || "")}" />
            </div>
          </div>
          <div style="margin-top:4px;">
            <button type="submit" class="btn btn-dark btn-sm">Применить настройки</button>
          </div>
        </form>
      `;
    } else if (adminTab === "export") {
      const codeStr = generateProjectsJsContent();
      tabHtml = `
        <div class="adm-box">
          <strong>Сохранение изменений для GitHub Pages</strong>
          <p style="font-size:13px; color:var(--text-secondary);">
            Все правки сразу работают у вас в браузере. Чтобы обновить сайт для всех посетителей на GitHub, скачайте обновлённый файл <strong>projects.js</strong> и замените им старый файл в репозитории.
          </p>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            <button class="btn btn-dark btn-sm" id="admin-download-js">Скачать projects.js</button>
            <button class="btn btn-light btn-sm" id="admin-copy-js">Скопировать код</button>
            <button class="btn btn-danger btn-sm" id="admin-reset-data">Сбросить к исходным</button>
          </div>
          <textarea class="f-textarea adm-code" readonly id="admin-export-code">${escapeHtml(codeStr)}</textarea>
        </div>
      `;
    }

    adminBody.innerHTML = `
      <div class="adm-top">
        <div class="adm-tabs">
          <button class="adm-tab ${adminTab === "projects" ? "active" : ""}" data-admin-tab="projects">Проекты (${state.projects.length})</button>
          <button class="adm-tab ${adminTab === "categories" ? "active" : ""}" data-admin-tab="categories">Категории (${state.categories.length})</button>
          <button class="adm-tab ${adminTab === "profile" ? "active" : ""}" data-admin-tab="profile">Профиль и тексты</button>
          <button class="adm-tab ${adminTab === "system" ? "active" : ""}" data-admin-tab="system">Настройки</button>
          <button class="adm-tab ${adminTab === "export" ? "active" : ""}" data-admin-tab="export">Сохранить для GitHub</button>
        </div>
        <span class="adm-msg" id="admin-toast">${escapeHtml(adminToastText)}</span>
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
          mockupType: String(fd.get("mockupType") || "browser").trim(),
          featured: fd.get("featured") === "on",
          title: String(fd.get("title") || "").trim(),
          subtitle: String(fd.get("subtitle") || "").trim(),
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
          color: String(fd.get("color") || "#2563EB").trim()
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
          defaultTheme: fd.get("defaultTheme") === "dark" ? "dark" : "light",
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
