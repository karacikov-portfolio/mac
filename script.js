// =========================================================
// Aurora Sapphire Portfolio Logic + Supabase Shared DB Sync
// =========================================================

document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "karacikov_portfolio_cache_v12";
  const ADMIN_SESSION_KEY = "karacikov_admin_code_v9";

  const SETUP_SQL_TEXT = `-- Выполните этот скрипт один раз в Supabase SQL Editor:
create table if not exists public.portfolio_config (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.portfolio_config enable row level security;

drop policy if exists "Public read portfolio_config" on public.portfolio_config;
create policy "Public read portfolio_config"
  on public.portfolio_config for select using (true);

grant select on public.portfolio_config to anon, authenticated;

create or replace function public.verify_portfolio_admin(p_code text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_expected text;
begin
  select coalesce(data->'settings'->>'adminPassword', '808')
    into v_expected from public.portfolio_config where id = 'main';
  if v_expected is null or v_expected = '' then v_expected := '808'; end if;
  return coalesce(p_code, '') = v_expected;
end;
$$;

create or replace function public.save_portfolio_config(p_code text, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.verify_portfolio_admin(p_code) then
    raise exception 'Invalid admin password' using errcode = '28000';
  end if;
  insert into public.portfolio_config (id, data, updated_at)
  values ('main', p_data, now())
  on conflict (id) do update set data = excluded.data, updated_at = now();
  return jsonb_build_object('ok', true, 'updated_at', now());
end;
$$;

grant execute on function public.verify_portfolio_admin(text) to anon, authenticated;
grant execute on function public.save_portfolio_config(text, jsonb) to anon, authenticated;`;

  const COVER_PRESETS = [
    { label: "Записная книжка (Бирюзовый/Индиго)", value: "images/proj-notebook.png" },
    { label: "Расписание вуза (Синий)", value: "images/proj-schedule.png" },
    { label: "Инфо-доска команды (Индиго)", value: "images/proj-team.png" },
    { label: "Веб-мессенджер (Голубой)", value: "images/proj-messenger.png" },
    { label: "Таблица рефератов (Изумруд)", value: "images/proj-referaty.png" },
    { label: "Сборник НПА (Янтарный)", value: "images/proj-npa.png" },
    { label: "Портфолио macOS (Пурпур)", value: "images/proj-macos.png" },
    { label: "Расширение расписания (Фиолет)", value: "images/proj-ext-schedule.png" },
    { label: "Расширение для форума (Неон)", value: "images/proj-ext-forum.png" },
    { label: "Бот напоминаний и новостей", value: "images/proj-bot-news.png" },
    { label: "Бот Mini App (Розовый/Синий)", value: "images/proj-bot-miniapp.png" }
  ];

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function mergeWithDefaults(raw) {
    const settings = Object.assign(
      { dismissedDefaultIds: [] },
      clone(DEFAULT_SETTINGS),
      (raw && raw.settings) || {}
    );
    if (!Array.isArray(settings.dismissedDefaultIds)) {
      settings.dismissedDefaultIds = [];
    }

    let projects = Array.isArray(raw && raw.projects)
      ? clone(raw.projects)
      : clone(DEFAULT_PROJECTS);

    // Автоматически подмешиваем новые проекты из projects.js, если их ещё нет в БД и админ их не удалял
    if (Array.isArray(raw && raw.projects)) {
      const dismissed = new Set(settings.dismissedDefaultIds);
      const existingIds = new Set(projects.map(p => p.id));
      const existingUrls = new Set(projects.map(p => String(p.liveUrl || "").trim().replace(/\/+$/, "")));
      const newFromFile = DEFAULT_PROJECTS.filter(dp => {
        const cleanUrl = String(dp.liveUrl || "").trim().replace(/\/+$/, "");
        return !dismissed.has(dp.id) && !existingIds.has(dp.id) && (!cleanUrl || !existingUrls.has(cleanUrl));
      });
      if (newFromFile.length > 0) {
        projects = [...clone(newFromFile), ...projects];
      }
    }

    return {
      settings,
      categories: Array.isArray(raw && raw.categories) && raw.categories.length
        ? raw.categories
        : clone(DEFAULT_CATEGORIES),
      profile: Object.assign(clone(DEFAULT_PROFILE), (raw && raw.profile) || {}),
      projects
    };
  }

  function loadCachedData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.profile && Array.isArray(parsed.projects)) {
          return mergeWithDefaults(parsed);
        }
      }
    } catch (err) {
      console.warn("Ошибка чтения кэша:", err);
    }
    return mergeWithDefaults(null);
  }

  let state = loadCachedData();

  // Состояние подключения к Supabase
  let dbState = {
    status: "syncing", // "syncing" | "connected" | "empty" | "setup_required" | "error"
    message: "Подключение к БД...",
    updatedAt: null
  };

  function getSbConfig() {
    return (typeof SUPABASE_CONFIG !== "undefined" && SUPABASE_CONFIG) || {
      url: "https://cpdkkzkizftmuceydyqp.supabase.co",
      anonKey: "sb_publishable_De1nR8_tXRlkV-7BQB17IA_JZ30nQAt",
      table: "portfolio_config",
      rowId: "main"
    };
  }

  function sbHeaders() {
    const cfg = getSbConfig();
    return {
      "Content-Type": "application/json",
      "apikey": cfg.anonKey,
      "Authorization": `Bearer ${cfg.anonKey}`
    };
  }

  // Загрузка актуальных данных из Supabase для всех пользователей
  async function fetchFromSupabase(silent = true) {
    const cfg = getSbConfig();
    if (!cfg.url || !cfg.anonKey) return false;

    try {
      const endpoint = `${cfg.url.replace(/\/$/, "")}/rest/v1/${encodeURIComponent(cfg.table)}?id=eq.${encodeURIComponent(cfg.rowId)}&select=data,updated_at`;
      const res = await fetch(endpoint, {
        method: "GET",
        headers: sbHeaders(),
        cache: "no-store"
      });

      if (!res.ok) {
        const errText = await res.text();
        if (res.status === 404 || errText.includes("does not exist") || errText.includes("PGRST205")) {
          dbState = {
            status: "setup_required",
            message: "Таблица в Supabase ещё не создана (выполните SQL)",
            updatedAt: null
          };
        } else {
          dbState = {
            status: "error",
            message: `Ошибка чтения БД (${res.status})`,
            updatedAt: null
          };
        }
        if (adminModal.classList.contains("open")) renderAdminPanel();
        return false;
      }

      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0 && rows[0].data && Object.keys(rows[0].data).length > 0) {
        state = mergeWithDefaults(rows[0].data);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        dbState = {
          status: "connected",
          message: "БД подключена (Supabase)",
          updatedAt: rows[0].updated_at || new Date().toISOString()
        };
        renderAll();
        if (adminModal.classList.contains("open")) renderAdminPanel();
        if (!silent) showGlobalToast("Данные обновлены из базы данных ✓");
        return true;
      } else {
        dbState = {
          status: "empty",
          message: "БД подключена, но пуста (нажмите «Загрузить в БД»)",
          updatedAt: null
        };
        if (adminModal.classList.contains("open")) renderAdminPanel();
        return false;
      }
    } catch (err) {
      dbState = {
        status: "error",
        message: "Нет соединения с Supabase",
        updatedAt: null
      };
      if (adminModal.classList.contains("open")) renderAdminPanel();
      return false;
    }
  }

  // Сохранение изменений в Supabase через RPC save_portfolio_config
  async function pushToSupabase(codeOverride = null) {
    const cfg = getSbConfig();
    const adminCode = codeOverride || sessionStorage.getItem(ADMIN_SESSION_KEY) || String(state.settings.adminPassword || "808");

    dbState = {
      ...dbState,
      status: "syncing",
      message: "Сохранение в Supabase..."
    };
    if (adminModal.classList.contains("open")) renderAdminPanel();

    try {
      const endpoint = `${cfg.url.replace(/\/$/, "")}/rest/v1/rpc/save_portfolio_config`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: sbHeaders(),
        body: JSON.stringify({
          p_code: adminCode,
          p_data: state
        })
      });

      if (!res.ok) {
        const errBody = await res.text();
        if (errBody.includes("Invalid admin password")) {
          dbState = { status: "error", message: "Неверный пароль для записи в БД", updatedAt: dbState.updatedAt };
          showGlobalToast("Ошибка: неверный пароль администратора БД");
        } else if (res.status === 404 || errBody.includes("save_portfolio_config") || errBody.includes("PGRST202")) {
          dbState = {
            status: "setup_required",
            message: "Выполните SQL-скрипт в Supabase (вкладка «База данных»)",
            updatedAt: dbState.updatedAt
          };
          showGlobalToast("Выполните SQL-скрипт в Supabase для активации записи");
        } else {
          dbState = { status: "error", message: `Ошибка сохранения (${res.status})`, updatedAt: dbState.updatedAt };
          showGlobalToast(`Ошибка сохранения в БД (${res.status})`);
        }
        if (adminModal.classList.contains("open")) renderAdminPanel();
        return false;
      }

      const result = await res.json();
      dbState = {
        status: "connected",
        message: "Синхронизировано с Supabase",
        updatedAt: (result && result.updated_at) || new Date().toISOString()
      };
      if (adminModal.classList.contains("open")) renderAdminPanel();
      return true;
    } catch (err) {
      dbState = { status: "error", message: "Ошибка сети при записи в БД", updatedAt: dbState.updatedAt };
      if (adminModal.classList.contains("open")) renderAdminPanel();
      return false;
    }
  }

  async function savePortfolioData(toastLabel = "Сохранено в БД ✓") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    renderAll();
    const ok = await pushToSupabase();
    if (ok && toastLabel) {
      showAdminToast(toastLabel);
    }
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
      color: "#3B82F6"
    };
  }

  function getSortedProjects(list) {
    return [...list].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  }

  let toastTimer = null;
  function showGlobalToast(text) {
    const el = document.getElementById("global-toast");
    if (!el) return;
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove("show");
    }, 3600);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    }
  }

  // ---------------------------------------------------------
  // 1. Theme Switcher
  // ---------------------------------------------------------
  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("karacikov_theme_v9", theme);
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

  setTheme(localStorage.getItem("karacikov_theme_v9") || state.settings.defaultTheme || "dark");

  document.getElementById("theme-toggle").addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    setTheme(cur === "dark" ? "light" : "dark");
  });

  // ---------------------------------------------------------
  // 2. Hero, Profile & Contacts Render
  // ---------------------------------------------------------
  function renderHeroAndProfile() {
    document.title = state.profile.siteTitle || "karacikov — Портфолио";
    document.getElementById("brand-badge-text").textContent = state.profile.badgeText || "K";
    document.getElementById("footer-badge").textContent = state.profile.badgeText || "K";
    document.getElementById("nav-nickname").textContent = state.profile.nickname || "karacikov";
    document.getElementById("hero-status-text").textContent = state.profile.statusPill || "";

    const titleEl = document.getElementById("hero-title");
    titleEl.innerHTML = `${escapeHtml(state.profile.heroHeadlineStart || "")}<span class="gradient-text">${escapeHtml(state.profile.heroHeadlineGradient || "")}</span>${escapeHtml(state.profile.heroHeadlineEnd || "")}`;

    document.getElementById("hero-desc").textContent = state.profile.heroDescription || "";
    document.getElementById("hero-gh-btn").href = state.profile.github || "#";
    document.getElementById("hero-tg-btn").href = state.profile.telegram || "#";
    document.getElementById("footer-copy").textContent = state.settings.footerNote || "© 2026 karacikov";

    const statsEl = document.getElementById("hero-stats");
    statsEl.innerHTML = state.categories.map(cat => {
      const count = state.projects.filter(p => p.type === cat.id).length;
      return `
        <div class="stat-pill">
          <span class="stat-num" style="color:${escapeHtml(cat.color)};">${count}</span>
          <span class="stat-lbl">${escapeHtml(cat.sidebarName)}</span>
        </div>
      `;
    }).join("");

    document.getElementById("about-card").innerHTML = `
      <span class="section-eyebrow">О разработчике</span>
      <h2>${escapeHtml(state.profile.aboutTitle || "О разработчике")}</h2>
      ${(state.profile.aboutParagraphs || []).map(p => `<p>${escapeHtml(p)}</p>`).join("")}
    `;

    document.getElementById("skills-card").innerHTML = `
      <span class="section-eyebrow">Стек и компетенции</span>
      <h3>Что я разрабатываю</h3>
      <ul class="skills-list">
        ${(state.profile.skills || []).map(s => `<li>${escapeHtml(s)}</li>`).join("")}
      </ul>
    `;

    const extraHtml = state.profile.extraContactLabel && state.profile.extraContactUrl
      ? `<a class="contact-card" href="${escapeHtml(state.profile.extraContactUrl)}" target="_blank" rel="noopener noreferrer">
           <strong>${escapeHtml(state.profile.extraContactLabel)} ↗</strong>
           <span>${escapeHtml(state.profile.extraContactUrl.replace(/^https?:\/\//, ""))}</span>
         </a>`
      : "";

    document.getElementById("contacts-links").innerHTML = `
      <a class="contact-card" href="${escapeHtml(state.profile.github)}" target="_blank" rel="noopener noreferrer">
        <strong>GitHub ↗</strong>
        <span>${escapeHtml(state.profile.github.replace(/^https?:\/\//, ""))}</span>
      </a>
      <a class="contact-card" href="${escapeHtml(state.profile.telegram)}" target="_blank" rel="noopener noreferrer">
        <strong>Telegram Бот (Напоминания) ↗</strong>
        <span>${escapeHtml(state.profile.telegram.replace(/^https?:\/\//, ""))}</span>
      </a>
      ${extraHtml}
    `;
  }

  // ---------------------------------------------------------
  // 3. Projects Filter & Cards Grid Render
  // ---------------------------------------------------------
  let currentCategory = "all";
  let currentQuery = "";

  const categoryTabsEl = document.getElementById("category-tabs");
  const projectsGridEl = document.getElementById("projects-grid");
  const searchInputEl = document.getElementById("project-search");

  function renderCategoryTabs() {
    const tabs = [
      { id: "all", label: "Все", color: "#3B82F6", count: state.projects.length },
      ...state.categories.map(c => ({
        id: c.id,
        label: c.sidebarName,
        color: c.color,
        count: state.projects.filter(p => p.type === c.id).length
      }))
    ];

    categoryTabsEl.innerHTML = tabs.map(t => `
      <button class="filter-tab ${currentCategory === t.id ? "active" : ""}" data-cat="${escapeHtml(t.id)}">
        <span class="tab-dot" style="background:${currentCategory === t.id ? "#FFFFFF" : escapeHtml(t.color)};"></span>
        <span>${escapeHtml(t.label)}</span>
        <span class="tab-count">${t.count}</span>
      </button>
    `).join("");

    categoryTabsEl.querySelectorAll(".filter-tab").forEach(btn => {
      btn.addEventListener("click", () => {
        currentCategory = btn.dataset.cat;
        renderCategoryTabs();
        renderProjectsGrid();
      });
    });
  }

  function renderActionControl(project, btnClass) {
    const url = String(project.liveUrl || "").trim();
    const label = escapeHtml(project.primaryBtnText || "Открыть ↗");
    if (url.startsWith("chrome://")) {
      return `<button type="button" class="${btnClass}" data-copy-chrome="${escapeHtml(url)}">${label}</button>`;
    }
    return `<a class="${btnClass}" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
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
        <div class="glass-panel" style="padding:32px; grid-column: 1 / -1; text-align:center; color:var(--text-secondary);">
          По вашему запросу ничего не найдено.
        </div>
      `;
      return;
    }

    projectsGridEl.innerHTML = list.map(project => {
      const cat = getCategoryInfo(project.type);
      const coverSrc = project.previewImage || "images/proj-schedule.png";

      return `
        <article class="project-card">
          <div class="card-cover">
            <img src="${escapeHtml(coverSrc)}" alt="${escapeHtml(project.title)}" loading="lazy" onerror="this.style.opacity='0'" />
            <div class="cover-badges">
              <span class="cover-pill">
                <span class="tab-dot" style="background:${escapeHtml(cat.color)};"></span>
                ${escapeHtml(cat.badgeName)}
              </span>
              ${project.featured ? `<span class="cover-pin">★ Рекомендую</span>` : ""}
            </div>
          </div>

          <div class="card-body">
            <div class="card-head">
              <h3>${escapeHtml(project.title)}</h3>
              ${project.subtitle ? `<span class="card-sub">${escapeHtml(project.subtitle)}</span>` : ""}
            </div>

            <p class="card-desc">${escapeHtml(project.shortDesc)}</p>

            <div class="card-tags">
              ${(project.tags || []).map(tag => `<span class="tag-pill">${escapeHtml(tag)}</span>`).join("")}
            </div>

            <div class="card-actions">
              <button class="btn btn-glass btn-sm" data-open-details="${escapeHtml(project.id)}">Подробнее</button>
              ${renderActionControl(project, "btn btn-primary btn-sm")}
            </div>
          </div>
        </article>
      `;
    }).join("");

    projectsGridEl.querySelectorAll("[data-open-details]").forEach(btn => {
      btn.addEventListener("click", () => openProjectModal(btn.dataset.openDetails));
    });

    projectsGridEl.querySelectorAll("[data-copy-chrome]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const link = btn.dataset.copyChrome;
        await copyText(link);
        showGlobalToast("Ссылка расширения скопирована — вставьте её в адресную строку Chrome");
      });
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
    const coverSrc = project.previewImage || "images/proj-schedule.png";
    const isChromeUrl = String(project.liveUrl || "").startsWith("chrome://");

    const secondaryBtn = project.repoUrl
      ? `<a class="btn btn-glass" href="${escapeHtml(project.repoUrl)}" target="_blank" rel="noopener noreferrer">
           ${escapeHtml(project.secondaryBtnText || "GitHub ↗")}
         </a>`
      : "";

    projectModalContent.innerHTML = `
      <img class="dm-cover" src="${escapeHtml(coverSrc)}" alt="${escapeHtml(project.title)}" onerror="this.style.display='none'" />

      <span class="tag-pill" style="display:inline-flex; align-items:center; gap:6px;">
        <span class="tab-dot" style="background:${escapeHtml(cat.color)};"></span>
        ${escapeHtml(cat.badgeName)}${project.status ? " • " + escapeHtml(project.status) : ""}
      </span>

      <h2 class="dm-title">${escapeHtml(project.title)}</h2>
      <p class="dm-desc">${escapeHtml(project.fullDesc || project.shortDesc)}</p>

      <div class="dm-url-box">${escapeHtml(project.liveUrl)}</div>

      <div class="dm-section-lbl">Основные возможности</div>
      <ul class="dm-features">
        ${(project.features || []).map(f => `<li>${escapeHtml(f)}</li>`).join("")}
      </ul>

      <div class="dm-section-lbl">Технологии</div>
      <div class="card-tags">
        ${(project.tags || []).map(t => `<span class="tag-pill">${escapeHtml(t)}</span>`).join("")}
      </div>

      <div class="dm-actions">
        ${renderActionControl(project, "btn btn-primary")}
        ${isChromeUrl ? `<button type="button" class="btn btn-glass" data-copy-chrome="${escapeHtml(project.liveUrl)}">Скопировать chrome:// ссылку</button>` : ""}
        ${secondaryBtn}
      </div>
    `;

    projectModalContent.querySelectorAll("[data-copy-chrome]").forEach(btn => {
      btn.addEventListener("click", async () => {
        await copyText(btn.dataset.copyChrome);
        showGlobalToast("Ссылка расширения скопирована в буфер обмена ✓");
      });
    });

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
  // 5. Extended Admin Panel + Supabase Sync (Password: 808)
  // ---------------------------------------------------------
  const adminModal = document.getElementById("admin-modal");
  const adminBody = document.getElementById("admin-body");
  const adminHeaderActions = document.getElementById("admin-header-actions");

  let savedSessionCode = sessionStorage.getItem(ADMIN_SESSION_KEY) || "";
  let isAdminUnlocked = Boolean(savedSessionCode);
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
// ДАННЫЕ ПОРТФОЛИО KARACIKOV (Резервная копия из Админ-панели)
// =========================================================

const SUPABASE_CONFIG = ${JSON.stringify(getSbConfig(), null, 2)};

const DEFAULT_SETTINGS = ${JSON.stringify(state.settings, null, 2)};

const DEFAULT_CATEGORIES = ${JSON.stringify(state.categories, null, 2)};

const DEFAULT_PROFILE = ${JSON.stringify(state.profile, null, 2)};

const DEFAULT_PROJECTS = ${JSON.stringify(state.projects, null, 2)};
`;
  }

  async function verifyPasswordWithDb(pass) {
    const cfg = getSbConfig();
    try {
      const endpoint = `${cfg.url.replace(/\/$/, "")}/rest/v1/rpc/verify_portfolio_admin`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: sbHeaders(),
        body: JSON.stringify({ p_code: pass })
      });
      if (res.ok) {
        const valid = await res.json();
        return valid === true;
      }
    } catch {
      // Fallback к локальной проверке, если SQL-функция ещё не создана
    }
    return pass === String(state.settings.adminPassword || "808");
  }

  function renderDbPillHtml() {
    const cls = dbState.status === "connected" ? "ok" : (dbState.status === "setup_required" || dbState.status === "empty" || dbState.status === "error") ? "warn" : "";
    return `
      <span class="db-status-pill ${cls}" title="${escapeHtml(dbState.message)}">
        <span class="db-status-dot"></span>
        <span>${escapeHtml(dbState.message)}</span>
      </span>
    `;
  }

  function renderAdminPanel() {
    if (!isAdminUnlocked) {
      adminHeaderActions.innerHTML = "";
      adminBody.innerHTML = `
        <div class="adm-login">
          <h3>Вход в Админ-панель</h3>
          <p>Введите пароль администратора. Все изменения автоматически сохраняются в общую базу Supabase для всех посетителей.</p>
          <form id="admin-login-form" style="display:flex; flex-direction:column; gap:10px;">
            <input type="password" id="admin-pass-input" class="f-input" placeholder="Пароль..." autocomplete="off" />
            <button type="submit" class="btn btn-primary" id="admin-login-submit">Войти</button>
            <div class="f-err" id="admin-login-error"></div>
          </form>
        </div>
      `;

      const passInput = document.getElementById("admin-pass-input");
      setTimeout(() => passInput && passInput.focus(), 40);

      document.getElementById("admin-login-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("admin-login-submit");
        const val = passInput.value.trim();
        btn.disabled = true;
        btn.textContent = "Проверка...";

        const ok = await verifyPasswordWithDb(val);
        if (ok) {
          isAdminUnlocked = true;
          savedSessionCode = val;
          sessionStorage.setItem(ADMIN_SESSION_KEY, val);
          renderAdminPanel();
        } else {
          btn.disabled = false;
          btn.textContent = "Войти";
          document.getElementById("admin-login-error").textContent = "Неверный пароль";
          passInput.value = "";
          passInput.focus();
        }
      });
      return;
    }

    adminHeaderActions.innerHTML = `
      ${renderDbPillHtml()}
      <button class="btn btn-glass btn-sm" id="admin-logout-btn">Выйти</button>
    `;
    document.getElementById("admin-logout-btn").addEventListener("click", () => {
      isAdminUnlocked = false;
      savedSessionCode = "";
      editingProjectId = null;
      editingCatId = null;
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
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
              status: defaultType === "bot" ? "Telegram Bot" : defaultType === "extension" ? "Manifest V3" : "Web App",
              previewImage: defaultType === "bot" ? "images/proj-bot-news.png" : defaultType === "extension" ? "images/proj-ext-schedule.png" : "images/proj-schedule.png",
              shortDesc: "",
              fullDesc: "",
              features: ["Удобный интерфейс", "Быстрая работа"],
              tags: ["JavaScript"],
              primaryBtnText: defaultType === "bot" ? "Открыть бота ↗" : defaultType === "extension" ? "Скопировать ссылку ↗" : "Открыть сайт ↗",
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
                  <label>Название проекта</label>
                  <input class="f-input" name="title" required value="${escapeHtml(item.title)}" placeholder="Например: Новый сайт" />
                </div>
                <div class="adm-field">
                  <label>Подзаголовок / Ник бота</label>
                  <input class="f-input" name="subtitle" value="${escapeHtml(item.subtitle || "")}" placeholder="GitHub Pages или @bot" />
                </div>
                <div class="adm-field">
                  <label>Статус в окне «Подробнее»</label>
                  <input class="f-input" name="status" value="${escapeHtml(item.status || "")}" placeholder="Web App / Manifest V3 / Telegram Bot" />
                </div>
                <div class="adm-field">
                  <label>Готовая иллюстрация из набора</label>
                  <select class="f-select" id="admin-preset-img">
                    <option value="">— Выбрать готовую картинку —</option>
                    ${COVER_PRESETS.map(cp => `
                      <option value="${cp.value}" ${item.previewImage === cp.value ? "selected" : ""}>${cp.label}</option>
                    `).join("")}
                  </select>
                </div>
                <div class="adm-field">
                  <label>Путь или URL картинки</label>
                  <input class="f-input" name="previewImage" id="admin-img-input" value="${escapeHtml(item.previewImage || "")}" placeholder="images/proj-schedule.png или https://..." />
                </div>
                <div class="adm-field full">
                  <label class="adm-check">
                    <input type="checkbox" name="featured" ${item.featured ? "checked" : ""} />
                    <span>Закрепить проект сверху списка (★ Рекомендую)</span>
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
                  <label>Основные возможности (каждая с новой строки)</label>
                  <textarea class="f-textarea" name="features">${escapeHtml((item.features || []).join("\n"))}</textarea>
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
                  <label>Главная ссылка (URL или chrome://...)</label>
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
                <button type="submit" class="btn btn-primary btn-sm">Сохранить и опубликовать в БД</button>
                <button type="button" class="btn btn-glass btn-sm" id="admin-cancel-project">Отмена</button>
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
          <button class="btn btn-primary btn-sm" id="admin-add-project-btn">+ Добавить проект</button>
        </div>
        ${formHtml}
        <div class="adm-list">
          ${visibleProjects.map(p => {
            const globalIdx = state.projects.indexOf(p);
            const cat = getCategoryInfo(p.type);
            return `
              <div class="adm-row">
                <div class="adm-row-left">
                  <img class="adm-thumb" src="${escapeHtml(p.previewImage || "images/proj-schedule.png")}" alt="" />
                  <div class="adm-row-info">
                    <h4>${p.featured ? "★ " : ""}${escapeHtml(p.title)} <span class="tag-pill" style="margin-left:6px;">${escapeHtml(cat.badgeName)}</span></h4>
                    <p>${escapeHtml(p.liveUrl)}</p>
                  </div>
                </div>
                <div class="adm-row-btns">
                  <button class="btn btn-glass btn-sm" data-move-up="${globalIdx}" ${globalIdx === 0 ? "disabled" : ""}>↑</button>
                  <button class="btn btn-glass btn-sm" data-move-down="${globalIdx}" ${globalIdx === state.projects.length - 1 ? "disabled" : ""}>↓</button>
                  <button class="btn btn-glass btn-sm" data-dup-proj="${escapeHtml(p.id)}">Копия</button>
                  <button class="btn btn-glass btn-sm" data-edit-proj="${escapeHtml(p.id)}">Изменить</button>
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
          ? { id: "cat-" + Date.now(), sidebarName: "", badgeName: "", color: "#3B82F6" }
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
                  <label>Цвет категории (HEX)</label>
                  <input type="color" name="color" value="${escapeHtml(catObj.color)}" style="width:46px; height:36px; border:none; background:transparent; cursor:pointer;" />
                </div>
              </div>
              <div style="display:flex; gap:10px;">
                <button type="submit" class="btn btn-primary btn-sm">Сохранить категорию</button>
                <button type="button" class="btn btn-glass btn-sm" id="admin-cancel-cat">Отмена</button>
              </div>
            </form>
          `;
        }
      }

      tabHtml = `
        <div class="adm-controls">
          <span style="font-size:13px; color:var(--text-secondary);">Управляйте разделами портфолио (Сайты, Расширения, Telegram боты и др.).</span>
          <button class="btn btn-primary btn-sm" id="admin-add-cat-btn">+ Добавить категорию</button>
        </div>
        ${catFormHtml}
        <div class="adm-list">
          ${state.categories.map(c => {
            const cnt = state.projects.filter(p => p.type === c.id).length;
            return `
              <div class="adm-row">
                <div class="adm-row-info">
                  <h4><span class="tab-dot" style="background:${escapeHtml(c.color)}; display:inline-block; margin-right:6px;"></span>${escapeHtml(c.sidebarName)} <span class="tag-pill" style="margin-left:6px;">${escapeHtml(c.badgeName)}</span></h4>
                  <p>Проектов в разделе: ${cnt}</p>
                </div>
                <div class="adm-row-btns">
                  <button class="btn btn-glass btn-sm" data-edit-cat="${escapeHtml(c.id)}">Изменить</button>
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
            <div class="adm-field">
              <label>Заголовок (начало)</label>
              <input class="f-input" name="heroHeadlineStart" value="${escapeHtml(state.profile.heroHeadlineStart || "")}" />
            </div>
            <div class="adm-field">
              <label>Заголовок (градиентный акцент)</label>
              <input class="f-input" name="heroHeadlineGradient" value="${escapeHtml(state.profile.heroHeadlineGradient || "")}" />
            </div>
            <div class="adm-field full">
              <label>Заголовок (окончание)</label>
              <input class="f-input" name="heroHeadlineEnd" value="${escapeHtml(state.profile.heroHeadlineEnd || "")}" />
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
              <label>Доп. контакт — название</label>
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
              <textarea class="f-textarea" style="min-height:90px;" name="aboutParagraphs">${escapeHtml((state.profile.aboutParagraphs || []).join("\n"))}</textarea>
            </div>
            <div class="adm-field full">
              <label>Компетенции и стек (каждый пункт с новой строки)</label>
              <textarea class="f-textarea" style="min-height:90px;" name="skills">${escapeHtml((state.profile.skills || []).join("\n"))}</textarea>
            </div>
          </div>
          <div style="margin-top:4px;">
            <button type="submit" class="btn btn-primary btn-sm">Сохранить профиль в БД</button>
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
                <option value="dark" ${state.settings.defaultTheme === "dark" ? "selected" : ""}>Тёмная (Сапфировая)</option>
                <option value="light" ${state.settings.defaultTheme === "light" ? "selected" : ""}>Светлая (Дневная)</option>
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
            <button type="submit" class="btn btn-primary btn-sm">Применить и сохранить в БД</button>
          </div>
        </form>
      `;
    } else if (adminTab === "database") {
      const cfg = getSbConfig();
      const updatedStr = dbState.updatedAt
        ? new Date(dbState.updatedAt).toLocaleString("ru-RU")
        : "ещё не синхронизировано";

      tabHtml = `
        <div class="adm-box">
          <strong>Синхронизация с базой данных Supabase</strong>
          <p style="font-size:13px; color:var(--text-secondary); line-height:1.5;">
            База данных <code>${escapeHtml(cfg.url)}</code> подключена. Любые изменения в Админ-панели автоматически записываются в таблицу <code>${escapeHtml(cfg.table)}</code>, поэтому все посетители сайта видят одинаковую актуальную информацию.
          </p>
          <div style="font-size:12.5px; color:var(--text-secondary);">
            Статус: <strong>${escapeHtml(dbState.message)}</strong> • Последнее обновление: <strong>${escapeHtml(updatedStr)}</strong>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            <button class="btn btn-primary btn-sm" id="admin-force-push">Загрузить текущее портфолио в БД</button>
            <button class="btn btn-glass btn-sm" id="admin-merge-defaults">Подтянуть новые из projects.js</button>
            <button class="btn btn-glass btn-sm" id="admin-force-pull">Обновить из БД</button>
            <button class="btn btn-glass btn-sm" id="admin-download-js">Скачать резервный projects.js</button>
            <button class="btn btn-danger btn-sm" id="admin-reset-data">Сбросить кэш браузера</button>
          </div>
        </div>

        <div class="adm-box">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
            <strong>SQL-скрипт для первичной настройки таблицы в Supabase</strong>
            <button class="btn btn-glass btn-sm" id="admin-copy-sql">Скопировать SQL</button>
          </div>
          <p style="font-size:12.5px; color:var(--text-secondary);">
            Если вы ещё не создавали таблицу <code>portfolio_config</code> в проекте Supabase, откройте <strong>SQL Editor</strong> в панели Supabase, вставьте этот код и нажмите <strong>Run</strong>.
          </p>
          <textarea class="f-textarea adm-code" readonly id="admin-sql-code">${escapeHtml(SETUP_SQL_TEXT)}</textarea>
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
          <button class="adm-tab ${adminTab === "database" ? "active" : ""}" data-admin-tab="database">База данных</button>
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

    const presetSel = document.getElementById("admin-preset-img");
    if (presetSel) {
      presetSel.addEventListener("change", () => {
        const inp = document.getElementById("admin-img-input");
        if (inp && presetSel.value) inp.value = presetSel.value;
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
      projForm.addEventListener("submit", async (e) => {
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
          status: String(fd.get("status") || "").trim(),
          previewImage: String(fd.get("previewImage") || "images/proj-schedule.png").trim(),
          shortDesc: String(fd.get("shortDesc") || "").trim(),
          fullDesc: String(fd.get("fullDesc") || fd.get("shortDesc") || "").trim(),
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
        await savePortfolioData("Проект сохранён в БД ✓");
      });
    }

    adminBody.querySelectorAll("[data-edit-proj]").forEach(btn => {
      btn.addEventListener("click", () => {
        editingProjectId = btn.dataset.editProj;
        renderAdminPanel();
      });
    });

    adminBody.querySelectorAll("[data-dup-proj]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const orig = state.projects.find(p => p.id === btn.dataset.dupProj);
        if (!orig) return;
        const copy = clone(orig);
        copy.id = "proj-" + Date.now();
        copy.title = orig.title + " (копия)";
        state.projects.unshift(copy);
        await savePortfolioData("Копия сохранена в БД ✓");
      });
    });

    adminBody.querySelectorAll("[data-del-proj]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.delProj;
        const proj = state.projects.find(p => p.id === id);
        if (!proj) return;
        if (confirm(`Удалить проект «${proj.title}»?`)) {
          state.projects = state.projects.filter(p => p.id !== id);
          if (!Array.isArray(state.settings.dismissedDefaultIds)) {
            state.settings.dismissedDefaultIds = [];
          }
          if (!state.settings.dismissedDefaultIds.includes(id)) {
            state.settings.dismissedDefaultIds.push(id);
          }
          if (editingProjectId === id) editingProjectId = null;
          await savePortfolioData("Проект удалён из БД");
        }
      });
    });

    adminBody.querySelectorAll("[data-move-up]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.dataset.moveUp);
        if (idx > 0) {
          [state.projects[idx - 1], state.projects[idx]] = [state.projects[idx], state.projects[idx - 1]];
          await savePortfolioData("Порядок обновлён ✓");
        }
      });
    });

    adminBody.querySelectorAll("[data-move-down]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.dataset.moveDown);
        if (idx < state.projects.length - 1) {
          [state.projects[idx], state.projects[idx + 1]] = [state.projects[idx + 1], state.projects[idx]];
          await savePortfolioData("Порядок обновлён ✓");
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
      catForm.addEventListener("submit", async (e) => {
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
        await savePortfolioData("Категория сохранена в БД ✓");
      });
    }

    adminBody.querySelectorAll("[data-edit-cat]").forEach(btn => {
      btn.addEventListener("click", () => {
        editingCatId = btn.dataset.editCat;
        renderAdminPanel();
      });
    });

    adminBody.querySelectorAll("[data-del-cat]").forEach(btn => {
      btn.addEventListener("click", async () => {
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
          await savePortfolioData("Категория удалена из БД");
        }
      });
    });

    const profileForm = document.getElementById("admin-profile-form");
    if (profileForm) {
      profileForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(profileForm);
        state.profile = {
          siteTitle: String(fd.get("siteTitle") || "").trim(),
          badgeText: String(fd.get("badgeText") || "K").trim() || "K",
          nickname: String(fd.get("nickname") || "karacikov").trim(),
          statusPill: String(fd.get("statusPill") || "").trim(),
          heroHeadlineStart: String(fd.get("heroHeadlineStart") || "").trim(),
          heroHeadlineGradient: String(fd.get("heroHeadlineGradient") || "").trim(),
          heroHeadlineEnd: String(fd.get("heroHeadlineEnd") || "").trim(),
          heroDescription: String(fd.get("heroDescription") || "").trim(),
          github: String(fd.get("github") || "").trim(),
          telegram: String(fd.get("telegram") || "").trim(),
          extraContactLabel: String(fd.get("extraContactLabel") || "").trim(),
          extraContactUrl: String(fd.get("extraContactUrl") || "").trim(),
          aboutTitle: String(fd.get("aboutTitle") || "").trim(),
          aboutParagraphs: String(fd.get("aboutParagraphs") || "").split("\n").map(s => s.trim()).filter(Boolean),
          skills: String(fd.get("skills") || "").split("\n").map(s => s.trim()).filter(Boolean)
        };
        await savePortfolioData("Профиль сохранён в БД ✓");
      });
    }

    const sysForm = document.getElementById("admin-system-form");
    if (sysForm) {
      sysForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(sysForm);
        const newPass = String(fd.get("adminPassword") || "808").trim() || "808";
        state.settings = {
          ...state.settings,
          defaultTheme: fd.get("defaultTheme") === "light" ? "light" : "dark",
          adminPassword: newPass,
          footerNote: String(fd.get("footerNote") || "").trim()
        };
        setTheme(state.settings.defaultTheme);
        const ok = await pushToSupabase(savedSessionCode);
        if (ok) {
          savedSessionCode = newPass;
          sessionStorage.setItem(ADMIN_SESSION_KEY, newPass);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          renderAll();
          showAdminToast("Настройки сохранены в БД ✓");
        }
      });
    }

    const forcePushBtn = document.getElementById("admin-force-push");
    if (forcePushBtn) {
      forcePushBtn.addEventListener("click", async () => {
        const ok = await pushToSupabase();
        if (ok) showAdminToast("Все данные загружены в Supabase ✓");
      });
    }


    const mergeDefaultsBtn = document.getElementById("admin-merge-defaults");
    if (mergeDefaultsBtn) {
      mergeDefaultsBtn.addEventListener("click", async () => {
        const existingIds = new Set(state.projects.map(p => p.id));
        const existingUrls = new Set(state.projects.map(p => String(p.liveUrl || "").trim()));
        const toAdd = DEFAULT_PROJECTS.filter(
          dp => !existingIds.has(dp.id) && !existingUrls.has(String(dp.liveUrl || "").trim())
        );
        if (toAdd.length === 0) {
          showAdminToast("Все проекты из projects.js уже есть в базе ✓");
          return;
        }
        state.projects = [...clone(toAdd), ...state.projects];
        await savePortfolioData(`Добавлено новых проектов: ${toAdd.length} ✓`);
      });
    }

    const forcePullBtn = document.getElementById("admin-force-pull");
    if (forcePullBtn) {
      forcePullBtn.addEventListener("click", async () => {
        const ok = await fetchFromSupabase(false);
        if (ok) showAdminToast("Данные получены из Supabase ✓");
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
        showAdminToast("Резервный projects.js скачан ✓");
      });
    }

    const copySqlBtn = document.getElementById("admin-copy-sql");
    if (copySqlBtn) {
      copySqlBtn.addEventListener("click", async () => {
        const ok = await copyText(SETUP_SQL_TEXT);
        if (ok) showAdminToast("SQL-скрипт скопирован ✓");
      });
    }

    const resetBtn = document.getElementById("admin-reset-data");
    if (resetBtn) {
      resetBtn.addEventListener("click", async () => {
        if (confirm("Очистить локальный кэш и загрузить актуальную версию из базы данных?")) {
          localStorage.removeItem(STORAGE_KEY);
          state = mergeWithDefaults(null);
          renderAll();
          await fetchFromSupabase(false);
        }
      });
    }
  }

  function renderAll() {
    renderHeroAndProfile();
    renderCategoryTabs();
    renderProjectsGrid();
  }

  // Первичный рендер + загрузка актуальных данных из Supabase
  renderAll();
  fetchFromSupabase(true);

  // Автообновление при возвращении на вкладку
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      fetchFromSupabase(true);
    }
  });
});
