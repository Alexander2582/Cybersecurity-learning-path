/**
 * БОЕВОЙ ПРОЕКТ — PulseDesk (цельное уязвимое веб-приложение).
 */

const { OPEN_ACCESS } = require("./lab-config");

const BATTLE_PASSWORD = "xssbattle77";
const BATTLE_COOKIE = "battleauth";

/** Временно скрыть дату/время в UI (вернуть: false) */
const HIDE_TIMESTAMPS = true;

const DEFAULT_WALL = [
  {
    author: "HR PulseDesk",
    body: "Добро пожаловать! Корпоративный портал для задач, почты и командной работы.",
  },
];
const DEFAULT_TICKETS = [
  {
    id: 1001,
    subject: "Доступ к аналитике Q4",
    body: "Нужна роль <code>analyst</code> для раздела отчётов.",
    status: "open",
  },
];

function feedTimeSuffix(at, esc, fallback = "") {
  if (HIDE_TIMESTAMPS) return "";
  const t = (at || fallback || "").trim();
  return t ? `<span> · ${esc(t)}</span>` : "";
}

function timelineTimeSuffix(at, esc) {
  if (HIDE_TIMESTAMPS || !(at || "").trim()) return "";
  return ` <em style="color:#a1a1aa">${esc(at)}</em>`;
}

let wallPosts = DEFAULT_WALL.map((x) => ({ ...x }));
let tickets = DEFAULT_TICKETS.map((x) => ({ ...x }));
let nextTicketId = 1002;

const profiles = new Map();
const DEFAULT_PROFILE = {
  nickname: "Алексей К.",
  motto: "Фокус на результат",
  department: "Информационная безопасность",
  email: "alexey.k@pulse.local",
  role: "Security Specialist",
  employeeId: "PD-2847",
};

function getCookie(req, name) {
  const raw = req.headers.cookie || "";
  for (const part of raw.split(";")) {
    const s = part.trim();
    const eq = s.indexOf("=");
    if (eq === -1) continue;
    if (s.slice(0, eq) === name) return decodeURIComponent(s.slice(eq + 1));
  }
  return null;
}

function setBattleAuth(res) {
  res.append("Set-Cookie", `${BATTLE_COOKIE}=1; Path=/battle; HttpOnly; SameSite=Lax`);
}

function clearBattleAuth(res) {
  res.append("Set-Cookie", `${BATTLE_COOKIE}=; Path=/battle; Max-Age=0; HttpOnly`);
}

function isBattleAuthed(req) {
  return getCookie(req, BATTLE_COOKIE) === "1";
}

function getProfile() {
  if (!profiles.has("default")) profiles.set("default", { ...DEFAULT_PROFILE });
  return profiles.get("default");
}

function resetBattleData() {
  wallPosts = DEFAULT_WALL.map((x) => ({ ...x }));
  tickets = DEFAULT_TICKETS.map((x) => ({ ...x }));
  nextTicketId = 1002;
  profiles.clear();
}

function initials(name) {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name).slice(0, 2).toUpperCase();
}

const NAV = [
  { group: "Рабочее место", items: [
    { id: "home", href: "/battle", label: "Обзор", icon: "◉" },
    { id: "mail", href: "/battle/mail", label: "Почта", icon: "✉" },
    { id: "search", href: "/battle/search", label: "База знаний", icon: "⌕" },
  ]},
  { group: "Команда", items: [
    { id: "team", href: "/battle/team", label: "Лента команды", icon: "◎" },
    { id: "support", href: "/battle/support", label: "Service Desk", icon: "⚙" },
  ]},
  { group: "Личное", items: [
    { id: "notes", href: "/battle/notes", label: "Блокнот", icon: "📝" },
    { id: "account", href: "/battle/account", label: "Личный кабинет", icon: "👤" },
  ]},
  { group: "Система", items: [
    { id: "integrations", href: "/battle/integrations", label: "Интеграции", icon: "⇄" },
  ]},
];

