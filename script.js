// =========================================================
// macOS Portfolio Window Manager, Apps & Extended Admin Panel
// =========================================================

document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "macos_portfolio_data_v2";

  const COLOR_PRESETS = [
    "linear-gradient(135deg, #007AFF, #38BDF8)",
    "linear-gradient(135deg, #10B981, #059669)",
    "linear-gradient(135deg, #7C3AED, #C084FC)",
    "linear-gradient(135deg, #0EA5E9, #2563EB)",
    "linear-gradient(135deg, #F59E0B, #EA580C)",
    "linear-gradient(135deg, #EC4899, #8B5CF6)"
  ];

  const EMOJI_PRESETS = ["🌐", "🤖", "🧩", "📅", "📰", "🎮", "⚡", "🛠️", "📱", "🔥", "💬", "🚀"];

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
    refreshAllViews();
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function hexToRgba(hex, alpha) {
    const clean = String(hex || "#007AFF").replace("#", "").trim();
    if (clean.length === 6) {
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
      }
    }
    return `rgba(10, 132, 255, ${alpha})`;
  }

  function getCategoryInfo(typeId) {
    const found = state.categories.find(c => c.id === typeId);
    if (found) return found;
    return {
      id: typeId || "site",
      sidebarName: "Проекты",
      badgeName: "Проект",
      color: "#0A84FF"
    };
  }

  function getSortedProjects(list) {
    return [...list].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  }

  let topZ = 20;
  let activeWindowId = "win-finder";
  let currentFinderFilter = "all";
  let currentSearchQuery = "";

  const windows = {
    finder: document.getElementById("win-finder"),
    safari: document.getElementById("win-safari"),
    textedit: document.getElementById("win-textedit"),
    terminal: document.getElementById("win-terminal"),
    admin: document.getElementById("win-admin")
  };

  // ---------------------------------------------------------
  // 1. Часы в строке меню (Menu Bar Clock)
  // ---------------------------------------------------------
  const clockEl = document.getElementById("menubar-clock");
  function updateClock() {
    const now = new Date();
    const weekday = now.toLocaleDateString("ru-RU", { weekday: "short" });
    const dayMonth = now.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
    const time = now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
    const capWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
    clockEl.textContent = `${capWeekday} ${dayMonth} ${time}`;
  }
  updateClock();
  setInterval(updateClock, 15000);

  // ---------------------------------------------------------
  // 2. Тема и обои (LocalStorage)
  // ---------------------------------------------------------
  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("macos_portfolio_theme", theme);

    const sunIcon = document.getElementById("theme-icon-sun");
    const moonIcon = document.getElementById("theme-icon-moon");
    if (theme === "dark") {
      sunIcon.style.display = "inline";
      moonIcon.style.display = "none";
    } else {
      sunIcon.style.display = "none";
      moonIcon.style.display = "inline";
    }

    document.querySelectorAll("[data-set-theme]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.setTheme === theme);
    });
  }

  function setWallpaper(wp) {
    document.documentElement.setAttribute("data-wallpaper", wp);
    localStorage.setItem("macos_portfolio_wp", wp);
    document.querySelectorAll("[data-set-wallpaper]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.setWallpaper === wp);
    });
  }

  setTheme(localStorage.getItem("macos_portfolio_theme") || state.settings.defaultTheme || "dark");
  setWallpaper(localStorage.getItem("macos_portfolio_wp") || state.settings.defaultWallpaper || "sequoia");

  document.getElementById("theme-quick-toggle").addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    setTheme(current === "dark" ? "light" : "dark");
  });

  document.querySelectorAll("[data-set-theme]").forEach(btn => {
    btn.addEventListener("click", () => setTheme(btn.dataset.setTheme));
  });

  document.querySelectorAll("[data-set-wallpaper]").forEach(btn => {
    btn.addEventListener("click", () => setWallpaper(btn.dataset.setWallpaper));
  });

  // ---------------------------------------------------------
  // 3. Выпадающие меню и Пункт управления
  // ---------------------------------------------------------
  const controlCenter = document.getElementById("control-center");
  const controlCenterBtn = document.getElementById("control-center-btn");

  function closeAllMenus() {
    document.querySelectorAll(".dropdown-menu").forEach(m => m.classList.remove("open"));
    document.querySelectorAll(".menu-btn").forEach(b => b.classList.remove("is-open"));
    controlCenter.classList.remove("open");
  }

  document.getElementById("menu-brand-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    const dd = document.getElementById("dropdown-brand");
    const wasOpen = dd.classList.contains("open");
    closeAllMenus();
    if (!wasOpen) {
      dd.classList.add("open");
      e.currentTarget.classList.add("is-open");
    }
  });

  document.querySelectorAll("[data-menu]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const target = document.getElementById(btn.dataset.menu);
      const wasOpen = target.classList.contains("open");
      closeAllMenus();
      if (!wasOpen) {
        target.classList.add("open");
        btn.classList.add("is-open");
      }
    });
  });

  controlCenterBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const wasOpen = controlCenter.classList.contains("open");
    closeAllMenus();
    if (!wasOpen) {
      controlCenter.classList.add("open");
    }
  });

  controlCenter.addEventListener("click", (e) => e.stopPropagation());
  document.addEventListener("click", closeAllMenus);

  // ---------------------------------------------------------
  // 4. Менеджер окон (Focus, Open, Minimize, Maximize, Drag)
  // ---------------------------------------------------------
  const activeAppLabel = document.getElementById("active-app-name");

  function focusWindow(winEl) {
    if (!winEl) return;
    Object.values(windows).forEach(w => w.classList.remove("active-window"));
    topZ += 1;
    winEl.style.zIndex = topZ;
    winEl.classList.add("active-window");
    activeWindowId = winEl.id;
    activeAppLabel.textContent = winEl.dataset.app || "Finder";
  }

  function updateDockIndicators() {
    document.querySelectorAll("[data-dock-app]").forEach(btn => {
      const appKey = btn.dataset.dockApp;
      const winEl = windows[appKey];
      if (winEl && !winEl.classList.contains("hidden-window")) {
        btn.classList.add("is-open");
      } else {
        btn.classList.remove("is-open");
      }
    });
  }

  function openWindow(appKey) {
    const winEl = windows[appKey];
    if (!winEl) return;
    winEl.classList.remove("hidden-window");
    focusWindow(winEl);
    updateDockIndicators();
    if (appKey === "terminal") {
      setTimeout(() => document.getElementById("terminal-input").focus(), 50);
    }
    if (appKey === "admin") {
      renderAdminPanel();
    }
  }

  function closeWindow(winId) {
    const winEl = document.getElementById(winId);
    if (!winEl) return;
    winEl.classList.add("hidden-window");
    winEl.classList.remove("active-window");
    updateDockIndicators();

    const visibleWin = Object.values(windows).find(w => !w.classList.contains("hidden-window"));
    activeAppLabel.textContent = visibleWin ? visibleWin.dataset.app : "Finder";
  }

  Object.values(windows).forEach(winEl => {
    winEl.addEventListener("mousedown", () => focusWindow(winEl));
  });

  document.querySelectorAll("[data-win-close]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      closeWindow(btn.dataset.winClose);
    });
  });

  document.querySelectorAll("[data-win-min]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      closeWindow(btn.dataset.winMin);
    });
  });

  document.querySelectorAll("[data-win-max]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const winEl = document.getElementById(btn.dataset.winMax);
      if (winEl) {
        winEl.classList.toggle("maximized");
        focusWindow(winEl);
      }
    });
  });

  let dragState = null;

  document.querySelectorAll("[data-drag-target]").forEach(header => {
    header.addEventListener("mousedown", (e) => {
      if (e.target.closest(".traffic-lights") || e.target.closest("input") || e.target.closest("button") || e.target.closest("a")) {
        return;
      }
      if (window.innerWidth <= 768) return;

      const winEl = document.getElementById(header.dataset.dragTarget);
      if (!winEl || winEl.classList.contains("maximized")) return;

      focusWindow(winEl);
      const rect = winEl.getBoundingClientRect();
      dragState = {
        winEl,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top
      };
    });
  });

  document.addEventListener("mousemove", (e) => {
    if (!dragState) return;
    const { winEl, offsetX, offsetY } = dragState;
    const maxX = window.innerWidth - 120;
    const maxY = window.innerHeight - 90;
    const nextLeft = Math.max(-winEl.offsetWidth + 120, Math.min(maxX, e.clientX - offsetX));
    const nextTop = Math.max(28, Math.min(maxY, e.clientY - offsetY));
    winEl.style.left = `${nextLeft}px`;
    winEl.style.top = `${nextTop}px`;
  });

  document.addEventListener("mouseup", () => {
    dragState = null;
  });

  // ---------------------------------------------------------
  // 5. Finder: Динамический сайдбар, карточки проектов и поиск
  // ---------------------------------------------------------
  const finderSidebar = document.getElementById("finder-sidebar");
  const finderContent = document.getElementById("finder-content");
  const finderTitle = document.getElementById("finder-title");
  const finderSearch = document.getElementById("finder-search");

  function renderFinderSidebar() {
    const catButtonsHtml = state.categories.map(cat => {
      const count = state.projects.filter(p => p.type === cat.id).length;
      const isActive = currentFinderFilter === cat.id ? "active" : "";
      return `
        <button class="sidebar-item ${isActive}" data-filter="${escapeHtml(cat.id)}">
          <span class="sb-dot" style="background:${escapeHtml(cat.color)};"></span>
          ${escapeHtml(cat.sidebarName)}
          <span class="sb-count">${count}</span>
        </button>
      `;
    }).join("");

    finderSidebar.innerHTML = `
      <div class="sidebar-group">
        <div class="sidebar-label">Категории</div>
        <button class="sidebar-item ${currentFinderFilter === "all" ? "active" : ""}" data-filter="all">
          <span class="sb-dot" style="background:#38BDF8;"></span> Все проекты
          <span class="sb-count">${state.projects.length}</span>
        </button>
        ${catButtonsHtml}
      </div>

      <div class="sidebar-group">
        <div class="sidebar-label">Разработчик</div>
        <button class="sidebar-item ${currentFinderFilter === "about-view" ? "active" : ""}" data-filter="about-view">
          <span class="sb-dot" style="background:#F59E0B;"></span> Обо мне
        </button>
        <button class="sidebar-item ${currentFinderFilter === "contacts-view" ? "active" : ""}" data-filter="contacts-view">
          <span class="sb-dot" style="background:#22C55E;"></span> Контакты
        </button>
      </div>
    `;

    finderSidebar.querySelectorAll(".sidebar-item").forEach(btn => {
      btn.addEventListener("click", () => {
        renderFinder(btn.dataset.filter, finderSearch.value);
      });
    });
  }

  function renderProjectBadgeHtml(project) {
    const cat = getCategoryInfo(project.type);
    const bg = hexToRgba(cat.color, 0.18);
    return `<span class="pc-badge" style="background:${bg}; color:${escapeHtml(cat.color)};">${escapeHtml(cat.badgeName)}</span>`;
  }

  function renderFinder(filter = currentFinderFilter, query = currentSearchQuery) {
    currentFinderFilter = filter;
    currentSearchQuery = query;
    renderFinderSidebar();

    if (filter === "about-view") {
      finderTitle.textContent = "Finder — Обо мне";
      finderContent.innerHTML = `
        <div class="info-panel">
          <h2>${escapeHtml(state.profile.aboutTitle)}</h2>
          ${state.profile.aboutParagraphs.map(p => `<p>${escapeHtml(p)}</p>`).join("")}
          <div>
            <strong>Ключевые направления:</strong>
            <ul class="feature-list" style="margin-top:8px;">
              ${state.profile.skills.map(s => `<li>${escapeHtml(s)}</li>`).join("")}
            </ul>
          </div>
          <div style="margin-top:6px;">
            <button class="btn-primary" id="finder-open-textedit">Открыть в TextEdit</button>
          </div>
        </div>
      `;
      document.getElementById("finder-open-textedit").addEventListener("click", () => openWindow("textedit"));
      return;
    }

    if (filter === "contacts-view") {
      finderTitle.textContent = "Finder — Контакты";
      const extraCard = state.profile.extraContactLabel && state.profile.extraContactUrl
        ? `<a class="contact-card" href="${escapeHtml(state.profile.extraContactUrl)}" target="_blank" rel="noopener noreferrer">
             <strong>${escapeHtml(state.profile.extraContactLabel)}</strong>
             <span>${escapeHtml(state.profile.extraContactUrl.replace(/^https?:\/\//, ""))}</span>
           </a>`
        : "";

      finderContent.innerHTML = `
        <div class="info-panel">
          <h2>Связаться со мной</h2>
          <p>Открыт к интересным идеям, совместным веб-проектам, разработке ботов и расширений.</p>
          <div class="contact-cards">
            <a class="contact-card" href="${escapeHtml(state.profile.github)}" target="_blank" rel="noopener noreferrer">
              <strong>GitHub</strong>
              <span>${escapeHtml(state.profile.github.replace(/^https?:\/\//, ""))}</span>
            </a>
            <a class="contact-card" href="${escapeHtml(state.profile.telegram)}" target="_blank" rel="noopener noreferrer">
              <strong>Telegram</strong>
              <span>${escapeHtml(state.profile.telegram.replace(/^https?:\/\//, ""))}</span>
            </a>
            ${extraCard}
          </div>
        </div>
      `;
      return;
    }

    if (filter === "all") {
      finderTitle.textContent = "Finder — Все проекты";
    } else {
      const cat = getCategoryInfo(filter);
      finderTitle.textContent = `Finder — ${cat.sidebarName}`;
    }

    const q = query.trim().toLowerCase();
    const filtered = getSortedProjects(
      state.projects.filter(item => {
        const matchesType = filter === "all" || item.type === filter;
        const matchesQuery =
          !q ||
          item.title.toLowerCase().includes(q) ||
          (item.subtitle || "").toLowerCase().includes(q) ||
          item.shortDesc.toLowerCase().includes(q) ||
          item.tags.some(t => t.toLowerCase().includes(q));
        return matchesType && matchesQuery;
      })
    );

    if (filtered.length === 0) {
      finderContent.innerHTML = `<p style="color: var(--text-secondary); padding: 12px;">В этом разделе пока нет проектов.</p>`;
      return;
    }

    finderContent.innerHTML = `
      <div class="projects-grid">
        ${filtered.map(project => `
          <article class="project-card">
            <div class="pc-top">
              <div class="pc-icon" style="background: ${escapeHtml(project.color)};">${escapeHtml(project.icon)}</div>
              <div class="pc-badges">
                ${project.featured ? `<span class="pc-pin" title="Закреплено">★</span>` : ""}
                ${renderProjectBadgeHtml(project)}
              </div>
            </div>
            <div class="pc-title-row">
              <h3 class="pc-title">${escapeHtml(project.title)}</h3>
              ${project.subtitle ? `<span class="pc-subtitle">${escapeHtml(project.subtitle)}</span>` : ""}
            </div>
            <p class="pc-desc">${escapeHtml(project.shortDesc)}</p>
            <div class="pc-tags">
              ${project.tags.map(tag => `<span class="tag-pill">${escapeHtml(tag)}</span>`).join("")}
            </div>
            <div class="pc-actions">
              <button class="btn-primary" data-preview-id="${escapeHtml(project.id)}">Обзор</button>
              <a class="btn-secondary" href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener noreferrer">
                ${escapeHtml(project.primaryBtnText || "Открыть ↗")}
              </a>
            </div>
          </article>
        `).join("")}
      </div>
    `;

    finderContent.querySelectorAll("[data-preview-id]").forEach(btn => {
      btn.addEventListener("click", () => {
        openProjectInSafari(btn.dataset.previewId);
      });
    });
  }

  finderSearch.addEventListener("input", (e) => {
    if (currentFinderFilter === "about-view" || currentFinderFilter === "contacts-view") {
      currentFinderFilter = "all";
    }
    renderFinder(currentFinderFilter, e.target.value);
  });

  // ---------------------------------------------------------
  // 6. Safari: Стартовая страница и обзор проекта
  // ---------------------------------------------------------
  const safariBody = document.getElementById("safari-body");
  const safariUrl = document.getElementById("safari-url");
  const safariExternalBtn = document.getElementById("safari-external-btn");

  function renderSafariHome() {
    safariUrl.textContent = "https://karacikov-portfolio.github.io/mac/";
    safariExternalBtn.href = state.profile.github;

    const sorted = getSortedProjects(state.projects);

    safariBody.innerHTML = `
      <div class="safari-hero">
        <div class="safari-hero-icon" style="background: linear-gradient(135deg, #007AFF, #5856D6);">${escapeHtml(state.profile.badgeText || "K")}</div>
        <div>
          <h2>Закладки — ${escapeHtml(state.profile.nickname)}</h2>
          <p>Выберите любой сайт, Telegram-бота или браузерное расширение ниже, чтобы посмотреть подробное описание, список функций и ссылки.</p>
        </div>
      </div>
      <div class="projects-grid">
        ${sorted.map(p => `
          <div class="project-card">
            <div class="pc-top">
              <div class="pc-icon" style="background: ${escapeHtml(p.color)};">${escapeHtml(p.icon)}</div>
              ${renderProjectBadgeHtml(p)}
            </div>
            <h3 class="pc-title">${escapeHtml(p.title)}</h3>
            <p class="pc-desc">${escapeHtml(p.shortDesc)}</p>
            <div class="pc-actions">
              <button class="btn-primary" data-safari-open="${escapeHtml(p.id)}">Подробнее</button>
            </div>
          </div>
        `).join("")}
      </div>
    `;

    safariBody.querySelectorAll("[data-safari-open]").forEach(btn => {
      btn.addEventListener("click", () => openProjectInSafari(btn.dataset.safariOpen));
    });
  }

  function openProjectInSafari(projectId) {
    const project = state.projects.find(p => p.id === projectId);
    if (!project) return;

    const cat = getCategoryInfo(project.type);
    safariUrl.textContent = project.liveUrl;
    safariExternalBtn.href = project.liveUrl;

    const previewImgHtml = project.previewImage
      ? `<img class="safari-preview-img" src="${escapeHtml(project.previewImage)}" alt="${escapeHtml(project.title)}" />`
      : "";

    const secondaryBtnHtml = project.repoUrl
      ? `<a class="btn-secondary" href="${escapeHtml(project.repoUrl)}" target="_blank" rel="noopener noreferrer">
           ${escapeHtml(project.secondaryBtnText || "Код на GitHub ↗")}
         </a>`
      : "";

    safariBody.innerHTML = `
      <div class="safari-hero">
        <div class="safari-hero-icon" style="background: ${escapeHtml(project.color)};">${escapeHtml(project.icon)}</div>
        <div>
          <span class="pc-badge" style="display:inline-block; margin-bottom:8px; background:${hexToRgba(cat.color, 0.18)}; color:${escapeHtml(cat.color)};">
            ${escapeHtml(cat.badgeName)}${project.status ? " • " + escapeHtml(project.status) : ""}
          </span>
          <h2>${escapeHtml(project.title)}</h2>
          <p>${escapeHtml(project.fullDesc)}</p>
        </div>
      </div>

      ${previewImgHtml}

      <div class="safari-section-title">Основные возможности</div>
      <ul class="feature-list">
        ${project.features.map(f => `<li>${escapeHtml(f)}</li>`).join("")}
      </ul>

      <div class="safari-section-title">Технологии</div>
      <div class="pc-tags">
        ${project.tags.map(t => `<span class="tag-pill">${escapeHtml(t)}</span>`).join("")}
      </div>

      <div class="safari-cta-row">
        <a class="btn-primary" href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener noreferrer">
          ${escapeHtml(project.primaryBtnText || "Открыть проект ↗")}
        </a>
        ${secondaryBtnHtml}
        <button class="btn-secondary" id="safari-back-home">Все закладки</button>
      </div>
    `;

    document.getElementById("safari-back-home").addEventListener("click", renderSafariHome);
    openWindow("safari");
  }

  document.getElementById("safari-home-btn").addEventListener("click", renderSafariHome);

  // ---------------------------------------------------------
  // 7. TextEdit: Заполнение данными из state.profile
  // ---------------------------------------------------------
  function renderTextEdit() {
    const teBody = document.getElementById("textedit-body");
    const extraLinkHtml = state.profile.extraContactLabel && state.profile.extraContactUrl
      ? `<br/>${escapeHtml(state.profile.extraContactLabel)}: <a href="${escapeHtml(state.profile.extraContactUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent);">${escapeHtml(state.profile.extraContactUrl)}</a>`
      : "";

    teBody.innerHTML = `
      <h2>${escapeHtml(state.profile.aboutTitle)}</h2>
      <p><strong>${escapeHtml(state.profile.role)}</strong></p>
      ${state.profile.aboutParagraphs.map(p => `<p>${escapeHtml(p)}</p>`).join("")}
      <p><strong>Стек и инструменты:</strong></p>
      <ul>
        ${state.profile.skills.map(s => `<li>${escapeHtml(s)}</li>`).join("")}
      </ul>
      <p><strong>Ссылки:</strong><br/>
        GitHub: <a href="${escapeHtml(state.profile.github)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent);">${escapeHtml(state.profile.github)}</a><br/>
        Telegram: <a href="${escapeHtml(state.profile.telegram)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent);">${escapeHtml(state.profile.telegram)}</a>
        ${extraLinkHtml}
      </p>
    `;
  }

  // ---------------------------------------------------------
  // 8. Терминал: Интерактивная консоль
  // ---------------------------------------------------------
  const termOutput = document.getElementById("terminal-output");
  const termForm = document.getElementById("terminal-form");
  const termInput = document.getElementById("terminal-input");
  const cmdHistory = [];
  let historyIndex = -1;

  function printTerminal(html, cls = "") {
    const div = document.createElement("div");
    if (cls) div.className = cls;
    div.innerHTML = html;
    termOutput.appendChild(div);
    const body = document.getElementById("terminal-body");
    body.scrollTop = body.scrollHeight;
  }

  printTerminal(`Last login: ${new Date().toLocaleDateString("ru-RU")} on ttys001`, "term-line-muted");
  printTerminal(`Добро пожаловать в терминал <strong>${escapeHtml(state.profile.nickname)}</strong>. Введите <span class="term-line-accent">help</span> для списка команд.`);

  function handleTerminalCommand(raw) {
    const cmd = raw.trim();
    if (!cmd) return;

    cmdHistory.push(cmd);
    historyIndex = cmdHistory.length;
    printTerminal(`<span class="term-prompt">${escapeHtml(state.profile.nickname)}@macbook ~ %</span> ${escapeHtml(cmd)}`, "term-line-cmd");

    const lower = cmd.toLowerCase();

    if (lower === "help") {
      printTerminal(`Доступные команды:<br/>
        • <span class="term-line-accent">projects</span> — показать все проекты<br/>
        • <span class="term-line-accent">sites</span> — показать только сайты<br/>
        • <span class="term-line-accent">bots</span> — показать только Telegram-ботов<br/>
        • <span class="term-line-accent">extensions</span> — показать только расширения<br/>
        • <span class="term-line-accent">open 1</span> — открыть проект по номеру в Safari<br/>
        • <span class="term-line-accent">finder</span> — открыть окно Finder<br/>
        • <span class="term-line-accent">admin</span> — открыть Админ-панель<br/>
        • <span class="term-line-accent">whoami</span> — информация о разработчике<br/>
        • <span class="term-line-accent">theme</span> — переключить светлую / тёмную тему<br/>
        • <span class="term-line-accent">clear</span> — очистить экран`);
    } else if (lower === "projects" || lower === "sites" || lower === "bots" || lower === "extensions") {
      const list = state.projects.filter(p => {
        if (lower === "sites") return p.type === "site";
        if (lower === "bots") return p.type === "bot";
        if (lower === "extensions") return p.type === "extension";
        return true;
      });
      list.forEach((p) => {
        const globalIdx = state.projects.indexOf(p) + 1;
        const cat = getCategoryInfo(p.type);
        printTerminal(`${globalIdx}. <span class="term-line-accent">[${escapeHtml(cat.badgeName)}]</span> <strong>${escapeHtml(p.title)}</strong> — ${escapeHtml(p.shortDesc)}`);
      });
      printTerminal(`Подсказка: введите <span class="term-line-accent">open 1</span>, чтобы открыть проект в Safari.`, "term-line-muted");
    } else if (lower.startsWith("open ")) {
      const arg = lower.replace("open ", "").trim();
      const num = parseInt(arg, 10);
      const target = !isNaN(num)
        ? state.projects[num - 1]
        : state.projects.find(p => p.title.toLowerCase().includes(arg) || p.id.includes(arg));
      if (target) {
        printTerminal(`Открываю «${escapeHtml(target.title)}» в Safari...`, "term-line-accent");
        openProjectInSafari(target.id);
      } else {
        printTerminal(`Проект «${escapeHtml(arg)}» не найден. Введите projects для списка.`);
      }
    } else if (lower === "whoami") {
      printTerminal(`<strong>${escapeHtml(state.profile.nickname)}</strong> — ${escapeHtml(state.profile.role)}<br/>GitHub: ${escapeHtml(state.profile.github)}`);
    } else if (lower === "finder") {
      openWindow("finder");
      printTerminal("Finder открыт.", "term-line-accent");
    } else if (lower === "admin") {
      openWindow("admin");
      printTerminal("Админ-панель открыта.", "term-line-accent");
    } else if (lower === "theme") {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      setTheme(next);
      printTerminal(`Тема переключена на: ${next}`, "term-line-accent");
    } else if (lower === "clear") {
      termOutput.innerHTML = "";
    } else {
      printTerminal(`zsh: command not found: ${escapeHtml(cmd)}. Введите <span class="term-line-accent">help</span>.`);
    }
  }

  termForm.addEventListener("submit", (e) => {
    e.preventDefault();
    handleTerminalCommand(termInput.value);
    termInput.value = "";
  });

  termInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && historyIndex > 0) {
      historyIndex--;
      termInput.value = cmdHistory[historyIndex];
    } else if (e.key === "ArrowDown") {
      if (historyIndex < cmdHistory.length - 1) {
        historyIndex++;
        termInput.value = cmdHistory[historyIndex];
      } else {
        historyIndex = cmdHistory.length;
        termInput.value = "";
      }
    }
  });

  document.getElementById("terminal-body").addEventListener("click", () => {
    termInput.focus();
  });

  // ---------------------------------------------------------
  // 9. РАСШИРЕННАЯ АДМИН-ПАНЕЛЬ
  // ---------------------------------------------------------
  const adminBody = document.getElementById("admin-body");
  const adminHeaderActions = document.getElementById("admin-header-actions");
  let isAdminUnlocked = sessionStorage.getItem("macos_admin_unlocked") === "1";
  let adminTab = "projects"; // "projects" | "categories" | "profile" | "system" | "export"
  let adminProjectFilter = "all";
  let editingProjectId = null; // null | "NEW" | project.id
  let editingCatId = null;     // null | "NEW" | cat.id
  let adminToastText = "";

  function showAdminToast(msg) {
    adminToastText = msg;
    renderAdminPanel();
    setTimeout(() => {
      if (adminToastText === msg) {
        adminToastText = "";
        const toastEl = document.getElementById("admin-toast");
        if (toastEl) toastEl.textContent = "";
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
        <div class="admin-lock-screen">
          <div class="admin-lock-card">
            <div class="admin-lock-icon">🔒</div>
            <h3>Вход в Админ-панель</h3>
            <p>Введите пароль администратора для расширенного управления проектами, категориями, профилем и оформлением.</p>
            <form class="admin-lock-form" id="admin-login-form">
              <input type="password" id="admin-pass-input" class="admin-input" placeholder="Пароль..." autocomplete="off" />
              <button type="submit" class="btn-primary">Войти</button>
              <div class="admin-error" id="admin-login-error"></div>
            </form>
          </div>
        </div>
      `;

      const passInput = document.getElementById("admin-pass-input");
      setTimeout(() => passInput && passInput.focus(), 40);

      document.getElementById("admin-login-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const expectedPass = String(state.settings.adminPassword || "808");
        if (passInput.value.trim() === expectedPass) {
          isAdminUnlocked = true;
          sessionStorage.setItem("macos_admin_unlocked", "1");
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
      <button class="btn-secondary" id="admin-lock-btn" style="padding:4px 10px; font-size:11.5px;">Выйти</button>
    `;
    document.getElementById("admin-lock-btn").addEventListener("click", () => {
      isAdminUnlocked = false;
      editingProjectId = null;
      editingCatId = null;
      sessionStorage.removeItem("macos_admin_unlocked");
      renderAdminPanel();
    });

    let tabHtml = "";

    // ---------------- ВКЛАДКА 1: ПРОЕКТЫ ----------------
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
              icon: defaultType === "bot" ? "🤖" : defaultType === "extension" ? "🧩" : "🌐",
              color: defaultType === "bot" ? COLOR_PRESETS[1] : defaultType === "extension" ? COLOR_PRESETS[2] : COLOR_PRESETS[0],
              status: defaultType === "bot" ? "Telegram Bot" : defaultType === "extension" ? "Manifest V3" : "Web App",
              shortDesc: "",
              fullDesc: "",
              previewImage: "",
              features: ["Удобный интерфейс", "Быстрая работа"],
              tags: ["JavaScript"],
              primaryBtnText: defaultType === "bot" ? "Открыть бота ↗" : defaultType === "extension" ? "Открыть расширение ↗" : "Открыть сайт ↗",
              liveUrl: "https://",
              secondaryBtnText: "Код на GitHub ↗",
              repoUrl: state.profile.github
            }
          : state.projects.find(p => p.id === editingProjectId);

        if (item) {
          formHtml = `
            <form class="admin-form-card" id="admin-project-form">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong>${isNew ? "Новый проект" : "Редактирование: " + escapeHtml(item.title)}</strong>
              </div>
              <div class="admin-form-grid">
                <div class="admin-field">
                  <label>Категория</label>
                  <select class="admin-select" name="type">
                    ${state.categories.map(c => `
                      <option value="${escapeHtml(c.id)}" ${item.type === c.id ? "selected" : ""}>${escapeHtml(c.badgeName)} (${escapeHtml(c.sidebarName)})</option>
                    `).join("")}
                  </select>
                </div>
                <div class="admin-field">
                  <label>Название проекта</label>
                  <input class="admin-input" name="title" required value="${escapeHtml(item.title)}" placeholder="Например: Бот-помощник" />
                </div>
                <div class="admin-field">
                  <label>Подзаголовок / Версия / Юзернейм</label>
                  <input class="admin-input" name="subtitle" value="${escapeHtml(item.subtitle || "")}" placeholder="@my_bot или v1.0" />
                </div>
                <div class="admin-field">
                  <label>Плашка / Статус в обзоре</label>
                  <input class="admin-input" name="status" value="${escapeHtml(item.status || "")}" placeholder="Telegram Bot / Manifest V3 / Web App" />
                </div>
                <div class="admin-field">
                  <label>Иконка (эмодзи)</label>
                  <input class="admin-input" name="icon" id="admin-icon-input" value="${escapeHtml(item.icon)}" placeholder="🤖" />
                  <div class="emoji-picker-row">
                    ${EMOJI_PRESETS.map(em => `<button type="button" class="emoji-pick-btn" data-pick-emoji="${em}">${em}</button>`).join("")}
                  </div>
                </div>
                <div class="admin-field">
                  <label>Цвет иконки</label>
                  <div class="color-presets">
                    ${COLOR_PRESETS.map(c => `
                      <button type="button" class="color-preset-btn ${item.color === c ? "active" : ""}" data-pick-color="${c}" style="background:${c};"></button>
                    `).join("")}
                  </div>
                  <input class="admin-input" style="margin-top:4px;" name="color" id="admin-color-input" value="${escapeHtml(item.color)}" />
                </div>
                <div class="admin-field full">
                  <label class="admin-checkbox-row">
                    <input type="checkbox" name="featured" ${item.featured ? "checked" : ""} />
                    <span>Закрепить проект сверху списка (★ Рекомендуемый)</span>
                  </label>
                </div>
                <div class="admin-field full">
                  <label>Краткое описание (для карточки в Finder)</label>
                  <textarea class="admin-textarea" name="shortDesc" required>${escapeHtml(item.shortDesc)}</textarea>
                </div>
                <div class="admin-field full">
                  <label>Полное описание (для обзора в Safari)</label>
                  <textarea class="admin-textarea" name="fullDesc">${escapeHtml(item.fullDesc)}</textarea>
                </div>
                <div class="admin-field full">
                  <label>Ссылка на скриншот / баннер (необязательно)</label>
                  <input class="admin-input" name="previewImage" value="${escapeHtml(item.previewImage || "")}" placeholder="https://... (прямая ссылка на картинку)" />
                </div>
                <div class="admin-field full">
                  <label>Основные возможности (каждая с новой строки)</label>
                  <textarea class="admin-textarea" name="features">${escapeHtml((item.features || []).join("\n"))}</textarea>
                </div>
                <div class="admin-field full">
                  <label>Технологии / теги (через запятую)</label>
                  <input class="admin-input" name="tags" value="${escapeHtml((item.tags || []).join(", "))}" placeholder="Telegram API, Python, JS" />
                </div>
                <div class="admin-field">
                  <label>Текст главной кнопки</label>
                  <input class="admin-input" name="primaryBtnText" value="${escapeHtml(item.primaryBtnText || "Открыть ↗")}" placeholder="Открыть бота ↗ / Открыть сайт ↗" />
                </div>
                <div class="admin-field">
                  <label>Главная ссылка (URL)</label>
                  <input class="admin-input" name="liveUrl" value="${escapeHtml(item.liveUrl)}" placeholder="https://t.me/..." />
                </div>
                <div class="admin-field">
                  <label>Текст второй кнопки (например GitHub)</label>
                  <input class="admin-input" name="secondaryBtnText" value="${escapeHtml(item.secondaryBtnText || "Код на GitHub ↗")}" placeholder="Код на GitHub ↗" />
                </div>
                <div class="admin-field">
                  <label>Вторая ссылка (оставьте пустой, чтобы скрыть кнопку)</label>
                  <input class="admin-input" name="repoUrl" value="${escapeHtml(item.repoUrl || "")}" placeholder="https://github.com/..." />
                </div>
              </div>
              <div style="display:flex; gap:10px; margin-top:4px;">
                <button type="submit" class="btn-primary" style="flex:0 1 190px;">Сохранить проект</button>
                <button type="button" class="btn-secondary" id="admin-cancel-project" style="flex:0 1 140px;">Отмена</button>
              </div>
            </form>
          `;
        }
      }

      const visibleProjects = adminProjectFilter === "all"
        ? state.projects
        : state.projects.filter(p => p.type === adminProjectFilter);

      tabHtml = `
        <div class="admin-toolbar-row">
          <div class="admin-filter-pills">
            <button class="admin-filter-pill ${adminProjectFilter === "all" ? "active" : ""}" data-adm-filter="all">Все (${state.projects.length})</button>
            ${state.categories.map(c => {
              const cnt = state.projects.filter(p => p.type === c.id).length;
              return `<button class="admin-filter-pill ${adminProjectFilter === c.id ? "active" : ""}" data-adm-filter="${escapeHtml(c.id)}">${escapeHtml(c.sidebarName)} (${cnt})</button>`;
            }).join("")}
          </div>
          <button class="btn-primary" id="admin-add-project-btn" style="flex:0 0 auto; padding:8px 14px;">+ Добавить проект</button>
        </div>
        ${formHtml}
        <div class="admin-list">
          ${visibleProjects.map((p) => {
            const globalIdx = state.projects.indexOf(p);
            const cat = getCategoryInfo(p.type);
            return `
              <div class="admin-row">
                <div class="admin-row-info">
                  <div class="pc-icon" style="background:${escapeHtml(p.color)}; width:36px; height:36px; font-size:18px;">${escapeHtml(p.icon)}</div>
                  <div class="admin-row-text">
                    <h4>
                      ${p.featured ? "★ " : ""}${escapeHtml(p.title)}
                      <span class="pc-badge" style="margin-left:6px; background:${hexToRgba(cat.color, 0.18)}; color:${escapeHtml(cat.color)};">${escapeHtml(cat.badgeName)}</span>
                    </h4>
                    <p>${escapeHtml(p.shortDesc)}</p>
                  </div>
                </div>
                <div class="admin-row-btns">
                  <button class="btn-secondary" data-move-up="${globalIdx}" ${globalIdx === 0 ? "disabled" : ""} title="Выше">↑</button>
                  <button class="btn-secondary" data-move-down="${globalIdx}" ${globalIdx === state.projects.length - 1 ? "disabled" : ""} title="Ниже">↓</button>
                  <button class="btn-secondary" data-dup-proj="${escapeHtml(p.id)}" title="Создать копию">Копия</button>
                  <button class="btn-secondary" data-edit-proj="${escapeHtml(p.id)}">Изменить</button>
                  <button class="btn-danger" data-del-proj="${escapeHtml(p.id)}">Удалить</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    // ---------------- ВКЛАДКА 2: КАТЕГОРИИ ----------------
    else if (adminTab === "categories") {
      let catFormHtml = "";
      if (editingCatId !== null) {
        const isNewCat = editingCatId === "NEW";
        const catObj = isNewCat
          ? { id: "cat-" + Date.now(), sidebarName: "", badgeName: "", color: "#0EA5E9" }
          : state.categories.find(c => c.id === editingCatId);

        if (catObj) {
          catFormHtml = `
            <form class="admin-form-card" id="admin-cat-form">
              <strong>${isNewCat ? "Новая категория" : "Редактирование категории"}</strong>
              <div class="admin-form-grid">
                <div class="admin-field">
                  <label>Название в меню Finder (множ. число)</label>
                  <input class="admin-input" name="sidebarName" required value="${escapeHtml(catObj.sidebarName)}" placeholder="Например: Telegram боты" />
                </div>
                <div class="admin-field">
                  <label>Плашка на карточке (ед. число)</label>
                  <input class="admin-input" name="badgeName" required value="${escapeHtml(catObj.badgeName)}" placeholder="Например: Telegram бот" />
                </div>
                <div class="admin-field full">
                  <label>Цвет категории (HEX)</label>
                  <div style="display:flex; gap:10px; align-items:center;">
                    <input type="color" name="color" value="${escapeHtml(catObj.color)}" style="width:44px; height:36px; border:none; background:transparent; cursor:pointer;" />
                    <span style="font-size:12.5px; color:var(--text-secondary);">Этот цвет используется для точки в меню и плашки на карточке проекта.</span>
                  </div>
                </div>
              </div>
              <div style="display:flex; gap:10px;">
                <button type="submit" class="btn-primary" style="flex:0 1 180px;">Сохранить категорию</button>
                <button type="button" class="btn-secondary" id="admin-cancel-cat" style="flex:0 1 140px;">Отмена</button>
              </div>
            </form>
          `;
        }
      }

      tabHtml = `
        <div class="admin-toolbar-row">
          <span style="font-size:13px; color:var(--text-secondary);">Категории отображаются в левом меню Finder и доступны при создании проектов.</span>
          <button class="btn-primary" id="admin-add-cat-btn" style="flex:0 0 auto; padding:8px 14px;">+ Добавить категорию</button>
        </div>
        ${catFormHtml}
        <div class="admin-list">
          ${state.categories.map(c => {
            const cnt = state.projects.filter(p => p.type === c.id).length;
            return `
              <div class="admin-row">
                <div class="admin-row-info">
                  <span class="sb-dot" style="background:${escapeHtml(c.color)}; width:14px; height:14px;"></span>
                  <div class="admin-row-text">
                    <h4>${escapeHtml(c.sidebarName)} <span class="pc-badge" style="margin-left:6px; background:${hexToRgba(c.color, 0.18)}; color:${escapeHtml(c.color)};">${escapeHtml(c.badgeName)}</span></h4>
                    <p>ID: ${escapeHtml(c.id)} • Проектов в категории: ${cnt}</p>
                  </div>
                </div>
                <div class="admin-row-btns">
                  <button class="btn-secondary" data-edit-cat="${escapeHtml(c.id)}">Изменить</button>
                  <button class="btn-danger" data-del-cat="${escapeHtml(c.id)}">Удалить</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    // ---------------- ВКЛАДКА 3: ПРОФИЛЬ И ОБО МНЕ ----------------
    else if (adminTab === "profile") {
      tabHtml = `
        <form class="admin-form-card" id="admin-profile-form">
          <div class="admin-form-grid">
            <div class="admin-field">
              <label>Заголовок страницы (вкладка браузера)</label>
              <input class="admin-input" name="siteTitle" value="${escapeHtml(state.profile.siteTitle || "karacikov — macOS Portfolio")}" />
            </div>
            <div class="admin-field">
              <label>Символ логотипа в верхнем меню (1-2 символа)</label>
              <input class="admin-input" name="badgeText" maxlength="3" value="${escapeHtml(state.profile.badgeText || "K")}" />
            </div>
            <div class="admin-field">
              <label>Никнейм</label>
              <input class="admin-input" name="nickname" value="${escapeHtml(state.profile.nickname)}" />
            </div>
            <div class="admin-field">
              <label>Специализация / статус</label>
              <input class="admin-input" name="role" value="${escapeHtml(state.profile.role)}" />
            </div>
            <div class="admin-field">
              <label>Ссылка на GitHub</label>
              <input class="admin-input" name="github" value="${escapeHtml(state.profile.github)}" />
            </div>
            <div class="admin-field">
              <label>Ссылка на Telegram</label>
              <input class="admin-input" name="telegram" value="${escapeHtml(state.profile.telegram)}" />
            </div>
            <div class="admin-field">
              <label>Доп. контакт — название (необязательно)</label>
              <input class="admin-input" name="extraContactLabel" value="${escapeHtml(state.profile.extraContactLabel || "")}" placeholder="Например: Telegram канал или Email" />
            </div>
            <div class="admin-field">
              <label>Доп. контакт — ссылка</label>
              <input class="admin-input" name="extraContactUrl" value="${escapeHtml(state.profile.extraContactUrl || "")}" placeholder="https://..." />
            </div>
            <div class="admin-field full">
              <label>Заголовок раздела «Обо мне»</label>
              <input class="admin-input" name="aboutTitle" value="${escapeHtml(state.profile.aboutTitle)}" />
            </div>
            <div class="admin-field full">
              <label>Текст «Обо мне» (каждый абзац с новой строки)</label>
              <textarea class="admin-textarea" style="min-height:95px;" name="aboutParagraphs">${escapeHtml(state.profile.aboutParagraphs.join("\n"))}</textarea>
            </div>
            <div class="admin-field full">
              <label>Навыки и направления (каждый пункт с новой строки)</label>
              <textarea class="admin-textarea" style="min-height:95px;" name="skills">${escapeHtml(state.profile.skills.join("\n"))}</textarea>
            </div>
          </div>
          <div style="margin-top:6px;">
            <button type="submit" class="btn-primary" style="flex:0 1 210px;">Сохранить профиль</button>
          </div>
        </form>
      `;
    }

    // ---------------- ВКЛАДКА 4: СИСТЕМА И ВИД ----------------
    else if (adminTab === "system") {
      tabHtml = `
        <form class="admin-form-card" id="admin-system-form">
          <div class="admin-form-grid">
            <div class="admin-field">
              <label>Тема по умолчанию (для новых посетителей)</label>
              <select class="admin-select" name="defaultTheme">
                <option value="dark" ${state.settings.defaultTheme === "dark" ? "selected" : ""}>Тёмная тема</option>
                <option value="light" ${state.settings.defaultTheme === "light" ? "selected" : ""}>Светлая тема</option>
              </select>
            </div>
            <div class="admin-field">
              <label>Обои по умолчанию</label>
              <select class="admin-select" name="defaultWallpaper">
                <option value="sequoia" ${state.settings.defaultWallpaper === "sequoia" ? "selected" : ""}>Sequoia Sunset</option>
                <option value="sonoma" ${state.settings.defaultWallpaper === "sonoma" ? "selected" : ""}>Sonoma Horizon</option>
                <option value="aurora" ${state.settings.defaultWallpaper === "aurora" ? "selected" : ""}>Midnight Aurora</option>
                <option value="ocean" ${state.settings.defaultWallpaper === "ocean" ? "selected" : ""}>Monterey Blue</option>
              </select>
            </div>
            <div class="admin-field">
              <label>Подпись в Пункте управления</label>
              <input class="admin-input" name="footerNote" value="${escapeHtml(state.settings.footerNote || "macOS Portfolio • karacikov")}" />
            </div>
            <div class="admin-field">
              <label>Пароль от Админ-панели</label>
              <input class="admin-input" name="adminPassword" required value="${escapeHtml(state.settings.adminPassword || "808")}" />
            </div>
          </div>
          <div style="margin-top:6px;">
            <button type="submit" class="btn-primary" style="flex:0 1 220px;">Применить настройки</button>
          </div>
        </form>
      `;
    }

    // ---------------- ВКЛАДКА 5: СОХРАНИТЬ ДЛЯ GITHUB ----------------
    else if (adminTab === "export") {
      const codeStr = generateProjectsJsContent();
      tabHtml = `
        <div class="admin-form-card">
          <strong>Публикация изменений на GitHub Pages</strong>
          <p style="font-size:13px; color:var(--text-secondary); line-height:1.5;">
            Все правки сразу работают у вас в браузере. Чтобы обновить сайт для всех посетителей на GitHub Pages, скачайте обновлённый файл <strong>projects.js</strong> (или скопируйте код ниже) и замените им старый <code>projects.js</code> в репозитории.
          </p>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            <button class="btn-primary" id="admin-download-js" style="flex:0 1 auto; padding:8px 16px;">Скачать projects.js</button>
            <button class="btn-secondary" id="admin-copy-js" style="flex:0 1 auto; padding:8px 16px;">Скопировать код</button>
            <button class="btn-danger" id="admin-reset-data" style="flex:0 1 auto; padding:8px 16px;">Сбросить к исходным</button>
          </div>
          <textarea class="admin-textarea admin-code-box" readonly id="admin-export-code">${escapeHtml(codeStr)}</textarea>
        </div>
      `;
    }

    adminBody.innerHTML = `
      <div class="admin-topbar">
        <div class="admin-tabs">
          <button class="admin-tab ${adminTab === "projects" ? "active" : ""}" data-admin-tab="projects">Проекты (${state.projects.length})</button>
          <button class="admin-tab ${adminTab === "categories" ? "active" : ""}" data-admin-tab="categories">Категории (${state.categories.length})</button>
          <button class="admin-tab ${adminTab === "profile" ? "active" : ""}" data-admin-tab="profile">Профиль и Обо мне</button>
          <button class="admin-tab ${adminTab === "system" ? "active" : ""}" data-admin-tab="system">Система и Вид</button>
          <button class="admin-tab ${adminTab === "export" ? "active" : ""}" data-admin-tab="export">Сохранить для GitHub</button>
        </div>
        <span class="admin-toast" id="admin-toast">${escapeHtml(adminToastText)}</span>
      </div>
      ${tabHtml}
    `;

    // Навигация вкладок админки
    adminBody.querySelectorAll("[data-admin-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        adminTab = btn.dataset.adminTab;
        editingProjectId = null;
        editingCatId = null;
        renderAdminPanel();
      });
    });

    // Фильтр внутри вкладки Проекты
    adminBody.querySelectorAll("[data-adm-filter]").forEach(btn => {
      btn.addEventListener("click", () => {
        adminProjectFilter = btn.dataset.admFilter;
        editingProjectId = null;
        renderAdminPanel();
      });
    });

    // Обработчики проектов
    const addBtn = document.getElementById("admin-add-project-btn");
    if (addBtn) {
      addBtn.addEventListener("click", () => {
        editingProjectId = "NEW";
        renderAdminPanel();
      });
    }

    adminBody.querySelectorAll("[data-pick-emoji]").forEach(btn => {
      btn.addEventListener("click", () => {
        const inp = document.getElementById("admin-icon-input");
        if (inp) inp.value = btn.dataset.pickEmoji;
      });
    });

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
        const featuresList = String(fd.get("features") || "")
          .split("\n")
          .map(s => s.trim())
          .filter(Boolean);
        const tagsList = String(fd.get("tags") || "")
          .split(",")
          .map(s => s.trim())
          .filter(Boolean);

        const updatedObj = {
          id: editingProjectId === "NEW" ? "proj-" + Date.now() : editingProjectId,
          type: String(fd.get("type") || "site").trim(),
          featured: fd.get("featured") === "on",
          title: String(fd.get("title") || "").trim(),
          subtitle: String(fd.get("subtitle") || "").trim(),
          icon: String(fd.get("icon") || "🌐").trim() || "🌐",
          color: String(fd.get("color") || COLOR_PRESETS[0]).trim(),
          status: String(fd.get("status") || "").trim(),
          shortDesc: String(fd.get("shortDesc") || "").trim(),
          fullDesc: String(fd.get("fullDesc") || fd.get("shortDesc") || "").trim(),
          previewImage: String(fd.get("previewImage") || "").trim(),
          features: featuresList.length ? featuresList : ["Удобный интерфейс"],
          tags: tagsList.length ? tagsList : ["Project"],
          primaryBtnText: String(fd.get("primaryBtnText") || "Открыть ↗").trim(),
          liveUrl: String(fd.get("liveUrl") || "#").trim(),
          secondaryBtnText: String(fd.get("secondaryBtnText") || "Код на GitHub ↗").trim(),
          repoUrl: String(fd.get("repoUrl") || "").trim()
        };

        if (editingProjectId === "NEW") {
          state.projects.unshift(updatedObj);
        } else {
          const index = state.projects.findIndex(p => p.id === editingProjectId);
          if (index !== -1) state.projects[index] = updatedObj;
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
        showAdminToast("Создана копия проекта ✓");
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

    // Обработчики категорий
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
          color: String(fd.get("color") || "#0EA5E9").trim()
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
          if (currentFinderFilter === id) currentFinderFilter = "all";
          savePortfolioData();
          showAdminToast("Категория удалена");
        }
      });
    });

    // Обработчик вкладки Профиль
    const profileForm = document.getElementById("admin-profile-form");
    if (profileForm) {
      profileForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(profileForm);
        state.profile = {
          siteTitle: String(fd.get("siteTitle") || "karacikov — macOS Portfolio").trim(),
          badgeText: String(fd.get("badgeText") || "K").trim() || "K",
          nickname: String(fd.get("nickname") || "karacikov").trim(),
          role: String(fd.get("role") || "").trim(),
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

    // Обработчик вкладки Система и Вид
    const sysForm = document.getElementById("admin-system-form");
    if (sysForm) {
      sysForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(sysForm);
        state.settings = {
          defaultTheme: fd.get("defaultTheme") === "light" ? "light" : "dark",
          defaultWallpaper: String(fd.get("defaultWallpaper") || "sequoia").trim(),
          footerNote: String(fd.get("footerNote") || "macOS Portfolio • karacikov").trim(),
          adminPassword: String(fd.get("adminPassword") || "808").trim() || "808"
        };
        setTheme(state.settings.defaultTheme);
        setWallpaper(state.settings.defaultWallpaper);
        savePortfolioData();
        showAdminToast("Системные настройки сохранены ✓");
      });
    }

    // Обработчики вкладки Экспорт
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
          refreshAllViews();
          showAdminToast("Сброшено к исходным данным");
        }
      });
    }
  }

  // ---------------------------------------------------------
  // 10. Навигация: Desktop Icons, Dock & Menu Bar Actions
  // ---------------------------------------------------------
  function handleShortcut(action) {
    if (action === "sites") {
      openWindow("finder");
      renderFinder("site", "");
    } else if (action === "bots") {
      openWindow("finder");
      renderFinder("bot", "");
    } else if (action === "extensions") {
      openWindow("finder");
      renderFinder("extension", "");
    } else if (action === "about") {
      openWindow("textedit");
    } else if (action === "terminal") {
      openWindow("terminal");
    }
  }

  document.querySelectorAll("[data-desktop-action]").forEach(btn => {
    btn.addEventListener("click", () => handleShortcut(btn.dataset.desktopAction));
  });

  document.querySelectorAll("[data-dock-app]").forEach(btn => {
    btn.addEventListener("click", () => {
      const appKey = btn.dataset.dockApp;
      const winEl = windows[appKey];
      if (!winEl) return;
      if (!winEl.classList.contains("hidden-window") && activeWindowId === winEl.id) {
        closeWindow(winEl.id);
      } else {
        openWindow(appKey);
      }
    });
  });

  document.querySelectorAll("[data-dock-action]").forEach(btn => {
    btn.addEventListener("click", () => handleShortcut(btn.dataset.dockAction));
  });

  document.querySelectorAll("[data-open-window]").forEach(btn => {
    btn.addEventListener("click", () => {
      closeAllMenus();
      openWindow(btn.dataset.openWindow);
    });
  });

  document.querySelectorAll("[data-action]").forEach(btn => {
    btn.addEventListener("click", () => {
      const act = btn.dataset.action;
      closeAllMenus();

      switch (act) {
        case "about":
          openWindow("textedit");
          break;
        case "open-all":
          Object.keys(windows).forEach(openWindow);
          break;
        case "minimize-all":
          Object.values(windows).forEach(w => closeWindow(w.id));
          break;
        case "reload":
          location.reload();
          break;
        case "finder-all":
          openWindow("finder");
          renderFinder("all", "");
          break;
        case "finder-sites":
          openWindow("finder");
          renderFinder("site", "");
          break;
        case "finder-bots":
          openWindow("finder");
          renderFinder("bot", "");
          break;
        case "finder-extensions":
          openWindow("finder");
          renderFinder("extension", "");
          break;
        case "close-active":
          if (activeWindowId) closeWindow(activeWindowId);
          break;
        case "theme-light":
          setTheme("light");
          break;
        case "theme-dark":
          setTheme("dark");
          break;
        case "cascade-windows":
          Object.values(windows).forEach((w, i) => {
            w.classList.remove("hidden-window", "maximized");
            w.style.top = `${42 + i * 24}px`;
            w.style.left = `${44 + i * 32}px`;
            focusWindow(w);
          });
          updateDockIndicators();
          break;
        case "help-terminal":
          openWindow("terminal");
          handleTerminalCommand("help");
          break;
      }
    });
  });

  function refreshAllViews() {
    document.title = state.profile.siteTitle || "karacikov — macOS Portfolio";
    document.getElementById("brand-badge-text").textContent = state.profile.badgeText || "K";
    document.getElementById("cc-footer-text").textContent = state.settings.footerNote || "macOS Portfolio • karacikov";
    document.getElementById("terminal-window-title").textContent = `${state.profile.nickname} — -zsh — 80×24`;
    document.getElementById("terminal-prompt-label").textContent = `${state.profile.nickname}@macbook ~ %`;
    document.getElementById("dock-github-link").href = state.profile.github;
    renderFinder(currentFinderFilter, currentSearchQuery);
    renderSafariHome();
    renderTextEdit();
  }

  refreshAllViews();
  updateDockIndicators();
});
