// =========================================================
// macOS Portfolio Window Manager, Apps & Admin Panel Logic
// =========================================================

document.addEventListener("DOMContentLoaded", () => {
  const ADMIN_PASSWORD = "808";
  const STORAGE_KEY = "macos_portfolio_data_v1";

  const COLOR_PRESETS = [
    "linear-gradient(135deg, #007AFF, #38BDF8)",
    "linear-gradient(135deg, #7C3AED, #C084FC)",
    "linear-gradient(135deg, #0EA5E9, #2563EB)",
    "linear-gradient(135deg, #10B981, #059669)",
    "linear-gradient(135deg, #F59E0B, #EA580C)",
    "linear-gradient(135deg, #EC4899, #8B5CF6)"
  ];

  // Загрузка данных (из localStorage если редактировали в Админке, иначе из projects.js)
  function loadPortfolioData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.profile && Array.isArray(parsed.projects)) {
          return parsed;
        }
      }
    } catch (err) {
      console.warn("Ошибка чтения сохранённых данных:", err);
    }
    return {
      profile: JSON.parse(JSON.stringify(DEFAULT_PROFILE)),
      projects: JSON.parse(JSON.stringify(DEFAULT_PROJECTS))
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

  setTheme(localStorage.getItem("macos_portfolio_theme") || "dark");
  setWallpaper(localStorage.getItem("macos_portfolio_wp") || "sequoia");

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

  // Перетаскивание окон (Drag)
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
  // 5. Finder: Рендер проектов, фильтры и поиск
  // ---------------------------------------------------------
  const finderContent = document.getElementById("finder-content");
  const finderTitle = document.getElementById("finder-title");
  const finderSearch = document.getElementById("finder-search");

  function updateProjectCounts() {
    document.getElementById("count-all").textContent = state.projects.length;
    document.getElementById("count-site").textContent = state.projects.filter(p => p.type === "site").length;
    document.getElementById("count-extension").textContent = state.projects.filter(p => p.type === "extension").length;
  }

  function setFinderSidebarActive(filter) {
    document.querySelectorAll(".sidebar-item").forEach(item => {
      item.classList.toggle("active", item.dataset.filter === filter);
    });
  }

  function renderFinder(filter = currentFinderFilter, query = currentSearchQuery) {
    currentFinderFilter = filter;
    currentSearchQuery = query;
    setFinderSidebarActive(filter);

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
      finderContent.innerHTML = `
        <div class="info-panel">
          <h2>Связаться со мной</h2>
          <p>Открыт к интересным идеям, совместным веб-проектам и доработке расширений.</p>
          <div class="contact-cards">
            <a class="contact-card" href="${escapeHtml(state.profile.github)}" target="_blank" rel="noopener noreferrer">
              <strong>GitHub</strong>
              <span>${escapeHtml(state.profile.github.replace(/^https?:\/\//, ""))}</span>
            </a>
            <a class="contact-card" href="${escapeHtml(state.profile.telegram)}" target="_blank" rel="noopener noreferrer">
              <strong>Telegram</strong>
              <span>${escapeHtml(state.profile.telegram.replace(/^https?:\/\//, ""))}</span>
            </a>
          </div>
        </div>
      `;
      return;
    }

    const titlesMap = {
      all: "Finder — Все проекты",
      site: "Finder — Мои сайты",
      extension: "Finder — Расширения"
    };
    finderTitle.textContent = titlesMap[filter] || "Finder";

    const q = query.trim().toLowerCase();
    const filtered = state.projects.filter(item => {
      const matchesType = filter === "all" || item.type === filter;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.shortDesc.toLowerCase().includes(q) ||
        item.tags.some(t => t.toLowerCase().includes(q));
      return matchesType && matchesQuery;
    });

    if (filtered.length === 0) {
      finderContent.innerHTML = `<p style="color: var(--text-secondary); padding: 12px;">Ничего не найдено.</p>`;
      return;
    }

    finderContent.innerHTML = `
      <div class="projects-grid">
        ${filtered.map(project => `
          <article class="project-card">
            <div class="pc-top">
              <div class="pc-icon" style="background: ${escapeHtml(project.color)};">${escapeHtml(project.icon)}</div>
              <span class="pc-badge ${project.type === "extension" ? "ext" : ""}">
                ${project.type === "extension" ? "Расширение" : "Сайт"}
              </span>
            </div>
            <h3 class="pc-title">${escapeHtml(project.title)}</h3>
            <p class="pc-desc">${escapeHtml(project.shortDesc)}</p>
            <div class="pc-tags">
              ${project.tags.map(tag => `<span class="tag-pill">${escapeHtml(tag)}</span>`).join("")}
            </div>
            <div class="pc-actions">
              <button class="btn-primary" data-preview-id="${escapeHtml(project.id)}">Обзор в Safari</button>
              <a class="btn-secondary" href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener noreferrer">Открыть ↗</a>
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

  document.querySelectorAll(".sidebar-item").forEach(btn => {
    btn.addEventListener("click", () => {
      renderFinder(btn.dataset.filter, finderSearch.value);
    });
  });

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

    safariBody.innerHTML = `
      <div class="safari-hero">
        <div class="safari-hero-icon" style="background: linear-gradient(135deg, #007AFF, #5856D6);">K</div>
        <div>
          <h2>Закладки — ${escapeHtml(state.profile.nickname)}</h2>
          <p>Выберите любой сайт или браузерное расширение ниже, чтобы посмотреть подробное описание, список функций и ссылки.</p>
        </div>
      </div>
      <div class="projects-grid">
        ${state.projects.map(p => `
          <div class="project-card">
            <div class="pc-top">
              <div class="pc-icon" style="background: ${escapeHtml(p.color)};">${escapeHtml(p.icon)}</div>
              <span class="pc-badge ${p.type === "extension" ? "ext" : ""}">${escapeHtml(p.status)}</span>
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

    safariUrl.textContent = project.liveUrl;
    safariExternalBtn.href = project.liveUrl;

    safariBody.innerHTML = `
      <div class="safari-hero">
        <div class="safari-hero-icon" style="background: ${escapeHtml(project.color)};">${escapeHtml(project.icon)}</div>
        <div>
          <span class="pc-badge ${project.type === "extension" ? "ext" : ""}" style="display:inline-block; margin-bottom:8px;">
            ${project.type === "extension" ? "Расширение • " + escapeHtml(project.status) : "Сайт • " + escapeHtml(project.status)}
          </span>
          <h2>${escapeHtml(project.title)}</h2>
          <p>${escapeHtml(project.fullDesc)}</p>
        </div>
      </div>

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
          ${project.type === "extension" ? "Перейти к расширению ↗" : "Открыть сайт ↗"}
        </a>
        <a class="btn-secondary" href="${escapeHtml(project.repoUrl)}" target="_blank" rel="noopener noreferrer">
          Код на GitHub ↗
        </a>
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
        • <span class="term-line-accent">projects</span> — показать все сайты и расширения<br/>
        • <span class="term-line-accent">sites</span> — показать только сайты<br/>
        • <span class="term-line-accent">extensions</span> — показать только расширения<br/>
        • <span class="term-line-accent">open 1</span> — открыть проект по номеру в Safari<br/>
        • <span class="term-line-accent">finder</span> — открыть окно Finder<br/>
        • <span class="term-line-accent">admin</span> — открыть Админ-панель<br/>
        • <span class="term-line-accent">whoami</span> — информация о разработчике<br/>
        • <span class="term-line-accent">theme</span> — переключить светлую / тёмную тему<br/>
        • <span class="term-line-accent">clear</span> — очистить экран`);
    } else if (lower === "projects" || lower === "sites" || lower === "extensions") {
      const list = state.projects.filter(p => {
        if (lower === "sites") return p.type === "site";
        if (lower === "extensions") return p.type === "extension";
        return true;
      });
      list.forEach((p) => {
        const globalIdx = state.projects.indexOf(p) + 1;
        const badge = p.type === "extension" ? "[EXT]" : "[WEB]";
        printTerminal(`${globalIdx}. <span class="term-line-accent">${badge}</span> <strong>${escapeHtml(p.title)}</strong> — ${escapeHtml(p.shortDesc)}`);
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
  // 9. АДМИН-ПАНЕЛЬ (Пароль: 808)
  // ---------------------------------------------------------
  const adminBody = document.getElementById("admin-body");
  const adminHeaderActions = document.getElementById("admin-header-actions");
  let isAdminUnlocked = sessionStorage.getItem("macos_admin_unlocked") === "1";
  let adminTab = "projects"; // "projects" | "profile" | "export"
  let editingProjectId = null; // null | "NEW" | project.id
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
            <p>Введите пароль администратора для добавления, удаления и редактирования проектов и портфолио.</p>
            <form class="admin-lock-form" id="admin-login-form">
              <input type="password" inputmode="numeric" id="admin-pass-input" class="admin-input" placeholder="Пароль..." autocomplete="off" />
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
        if (passInput.value.trim() === ADMIN_PASSWORD) {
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

    // Шапка разблокированной админки
    adminHeaderActions.innerHTML = `
      <button class="btn-secondary" id="admin-lock-btn" style="padding:4px 10px; font-size:11.5px;">Выйти</button>
    `;
    document.getElementById("admin-lock-btn").addEventListener("click", () => {
      isAdminUnlocked = false;
      editingProjectId = null;
      sessionStorage.removeItem("macos_admin_unlocked");
      renderAdminPanel();
    });

    let tabHtml = "";

    if (adminTab === "projects") {
      let formHtml = "";
      if (editingProjectId !== null) {
        const isNew = editingProjectId === "NEW";
        const item = isNew
          ? {
              id: "proj-" + Date.now(),
              type: "site",
              title: "",
              icon: "🌐",
              color: COLOR_PRESETS[0],
              status: "Web App",
              shortDesc: "",
              fullDesc: "",
              features: ["Удобный интерфейс", "Быстрая работа"],
              tags: ["HTML", "CSS", "JavaScript"],
              liveUrl: "https://",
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
                    <option value="site" ${item.type === "site" ? "selected" : ""}>Сайт</option>
                    <option value="extension" ${item.type === "extension" ? "selected" : ""}>Расширение</option>
                  </select>
                </div>
                <div class="admin-field">
                  <label>Название проекта</label>
                  <input class="admin-input" name="title" required value="${escapeHtml(item.title)}" placeholder="Например: Мой новый сайт" />
                </div>
                <div class="admin-field">
                  <label>Иконка (эмодзи)</label>
                  <input class="admin-input" name="icon" value="${escapeHtml(item.icon)}" placeholder="🌐 или 🧩" />
                </div>
                <div class="admin-field">
                  <label>Плашка / Статус</label>
                  <input class="admin-input" name="status" value="${escapeHtml(item.status)}" placeholder="GitHub Pages / Chrome / Web App" />
                </div>
                <div class="admin-field full">
                  <label>Цвет иконки</label>
                  <div class="color-presets">
                    ${COLOR_PRESETS.map(c => `
                      <button type="button" class="color-preset-btn ${item.color === c ? "active" : ""}" data-pick-color="${c}" style="background:${c};"></button>
                    `).join("")}
                    <input class="admin-input" style="flex:1; min-width:180px;" name="color" id="admin-color-input" value="${escapeHtml(item.color)}" />
                  </div>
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
                  <label>Основные возможности (каждая с новой строки)</label>
                  <textarea class="admin-textarea" name="features">${escapeHtml((item.features || []).join("\n"))}</textarea>
                </div>
                <div class="admin-field full">
                  <label>Технологии / теги (через запятую)</label>
                  <input class="admin-input" name="tags" value="${escapeHtml((item.tags || []).join(", "))}" placeholder="HTML, CSS, JavaScript" />
                </div>
                <div class="admin-field">
                  <label>Ссылка на сайт / расширение</label>
                  <input class="admin-input" name="liveUrl" value="${escapeHtml(item.liveUrl)}" placeholder="https://..." />
                </div>
                <div class="admin-field">
                  <label>Ссылка на репозиторий GitHub</label>
                  <input class="admin-input" name="repoUrl" value="${escapeHtml(item.repoUrl)}" placeholder="https://github.com/..." />
                </div>
              </div>
              <div style="display:flex; gap:10px; margin-top:4px;">
                <button type="submit" class="btn-primary" style="flex:0 1 180px;">Сохранить проект</button>
                <button type="button" class="btn-secondary" id="admin-cancel-project" style="flex:0 1 140px;">Отмена</button>
              </div>
            </form>
          `;
        }
      }

      tabHtml = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <span style="font-size:13px; color:var(--text-secondary);">Всего проектов: <strong>${state.projects.length}</strong></span>
          <button class="btn-primary" id="admin-add-project-btn" style="flex:0 0 auto; padding:8px 14px;">+ Добавить проект</button>
        </div>
        ${formHtml}
        <div class="admin-list">
          ${state.projects.map((p, idx) => `
            <div class="admin-row">
              <div class="admin-row-info">
                <div class="pc-icon" style="background:${escapeHtml(p.color)}; width:36px; height:36px; font-size:18px;">${escapeHtml(p.icon)}</div>
                <div class="admin-row-text">
                  <h4>${escapeHtml(p.title)} <span class="pc-badge ${p.type === "extension" ? "ext" : ""}" style="margin-left:6px;">${p.type === "extension" ? "Расширение" : "Сайт"}</span></h4>
                  <p>${escapeHtml(p.shortDesc)}</p>
                </div>
              </div>
              <div class="admin-row-btns">
                <button class="btn-secondary" data-move-up="${idx}" ${idx === 0 ? "disabled" : ""} title="Вверх">↑</button>
                <button class="btn-secondary" data-move-down="${idx}" ${idx === state.projects.length - 1 ? "disabled" : ""} title="Вниз">↓</button>
                <button class="btn-secondary" data-edit-proj="${escapeHtml(p.id)}">Изменить</button>
                <button class="btn-danger" data-del-proj="${escapeHtml(p.id)}">Удалить</button>
              </div>
            </div>
          `).join("")}
        </div>
      `;
    } else if (adminTab === "profile") {
      tabHtml = `
        <form class="admin-form-card" id="admin-profile-form">
          <div class="admin-form-grid">
            <div class="admin-field">
              <label>Заголовок страницы (вкладка браузера)</label>
              <input class="admin-input" name="siteTitle" value="${escapeHtml(state.profile.siteTitle || "karacikov — macOS Portfolio")}" />
            </div>
            <div class="admin-field">
              <label>Никнейм</label>
              <input class="admin-input" name="nickname" value="${escapeHtml(state.profile.nickname)}" />
            </div>
            <div class="admin-field full">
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
    } else if (adminTab === "export") {
      const codeStr = generateProjectsJsContent();
      tabHtml = `
        <div class="admin-form-card">
          <strong>Публикация изменений на GitHub Pages</strong>
          <p style="font-size:13px; color:var(--text-secondary); line-height:1.5;">
            Все правки в Админ-панели сразу применяются в вашем браузере. Чтобы изменения увидели все посетители сайта, скачайте обновлённый файл <strong>projects.js</strong> (или скопируйте код ниже) и замените им старый <code>projects.js</code> в репозитории на GitHub.
          </p>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            <button class="btn-primary" id="admin-download-js" style="flex:0 1 auto; padding:8px 16px;">Скачать projects.js</button>
            <button class="btn-secondary" id="admin-copy-js" style="flex:0 1 auto; padding:8px 16px;">Скопировать код</button>
            <button class="btn-danger" id="admin-reset-data" style="flex:0 1 auto; padding:8px 16px;">Сбросить локальные правки</button>
          </div>
          <textarea class="admin-textarea admin-code-box" readonly id="admin-export-code">${escapeHtml(codeStr)}</textarea>
        </div>
      `;
    }

    adminBody.innerHTML = `
      <div class="admin-topbar">
        <div class="admin-tabs">
          <button class="admin-tab ${adminTab === "projects" ? "active" : ""}" data-admin-tab="projects">Проекты (${state.projects.length})</button>
          <button class="admin-tab ${adminTab === "profile" ? "active" : ""}" data-admin-tab="profile">Профиль и Обо мне</button>
          <button class="admin-tab ${adminTab === "export" ? "active" : ""}" data-admin-tab="export">Сохранить для GitHub</button>
        </div>
        <span class="admin-toast" id="admin-toast">${escapeHtml(adminToastText)}</span>
      </div>
      ${tabHtml}
    `;

    // Переключение вкладок
    adminBody.querySelectorAll("[data-admin-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        adminTab = btn.dataset.adminTab;
        editingProjectId = null;
        renderAdminPanel();
      });
    });

    // Обработчики вкладки Проекты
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
          type: fd.get("type") === "extension" ? "extension" : "site",
          title: String(fd.get("title") || "").trim(),
          icon: String(fd.get("icon") || "🌐").trim() || "🌐",
          color: String(fd.get("color") || COLOR_PRESETS[0]).trim(),
          status: String(fd.get("status") || "Web App").trim(),
          shortDesc: String(fd.get("shortDesc") || "").trim(),
          fullDesc: String(fd.get("fullDesc") || fd.get("shortDesc") || "").trim(),
          features: featuresList.length ? featuresList : ["Удобный интерфейс"],
          tags: tagsList.length ? tagsList : ["Web"],
          liveUrl: String(fd.get("liveUrl") || "#").trim(),
          repoUrl: String(fd.get("repoUrl") || state.profile.github).trim()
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

    // Обработчик вкладки Профиль
    const profileForm = document.getElementById("admin-profile-form");
    if (profileForm) {
      profileForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(profileForm);
        state.profile = {
          siteTitle: String(fd.get("siteTitle") || "karacikov — macOS Portfolio").trim(),
          nickname: String(fd.get("nickname") || "karacikov").trim(),
          role: String(fd.get("role") || "").trim(),
          github: String(fd.get("github") || "").trim(),
          telegram: String(fd.get("telegram") || "").trim(),
          aboutTitle: String(fd.get("aboutTitle") || "").trim(),
          aboutParagraphs: String(fd.get("aboutParagraphs") || "").split("\n").map(s => s.trim()).filter(Boolean),
          skills: String(fd.get("skills") || "").split("\n").map(s => s.trim()).filter(Boolean)
        };
        savePortfolioData();
        showAdminToast("Профиль обновлён ✓");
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
    document.getElementById("dock-github-link").href = state.profile.github;
    updateProjectCounts();
    renderFinder(currentFinderFilter, currentSearchQuery);
    renderSafariHome();
    renderTextEdit();
  }

  refreshAllViews();
  updateDockIndicators();
});