function renderSidebar(active, esc, profile) {
  const nav = NAV.map(
    (g) => `
      <div class="pd-nav__group">
        <span class="pd-nav__label">${g.group}</span>
        ${g.items
          .map(
            (i) =>
              `<a href="${i.href}" class="pd-nav__link${i.id === active ? " pd-nav__link--active" : ""}">
                <span class="pd-nav__icon">${i.icon}</span>
                <span>${i.label}</span>
              </a>`
          )
          .join("")}
      </div>`
  ).join("");

  return `
    <aside class="pd-sidebar">
      <a href="/battle" class="pd-sidebar__brand">
        <span class="pd-sidebar__mark">PD</span>
        <span>
          <span class="pd-sidebar__name">PulseDesk</span>
          <span class="pd-sidebar__tag">Enterprise · учебный стенд</span>
        </span>
      </a>
      <nav class="pd-nav" aria-label="Навигация">${nav}</nav>
      <div class="pd-sidebar__user">
        <a href="/battle/account" class="pd-usercard" title="${profile.nickname}">
          <span class="pd-usercard__avatar">${esc(initials(profile.nickname))}</span>
          <span class="pd-usercard__meta">
            <span class="pd-usercard__name">${esc(profile.nickname)}</span>
            <span class="pd-usercard__role">${esc(profile.role)}</span>
          </span>
        </a>
        <form method="POST" action="/battle/logout">
          <button type="submit" class="pd-sidebar__exit">Выйти из портала</button>
        </form>
      </div>
    </aside>`;
}

function renderBattleShell({ active, pageTitle, breadcrumb, content, esc }) {
  const profile = getProfile();
  const crumbs = breadcrumb || `<a href="/battle">Обзор</a> / ${esc(pageTitle)}`;

  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(pageTitle)} — PulseDesk</title>
  <link rel="stylesheet" href="/style.css">
  <link rel="stylesheet" href="/battle.css">
</head>
<body class="battle-body">
  <div class="pd-app">
    ${renderSidebar(active, esc, profile)}
    <div class="pd-shell">
      <header class="pd-header">
        <form class="pd-header__search" method="GET" action="/battle/search">
          <input type="search" name="q" placeholder="Поиск в базе знаний…" maxlength="300" aria-label="Поиск">
          <button type="submit">Найти</button>
        </form>
        <div class="pd-header__actions">
          <span class="pd-header__badge" title="Уведомления">🔔<span>2</span></span>
          <a href="/" class="pd-header__lab">← XSS Lab</a>
        </div>
      </header>
      <main class="pd-main">
        <p class="pd-breadcrumb">${crumbs}</p>
        <h1 class="pd-title">${esc(pageTitle)}</h1>
        ${content}
      </main>
    </div>
  </div>
</body>
</html>`;
}

function renderLoginPage(err) {
  const errHtml = err ? '<p class="practice-login__err">Неверный пароль</p>' : "";
  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Вход — PulseDesk</title>
  <link rel="stylesheet" href="/style.css">
  <link rel="stylesheet" href="/battle.css">
</head>
<body class="battle-body">
  <div class="pd-login-wrap">
    <section class="pd-login-brand">
      <h1>PulseDesk</h1>
      <p>Корпоративный портал: почта, заявки, лента команды и личный кабинет. Учебный стенд для поиска XSS — без отдельных «лаб», как на реальном пентесте.</p>
      <p style="margin-top:2rem;font-size:0.85rem;opacity:0.6"><a href="/" style="color:#fff">← Вернуться в XSS Lab</a></p>
    </section>
    <section class="pd-login-form">
      <div class="pd-login-form__inner">
        <h2>Вход в систему</h2>
        <p class="subtitle">Корпоративный аккаунт PulseDesk</p>
        ${errHtml}
        <form method="POST" action="/battle/login" class="pd-form">
          <label>Корпоративный пароль
            <input type="password" name="password" autocomplete="current-password" required>
          </label>
          <button type="submit" class="pd-btn pd-btn--primary" style="width:100%">Войти</button>
        </form>
      </div>
    </section>
  </div>
</body>
</html>`;
}

