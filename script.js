// =========================================================
// macOS Portfolio Window Manager & Apps Logic
// =========================================================

document.addEventListener("DOMContentLoaded", () => {
  let topZ = 20;
  let activeWindowId = "win-finder";
  let currentFinderFilter = "all";
  let currentSearchQuery = "";

  const windows = {
    finder: document.getElementById("win-finder"),
    safari: document.getElementById("win-safari"),
    textedit: document.getElementById("win-textedit"),
    terminal: document.getElementById("win-terminal")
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

  const savedTheme = localStorage.getItem("macos_portfolio_theme") || "dark";
  const savedWp = localStorage.getItem("macos_portfolio_wp") || "sequoia";
  setTheme(savedTheme);
  setWallpaper(savedWp);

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
    document.getElementById("count-all").textContent = PROJECTS.length;
    document.getElementById("count-site").textContent = PROJECTS.filter(p => p.type === "site").length;
    document.getElementById("count-extension").textContent = PROJECTS.filter(p => p.type === "extension").length;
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
          <h2>${PROFILE.aboutTitle}</h2>
          ${PROFILE.aboutParagraphs.map(p => `<p>${p}</p>`).join("")}
          <div>
            <strong>Ключевые направления:</strong>
            <ul class="feature-list" style="margin-top:8px;">
              ${PROFILE.skills.map(s => `<li>${s}</li>`).join("")}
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
            <a class="contact-card" href="${PROFILE.github}" target="_blank" rel="noopener noreferrer">
              <strong>GitHub</strong>
              <span>${PROFILE.github.replace("https://", "")}</span>
            </a>
            <a class="contact-card" href="${PROFILE.telegram}" target="_blank" rel="noopener noreferrer">
              <strong>Telegram</strong>
              <span>${PROFILE.telegram.replace("https://", "")}</span>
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
    const filtered = PROJECTS.filter(item => {
      const matchesType = filter === "all" || item.type === filter;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.shortDesc.toLowerCase().includes(q) ||
        item.tags.some(t => t.toLowerCase().includes(q));
      return matchesType && matchesQuery;
    });

    if (filtered.length === 0) {
      finderContent.innerHTML = `<p style="color: var(--text-secondary); padding: 12px;">Ничего не найдено по запросу «${query}».</p>`;
      return;
    }

    finderContent.innerHTML = `
      <div class="projects-grid">
        ${filtered.map(project => `
          <article class="project-card">
            <div class="pc-top">
              <div class="pc-icon" style="background: ${project.color};">${project.icon}</div>
              <span class="pc-badge ${project.type === "extension" ? "ext" : ""}">
                ${project.type === "extension" ? "Расширение" : "Сайт"}
              </span>
            </div>
            <h3 class="pc-title">${project.title}</h3>
            <p class="pc-desc">${project.shortDesc}</p>
            <div class="pc-tags">
              ${project.tags.map(tag => `<span class="tag-pill">${tag}</span>`).join("")}
            </div>
            <div class="pc-actions">
              <button class="btn-primary" data-preview-id="${project.id}">Обзор в Safari</button>
              <a class="btn-secondary" href="${project.liveUrl}" target="_blank" rel="noopener noreferrer">Открыть ↗</a>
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
    safariUrl.textContent = "https://karacikov.github.io";
    safariExternalBtn.href = PROFILE.github;

    safariBody.innerHTML = `
      <div class="safari-hero">
        <div class="safari-hero-icon" style="background: linear-gradient(135deg, #007AFF, #5856D6);">K</div>
        <div>
          <h2>Закладки — ${PROFILE.nickname}</h2>
          <p>Выберите любой сайт или браузерное расширение ниже, чтобы посмотреть подробное описание, список функций и ссылки.</p>
        </div>
      </div>
      <div class="projects-grid">
        ${PROJECTS.map(p => `
          <div class="project-card">
            <div class="pc-top">
              <div class="pc-icon" style="background: ${p.color};">${p.icon}</div>
              <span class="pc-badge ${p.type === "extension" ? "ext" : ""}">${p.status}</span>
            </div>
            <h3 class="pc-title">${p.title}</h3>
            <p class="pc-desc">${p.shortDesc}</p>
            <div class="pc-actions">
              <button class="btn-primary" data-safari-open="${p.id}">Подробнее</button>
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
    const project = PROJECTS.find(p => p.id === projectId);
    if (!project) return;

    safariUrl.textContent = project.liveUrl;
    safariExternalBtn.href = project.liveUrl;

    safariBody.innerHTML = `
      <div class="safari-hero">
        <div class="safari-hero-icon" style="background: ${project.color};">${project.icon}</div>
        <div>
          <span class="pc-badge ${project.type === "extension" ? "ext" : ""}" style="display:inline-block; margin-bottom:8px;">
            ${project.type === "extension" ? "Расширение • " + project.status : "Сайт • " + project.status}
          </span>
          <h2>${project.title}</h2>
          <p>${project.fullDesc}</p>
        </div>
      </div>

      <div class="safari-section-title">Основные возможности</div>
      <ul class="feature-list">
        ${project.features.map(f => `<li>${f}</li>`).join("")}
      </ul>

      <div class="safari-section-title">Технологии</div>
      <div class="pc-tags">
        ${project.tags.map(t => `<span class="tag-pill">${t}</span>`).join("")}
      </div>

      <div class="safari-cta-row">
        <a class="btn-primary" href="${project.liveUrl}" target="_blank" rel="noopener noreferrer">
          ${project.type === "extension" ? "Перейти к расширению ↗" : "Открыть сайт ↗"}
        </a>
        <a class="btn-secondary" href="${project.repoUrl}" target="_blank" rel="noopener noreferrer">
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
  // 7. TextEdit: Заполнение данными из PROFILE
  // ---------------------------------------------------------
  function renderTextEdit() {
    const teBody = document.getElementById("textedit-body");
    teBody.innerHTML = `
      <h2>${PROFILE.aboutTitle}</h2>
      <p><strong>${PROFILE.role}</strong></p>
      ${PROFILE.aboutParagraphs.map(p => `<p>${p}</p>`).join("")}
      <p><strong>Стек и инструменты:</strong></p>
      <ul>
        ${PROFILE.skills.map(s => `<li>${s}</li>`).join("")}
      </ul>
      <p><strong>Ссылки:</strong><br/>
        GitHub: <a href="${PROFILE.github}" target="_blank" rel="noopener noreferrer" style="color:var(--accent);">${PROFILE.github}</a><br/>
        Telegram: <a href="${PROFILE.telegram}" target="_blank" rel="noopener noreferrer" style="color:var(--accent);">${PROFILE.telegram}</a>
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
  printTerminal(`Добро пожаловать в терминал <strong>${PROFILE.nickname}</strong>. Введите <span class="term-line-accent">help</span> для списка команд.`);

  function handleTerminalCommand(raw) {
    const cmd = raw.trim();
    if (!cmd) return;

    cmdHistory.push(cmd);
    historyIndex = cmdHistory.length;
    printTerminal(`<span class="term-prompt">karacikov@macbook ~ %</span> ${cmd}`, "term-line-cmd");

    const lower = cmd.toLowerCase();

    if (lower === "help") {
      printTerminal(`Доступные команды:<br/>
        • <span class="term-line-accent">projects</span> — показать все сайты и расширения<br/>
        • <span class="term-line-accent">sites</span> — показать только сайты<br/>
        • <span class="term-line-accent">extensions</span> — показать только расширения<br/>
        • <span class="term-line-accent">open 1</span> — открыть проект по номеру в Safari<br/>
        • <span class="term-line-accent">finder</span> — открыть окно Finder<br/>
        • <span class="term-line-accent">whoami</span> — информация о разработчике<br/>
        • <span class="term-line-accent">theme</span> — переключить светлую / тёмную тему<br/>
        • <span class="term-line-accent">clear</span> — очистить экран`);
    } else if (lower === "projects" || lower === "sites" || lower === "extensions") {
      const list = PROJECTS.filter(p => {
        if (lower === "sites") return p.type === "site";
        if (lower === "extensions") return p.type === "extension";
        return true;
      });
      list.forEach((p, idx) => {
        const globalIdx = PROJECTS.indexOf(p) + 1;
        const badge = p.type === "extension" ? "[EXT]" : "[WEB]";
        printTerminal(`${globalIdx}. <span class="term-line-accent">${badge}</span> <strong>${p.title}</strong> — ${p.shortDesc}`);
      });
      printTerminal(`Подсказка: введите <span class="term-line-accent">open 1</span>, чтобы открыть проект в Safari.`, "term-line-muted");
    } else if (lower.startsWith("open ")) {
      const arg = lower.replace("open ", "").trim();
      const num = parseInt(arg, 10);
      const target = !isNaN(num)
        ? PROJECTS[num - 1]
        : PROJECTS.find(p => p.title.toLowerCase().includes(arg) || p.id.includes(arg));
      if (target) {
        printTerminal(`Открываю «${target.title}» в Safari...`, "term-line-accent");
        openProjectInSafari(target.id);
      } else {
        printTerminal(`Проект «${arg}» не найден. Введите projects для списка.`);
      }
    } else if (lower === "whoami") {
      printTerminal(`<strong>${PROFILE.nickname}</strong> — ${PROFILE.role}<br/>GitHub: ${PROFILE.github}`);
    } else if (lower === "finder") {
      openWindow("finder");
      printTerminal("Finder открыт.", "term-line-accent");
    } else if (lower === "theme") {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      setTheme(next);
      printTerminal(`Тема переключена на: ${next}`, "term-line-accent");
    } else if (lower === "clear") {
      termOutput.innerHTML = "";
    } else {
      printTerminal(`zsh: command not found: ${cmd}. Введите <span class="term-line-accent">help</span>.`);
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
  // 9. Навигация: Desktop Icons, Dock & Menu Bar Actions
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
            w.style.top = `${52 + i * 28}px`;
            w.style.left = `${64 + i * 36}px`;
            focusWindow(w);
          });
          updateDockIndicators();
          break;
        case "help-edit":
          openWindow("terminal");
          printTerminal("Чтобы добавить свои сайты и расширения, откройте файл <strong>projects.js</strong> в репозитории на GitHub и отредактируйте массив <strong>PROJECTS</strong>.", "term-line-accent");
          break;
        case "help-terminal":
          openWindow("terminal");
          handleTerminalCommand("help");
          break;
      }
    });
  });

  // Обновляем ссылку GitHub в Dock из PROFILE
  document.getElementById("dock-github-link").href = PROFILE.github;

  // Инициализация контента
  updateProjectCounts();
  renderFinder("all", "");
  renderSafariHome();
  renderTextEdit();
  updateDockIndicators();
});