function mountBattle(app, { escapeHtml }) {
  const esc = escapeHtml;

  app.get("/battle/health", (req, res) => {
    res.json({ ok: true, app: "PulseDesk" });
  });

  function gate(req, res, next) {
    if (OPEN_ACCESS || isBattleAuthed(req)) return next();
    res.redirect("/battle/login");
  }

  function send(active, pageTitle, breadcrumb, content) {
    return (req, res) => {
      res.send(renderBattleShell({ active, pageTitle, breadcrumb, content, esc }));
    };
  }

  // Старые URL → новые
  app.get("/battle/profile", gate, (req, res) => res.redirect("/battle/account" + (req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "")));
  app.get("/battle/wall", gate, (req, res) => res.redirect("/battle/team"));
  app.get("/battle/inbox", gate, (req, res) => {
    const q = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
    res.redirect("/battle/mail" + q);
  });
  app.get("/battle/go", gate, (req, res) => {
    const q = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
    res.redirect("/battle/integrations" + q.replace(/^(\?to=)/, "?url="));
  });

  app.get("/battle/login", (req, res) => {
    if (OPEN_ACCESS || isBattleAuthed(req)) return res.redirect("/battle");
    res.send(renderLoginPage(req.query.err));
  });

  app.post("/battle/login", (req, res) => {
    if ((req.body.password || "") === BATTLE_PASSWORD) {
      setBattleAuth(res);
      return res.redirect("/battle");
    }
    res.redirect("/battle/login?err=1");
  });

  app.post("/battle/logout", (req, res) => {
    clearBattleAuth(res);
    res.redirect("/battle/login");
  });

  app.post("/battle/reset", gate, (req, res) => {
    resetBattleData();
    res.redirect("/battle?msg=" + encodeURIComponent("Данные портала сброшены"));
  });

  // ——— Обзор (личный кабинет / dashboard) ———
  app.get("/battle", gate, (req, res) => {
    const msg = (req.query.msg || "").trim().slice(0, 200);
    const flash = msg ? `<div class="pd-flash">${msg}</div>` : "";
    const profile = getProfile();
    const openTickets = tickets.filter((t) => t.status === "open").length;

    const wallPreview = wallPosts
      .slice(-4)
      .reverse()
      .map(
        (p) =>
          `<li>
            <span class="pd-timeline__dot"></span>
            <span><strong>${esc(p.author)}</strong> — <span class="pd-feed-snippet">${p.body}</span>${timelineTimeSuffix(p.at, esc)}</span>
          </li>`
      )
      .join("");

    res.send(
      renderBattleShell({
        active: "home",
        pageTitle: "Обзор",
        breadcrumb: "Рабочее место",
        esc,
        content: `
          ${flash}
          <div class="pd-grid pd-grid--4" style="margin-bottom:1.25rem">
            <div class="pd-stat">
              <span class="pd-stat__label">Открытые заявки</span>
              <div class="pd-stat__value">${openTickets}</div>
              <span class="pd-stat__hint"><a href="/battle/support">Service Desk →</a></span>
            </div>
            <div class="pd-stat">
              <span class="pd-stat__label">Непрочитанная почта</span>
              <div class="pd-stat__value">2</div>
              <span class="pd-stat__hint"><a href="/battle/mail">Открыть почту →</a></span>
            </div>
            <div class="pd-stat">
              <span class="pd-stat__label">Записей в ленте</span>
              <div class="pd-stat__value">${wallPosts.length}</div>
              <span class="pd-stat__hint"><a href="/battle/team">Лента команды →</a></span>
            </div>
            <div class="pd-stat">
              <span class="pd-stat__label">Табельный №</span>
              <div class="pd-stat__value" style="font-size:1.1rem">${esc(profile.employeeId)}</div>
              <span class="pd-stat__hint">${esc(profile.department)}</span>
            </div>
          </div>
          <div class="pd-grid pd-grid--2">
            <div class="pd-card">
              <div class="pd-card__head"><h2>Добро пожаловать, ${esc(profile.nickname.split(" ")[0] || profile.nickname)}</h2></div>
              <div class="pd-card__body">
                <p style="margin:0 0 1rem;color:#52525b">${esc(profile.motto)}</p>
                <div class="pd-quick">
                  <a href="/battle/mail">Почта</a>
                  <a href="/battle/support">Новая заявка</a>
                  <a href="/battle/team">Лента</a>
                  <a href="/battle/account">Профиль</a>
                </div>
              </div>
            </div>
            <div class="pd-card">
              <div class="pd-card__head"><h2>Последняя активность</h2></div>
              <div class="pd-card__body pd-card__body--flush">
                <ul class="pd-timeline" style="padding:0 1.25rem 1rem">${wallPreview || '<li class="pd-empty">Нет событий</li>'}</ul>
              </div>
            </div>
          </div>
          <div class="pd-card" style="margin-top:1.25rem">
            <div class="pd-card__head">
              <h2>Администрирование стенда</h2>
            </div>
            <div class="pd-card__body">
              <form method="POST" action="/battle/reset" onsubmit="return confirm('Сбросить все данные PulseDesk?')">
                <button type="submit" class="pd-btn pd-btn--danger">Сбросить данные приложения</button>
              </form>
            </div>
          </div>`,
      })
    );
  });

  // ——— Поиск (reflected q) ———
  app.get("/battle/search", gate, (req, res) => {
    const q = (req.query.q || "").trim().slice(0, 300);
    const results = q
      ? `<div class="pd-search-results">
          <p style="margin:0 0 0.75rem;color:#71717a">Найдено по запросу:</p>
          <div class="pd-search-hit battle-search-results">${q}</div>
          <p style="margin-top:1rem;font-size:0.85rem;color:#a1a1aa">Статьи: «Политика VPN», «Онбординг», «Инцидент-менеджмент» (демо)</p>
        </div>`
      : "";
    res.send(
      renderBattleShell({
        active: "search",
        pageTitle: "База знаний",
        breadcrumb: '<a href="/battle">Обзор</a> / Поиск',
        esc,
        content: `
          <div class="pd-card">
            <div class="pd-search-hero">
              <h2>Чем можем помочь?</h2>
              <p style="color:#71717a;margin:0 0 1.25rem">Документация, регламенты и FAQ компании</p>
              <form method="GET" action="/battle/search" class="pd-form" style="max-width:520px;margin:0 auto">
                <input type="search" name="q" value="${esc(q)}" maxlength="300" placeholder="VPN, отпуск, доступы…" style="font-size:1rem;padding:0.75rem">
                <button type="submit" class="pd-btn pd-btn--primary" style="margin-top:0.75rem;width:100%">Искать</button>
              </form>
            </div>
            ${results}
          </div>`,
      })
    );
  });

  // ——— Лента команды (stored wall) ———
  app.get("/battle/team", gate, (req, res) => {
    const list = wallPosts
      .slice()
      .reverse()
      .map(
        (p) =>
          `<article class="pd-feed-item">
            <div class="pd-feed-item__meta">
              <span class="pd-feed-item__avatar">${esc(initials(p.author))}</span>
              <strong>${esc(p.author)}</strong>${feedTimeSuffix(p.at, esc, "недавно")}
            </div>
            <div class="pd-feed-item__content battle-card__body">${p.body}</div>
          </article>`
      )
      .join("");

    res.send(
      renderBattleShell({
        active: "team",
        pageTitle: "Лента команды",
        breadcrumb: '<a href="/battle">Обзор</a> / Команда',
        esc,
        content: `
          <div class="pd-card">
            <div class="pd-compose">
              <form method="POST" action="/battle/team/post" class="pd-form">
                <label style="margin-bottom:0.5rem">Поделиться с командой
                  <textarea name="body" rows="3" maxlength="1200" required placeholder="Новость, идея, вопрос…"></textarea>
                </label>
                <div style="display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap">
                  <label style="margin:0;flex:1;min-width:140px">От имени
                    <input type="text" name="author" value="${esc(getProfile().nickname)}" maxlength="60">
                  </label>
                  <button type="submit" class="pd-btn pd-btn--primary" style="align-self:flex-end">Опубликовать</button>
                </div>
              </form>
            </div>
            <div class="pd-card__body--flush">${list || '<p class="pd-empty">Лента пуста</p>'}</div>
          </div>`,
      })
    );
  });

  app.post("/battle/team/post", gate, (req, res) => {
    const author = (req.body.author || "Аноним").trim().slice(0, 60);
    const body = (req.body.body || "").trim().slice(0, 1200);
    if (body) {
      wallPosts.push(
        HIDE_TIMESTAMPS
          ? { author, body }
          : {
              author,
              body,
              at: new Date().toLocaleString("ru-RU", {
                hour: "2-digit",
                minute: "2-digit",
                day: "numeric",
                month: "short",
              }),
            }
      );
    }
    res.redirect("/battle/team");
  });

  app.post("/battle/wall/post", gate, (req, res) => res.redirect(307, "/battle/team/post"));

  // ——— Service Desk (stored tickets) ———
  app.get("/battle/support", gate, (req, res) => {
    const list = tickets
      .slice()
      .reverse()
      .map(
        (t) =>
          `<article class="pd-feed-item">
            <div class="pd-feed-item__meta">
              <span class="pd-tag pd-tag--${t.status === "open" ? "open" : "done"}">#${t.id}</span>
              <strong>${esc(t.subject)}</strong>${feedTimeSuffix(t.at, esc)}
            </div>
            <div class="pd-feed-item__content battle-card__body">${t.body}</div>
          </article>`
      )
      .join("");

    res.send(
      renderBattleShell({
        active: "support",
        pageTitle: "Service Desk",
        breadcrumb: '<a href="/battle">Обзор</a> / Заявки',
        esc,
        content: `
          <div class="pd-grid pd-grid--2" style="margin-bottom:1.25rem">
            <div class="pd-card">
              <div class="pd-card__head"><h3>Новая заявка</h3></div>
              <div class="pd-card__body">
                <form method="POST" action="/battle/support/new" class="pd-form">
                  <label>Тема <input type="text" name="subject" maxlength="120" required placeholder="Кратко о проблеме"></label>
                  <label>Описание <textarea name="body" rows="5" maxlength="2000" required placeholder="Шаги, скриншоты, срочность…"></textarea></label>
                  <button type="submit" class="pd-btn pd-btn--primary">Отправить в IT</button>
                </form>
              </div>
            </div>
            <div class="pd-card">
              <div class="pd-card__head"><h3>Мои заявки</h3><span class="pd-tag">${tickets.length}</span></div>
              <div class="pd-card__body pd-card__body--flush">${list || '<p class="pd-empty">Заявок нет</p>'}</div>
            </div>
          </div>`,
      })
    );
  });

  app.post("/battle/support/new", gate, (req, res) => {
    const subject = (req.body.subject || "").trim().slice(0, 120);
    const body = (req.body.body || "").trim().slice(0, 2000);
    if (subject && body) {
      tickets.push(
        HIDE_TIMESTAMPS
          ? { id: nextTicketId++, subject, body, status: "open" }
          : { id: nextTicketId++, subject, body, status: "open", at: "Только что" }
      );
    }
    res.redirect("/battle/support");
  });

  // ——— Личный кабинет ———
  app.get("/battle/account", gate, (req, res) => {
    const profile = getProfile();
    const mottoPreview = (req.query.motto || "").trim().slice(0, 200);
    const previewBlock = mottoPreview
      ? `<div class="pd-preview-box"><span style="font-size:0.8rem;color:#71717a">Предпросмотр девиза:</span><div class="battle-preview" style="margin-top:0.5rem">${mottoPreview}</div></div>`
      : "";

    res.send(
      renderBattleShell({
        active: "account",
        pageTitle: "Личный кабинет",
        breadcrumb: '<a href="/battle">Обзор</a> / Профиль',
        esc,
        content: `
          <div class="pd-account">
            <div class="pd-card pd-profile-card">
              <div class="pd-profile-card__avatar">${esc(initials(profile.nickname))}</div>
              <p class="pd-chip" title="${profile.nickname}">${esc(profile.nickname)}</p>
              <p style="margin:0.5rem 0 0;font-size:0.88rem;color:#71717a">${esc(profile.role)}</p>
              <p style="margin:0.25rem 0;font-size:0.82rem;color:#a1a1aa">${esc(profile.employeeId)}</p>
              <hr style="border:none;border-top:1px solid #e4e4e7;margin:1.25rem 0">
              <p style="margin:0;font-size:0.9rem"><strong>Отдел:</strong> ${esc(profile.department)}</p>
              <p style="margin:0.5rem 0 0;font-size:0.9rem"><strong>Email:</strong> ${esc(profile.email)}</p>
            </div>
            <div>
              <div class="pd-card" style="margin-bottom:1.25rem">
                <div class="pd-card__head"><h3>Настройки профиля</h3></div>
                <div class="pd-card__body">
                  <form method="POST" action="/battle/account/save" class="pd-form">
                    <label>Отображаемое имя
                      <input type="text" name="nickname" value="${esc(profile.nickname)}" maxlength="200">
                    </label>
                    <label>Девиз
                      <input type="text" name="motto" value="${esc(profile.motto)}" maxlength="200">
                    </label>
                    <label>Отдел
                      <input type="text" name="department" value="${esc(profile.department)}" maxlength="80">
                    </label>
                    <label>Рабочая почта
                      <input type="email" name="email" value="${esc(profile.email)}" maxlength="120">
                    </label>
                    <button type="submit" class="pd-btn pd-btn--primary">Сохранить изменения</button>
                  </form>
                </div>
              </div>
              <div class="pd-card">
                <div class="pd-card__head"><h3>Предпросмотр девиза</h3></div>
                <div class="pd-card__body">
                  <form method="GET" action="/battle/account" class="pd-form">
                    <label>Текст для предпросмотра
                      <input type="text" name="motto" placeholder="Как увидят коллеги" maxlength="200">
                    </label>
                    <button type="submit" class="pd-btn pd-btn--ghost">Обновить предпросмотр</button>
                  </form>
                  ${previewBlock}
                </div>
              </div>
            </div>
          </div>`,
      })
    );
  });

  app.post("/battle/account/save", gate, (req, res) => {
    const p = getProfile();
    p.nickname = (req.body.nickname || p.nickname).trim().slice(0, 200);
    p.motto = (req.body.motto || p.motto).trim().slice(0, 200);
    p.department = (req.body.department || p.department).trim().slice(0, 80);
    p.email = (req.body.email || p.email).trim().slice(0, 120);
    res.redirect("/battle/account?saved=1");
  });

  app.post("/battle/profile/save", gate, (req, res) => res.redirect(307, "/battle/account/save"));

  // ——— Почта (DOM label) ———
  app.get("/battle/mail", gate, (req, res) => {
    const seed = [
      { from: "security@pulse.local", subject: "Обновление политики MFA", unread: true, body: "С 1 числа вход только с вторым фактором." },
      { from: "hr@pulse.local", subject: "Опрос вовлечённости", unread: true, body: "Пройдите короткий опрос до пятницы." },
      { from: "boss@pulse.local", subject: "Созвон 15:00", unread: false, body: "Повестка: релиз портала и отчёт по рискам." },
    ];
    const list = seed
      .map(
        (m, i) =>
          `<li class="pd-mail-item${m.unread ? " pd-mail-item--unread" : ""}" data-idx="${i}">
            <div class="pd-mail-item__from">${esc(m.from)}</div>
            <div class="pd-mail-item__subj">${esc(m.subject)}</div>
          </li>`
      )
      .join("");

    res.send(
      renderBattleShell({
        active: "mail",
        pageTitle: "Почта",
        breadcrumb: '<a href="/battle">Обзор</a> / Почта',
        esc,
        content: `
          <div class="pd-card">
            <div class="pd-mail-filter">
              <form id="battle-inbox-form" class="pd-form" style="display:flex;gap:0.75rem;align-items:flex-end;flex-wrap:wrap;margin:0">
                <label style="flex:1;margin:0">Подсветка важных писем
                  <input type="text" id="battle-inbox-in" maxlength="200" placeholder="Метка фильтра">
                </label>
                <button type="submit" class="pd-btn pd-btn--primary">Применить</button>
              </form>
              <div id="battle-inbox-banner" class="pd-flash" style="margin:0.75rem 0 0;background:#fafafa;border-style:solid">—</div>
            </div>
            <div class="pd-mail-layout">
              <ul class="pd-mail-list">${list}</ul>
              <div class="pd-mail-read">
                <h3 style="margin-top:0">Обновление политики MFA</h3>
                <p style="color:#71717a;font-size:0.85rem">security@pulse.local</p>
                <p>С 1 числа вход в корпоративные системы только с MFA. Исключения — через Service Desk.</p>
              </div>
            </div>
          </div>
          <script>
          (function () {
            var form = document.getElementById("battle-inbox-form");
            var input = document.getElementById("battle-inbox-in");
            var banner = document.getElementById("battle-inbox-banner");
            function render(v) {
              if (!v) { banner.textContent = "Фильтр не задан — показаны все письма"; return; }
              banner.innerHTML = "Активный фильтр: <strong>" + v + "</strong>";
            }
            window.__battleInboxRender = function () {
              var s = new URLSearchParams(location.search).get("label") || "";
              input.value = s;
              render(s);
            };
            window.__battleInboxRender();
            form.addEventListener("submit", function (e) {
              e.preventDefault();
              location.search = "?label=" + encodeURIComponent(input.value);
              render(input.value);
            });
          })();
          </script>`,
      })
    );
  });

  // ——— Блокнот (DOM hash) ———
  app.get("/battle/notes", gate, (req, res) => {
    res.send(
      renderBattleShell({
        active: "notes",
        pageTitle: "Блокнот",
        breadcrumb: '<a href="/battle">Обзор</a> / Заметки',
        esc,
        content: `
          <div class="pd-card">
            <div class="pd-notes-layout">
              <div class="pd-notes-list">
                <p style="font-size:0.75rem;color:#71717a;margin:0 0 0.75rem">СИНХРОНИЗАЦИЯ</p>
                <p style="font-size:0.85rem;margin:0">Заметки хранятся в <code>#note=</code> URL. Сервер их не видит.</p>
              </div>
              <div class="pd-notes-editor">
                <form id="battle-notes-form" class="pd-form">
                  <label>Текущая заметка
                    <textarea id="battle-notes-in" rows="6" maxlength="500" placeholder="Мысли, чеклист, payload…"></textarea>
                  </label>
                  <button type="submit" class="pd-btn pd-btn--primary">Сохранить в ссылку</button>
                </form>
                <div class="pd-note-preview">
                  <span style="font-size:0.75rem;color:#92400e;font-weight:600">ПРЕДПРОСМОТР</span>
                  <div id="battle-notes-out" style="margin-top:0.5rem">—</div>
                </div>
              </div>
            </div>
          </div>
          <script>
          (function () {
            var form = document.getElementById("battle-notes-form");
            var input = document.getElementById("battle-notes-in");
            var out = document.getElementById("battle-notes-out");
            function read() {
              var h = location.hash.replace(/^#/, "");
              if (!h.startsWith("note=")) return "";
              var raw = h.slice(5);
              try { return decodeURIComponent(raw); } catch (e) { return raw; }
            }
            function render(v) {
              if (!v) { out.textContent = "Заметка пуста"; return; }
              out.innerHTML = v;
            }
            window.__battleNotesRender = function () { input.value = read(); render(input.value); };
            window.__battleNotesRender();
            form.addEventListener("submit", function (e) {
              e.preventDefault();
              location.hash = "note=" + encodeURIComponent(input.value);
              render(input.value);
            });
          })();
          </script>`,
      })
    );
  });

  // ——— Интеграции (reflected url in href) ———
  app.get("/battle/integrations", gate, (req, res) => {
    const url = (req.query.url || req.query.to || "").trim().slice(0, 500);
    res.send(
      renderBattleShell({
        active: "integrations",
        pageTitle: "Интеграции",
        breadcrumb: '<a href="/battle">Обзор</a> / Партнёры',
        esc,
        content: `
          <div class="pd-integration-card">
            <span class="pd-integration-card__icon">🔗</span>
            <div>
              <h3 style="margin:0 0 0.35rem">Проверка redirect URI</h3>
              <p style="margin:0;color:#52525b;font-size:0.9rem">Партнёрские OAuth-редиректы проходят валидацию перед добавлением в белый список.</p>
            </div>
          </div>
          <div class="pd-card">
            <div class="pd-card__head"><h3>Тест ссылки партнёра</h3></div>
            <div class="pd-card__body">
              <form method="GET" action="/battle/integrations" class="pd-form">
                <label>Redirect URL
                  <input type="text" name="url" value="${esc(url)}" maxlength="500" placeholder="https://partner.example/callback">
                </label>
                <button type="submit" class="pd-btn pd-btn--primary">Проверить</button>
              </form>
              ${url ? `<p style="margin-top:1.25rem">Результат: <a href="${url}" class="pd-btn pd-btn--ghost" style="display:inline-flex">Перейти по ссылке партнёра →</a></p>` : '<p class="pd-empty" style="padding:1rem 0">Укажите URL для проверки</p>'}
            </div>
          </div>`,
      })
    );
  });
}

module.exports = { mountBattle, BATTLE_PASSWORD, resetBattleData };
