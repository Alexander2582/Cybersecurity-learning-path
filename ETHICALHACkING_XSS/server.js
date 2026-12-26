/**
 * Учебный сервер: Stored / Reflected / DOM XSS (намеренно уязвимый).
 * Запускайте только локально.
 */

const express = require("express");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT) || 3847;

const MAIN_NAV = [
  { href: "/", id: "home", label: "XSS" },
  { href: "/other", id: "other", label: "Остальное" },
  { href: "/demo/reflected-vs-dom", id: "demo-ref-vs-dom", label: "Демо" },
];

const OTHER_CATALOG = [
  {
    group: "BOLA",
    note: "Broken Object Level Authorization · пароль у преподавателя",
    items: [
      { href: "/bola", label: "BOLA 1 — MediNotes", desc: "Медицинский портал, IDOR" },
      { href: "/bola2", label: "BOLA 2 — PayFlow", desc: "Финтех, 12 заданий" },
    ],
  },
];

/** Практика XSS — для главной страницы (описания для курса). */
const XSS_PRACTICE_CATALOG = [
  {
    href: "/practice/1",
    label: "Практика 1",
    badge: "10 заданий",
    level: "Базовый уровень",
    audience: "После одиночных лаб Stored / Reflected / DOM — когда уже понятно, где в HTML живёт payload.",
    goal: "Научиться находить точку входа самостоятельно: форма, URL, hash, атрибут, JS-событие. Каждое задание — отдельный мини-сайт с подсказкой «что не сработает».",
    topics: [
      "Stored: HTML-тело, атрибут title, разные поля формы",
      "Reflected: текст, href, value input",
      "DOM: hash (#city=), document.write, live preview без сервера",
    ],
    tasks: [
      "1. Визитка — stored, HTML-тело",
      "2. Метка товара — reflected в абзаце",
      "3. Контакты — stored, атрибут title",
      "4. Ссылка-приглашение — reflected in href",
      "5. Город доставки — DOM + hash",
      "6–10. Доска, промокод, команда, статус заказа, живой превью",
    ],
    start: "Откройте /practice/1 → пароль у преподавателя → задания 1–10 по порядку.",
  },
  {
    href: "/practice/2",
    label: "Практика 2",
    badge: "10 заданий",
    level: "Средний уровень",
    audience: "После Практики 1 — когда базовые payload уже получаются, но нужно обходить фильтры и нестандardные контексты.",
    goal: "Понять, почему «простой script» перестаёт работать: чёрные списки, полуэкранирование, JSON в script, Base64 в hash, iframe sandbox.",
    topics: [
      "Фильтры: script, onclick, alert, угловые скобки",
      "Контексты: value, style, src, data-user, JSON в <script>",
      "DOM: innerHTML после decode, hash #b64=",
    ],
    tasks: [
      "1. Фильтр script — reflected, чёрный список",
      "2. Только буквы? — дыра в атрибуте value",
      "3. Без угловых скобок — stored href",
      "4. Слово alert — DOM innerHTML",
      "5–10. Полуэкранирование, галерея, Base64, тема в JSON, профиль, iframe",
    ],
    start: "Откройте /practice/2 → отдельный пароль → сложнее, чем Практика 1.",
  },
  {
    href: "/practice/3",
    label: "Практика 3 — Webhook",
    badge: "6 заданий",
    level: "Продвинутый: exfiltration",
    audience: "Когда XSS найден — следующий шаг в курсе: не alert(1), а кража cookie и отправка на «сервер атакующего».",
    goal: "Собрать XSS payload, который отправляет document.cookie на встроенный webhook. Увидеть перехват в журнале лаборатории — как на реальном пентесте с Burp Collaborator / webhook.site.",
    topics: [
      "Stored, reflected, DOM — разные точки входа",
      "Exfil: <img src>, fetch, new Image()",
      "Webhook /practice/3/hook — журнал перехватов",
    ],
    tasks: [
      "1. Почта поддержки",
      "2. Поиск заказа",
      "3. Заметка в hash",
      "4. Имя оператора",
      "5. Редирект",
      "6. Статус (DOM)",
    ],
    start: "Откройте /practice/3 → скопируйте URL webhook на странице → встройте в payload.",
  },
  {
    href: "/battle",
    label: "Боевой проект PulseDesk",
    badge: "Интеграция",
    level: "Финал блока XSS",
    audience: "После Практик 1–3 — одно цельное приложение (портал компании), несколько модулей, как на реальном тесте.",
    goal: "Применить XSS в контексте продукта: стена команды, поиск, профиль, почта, тикеты, заметки. Нет нумерованных подсказок — только разведка и DevTools.",
    topics: [
      "Модули: /battle/team, search, account, mail, support, notes",
      "Stored + reflected + DOM в одном UI",
      "PulseDesk — корпоративный портал PulseDesk",
    ],
    tasks: [
      "Разведка через меню и Network",
      "Поиск отражений и stored-полей",
      "Эксплуатация в выбранном модуле",
    ],
    start: "Откройте /battle → пароль → изучите разделы портала без подсказок по номерам.",
  },
];

const LAB_DESCRIPTIONS = {
  "/lab1": "Payload сохраняется в комментариях на сервере.",
  "/lab2": "Уязвимость в поле «Имя» гостевой книги.",
  "/lab3": "Stored XSS + выполнение через innerHTML в JS.",
  "/reflected/1": "Поисковый запрос отражается в HTML без экранирования.",
  "/reflected/2": "Имя попадает в атрибут value без кавычек.",
  "/dom/1": "Hash (#guest=) → innerHTML на клиенте.",
  "/dom/2": "Параметр ?q= обрабатывается только в JavaScript.",
};

const LAB_CATALOG = [
  { type: "stored", href: "/lab1", safeHref: "/lab1/safe", label: "Stored 1 — Комментарии" },
  { type: "stored", href: "/lab2", safeHref: "/lab2/safe", label: "Stored 2 — Гостевая книга" },
  { type: "stored", href: "/lab3", safeHref: "/lab3/safe", label: "Stored 3 — Рейтинг (JS)" },
  { type: "reflected", href: "/reflected/1", safeHref: "/reflected/1/safe", label: "Reflected 1 — Поиск в HTML" },
  { type: "reflected", href: "/reflected/2", safeHref: "/reflected/2/safe", label: "Reflected 2 — Имя в атрибуте" },
  { type: "dom", href: "/dom/1", safeHref: "/dom/1/safe", label: "DOM 1 — Hash + innerHTML" },
  { type: "dom", href: "/dom/2", safeHref: "/dom/2/safe", label: "DOM 2 — ?q + innerHTML" },
];

const DEFAULT_COMMENTS = [
  { author: "Админ", text: "Добро пожаловать! Попробуйте payload в тексте комментария." },
];

const DEFAULT_GUESTBOOK = [
  { name: "Система", message: "Оставьте запись. Уязвимость — в поле «Имя»." },
];

const DEFAULT_LEADERBOARD = [{ nick: "Система", score: 100 }];

let comments = [...DEFAULT_COMMENTS];
let guestbook = [...DEFAULT_GUESTBOOK];
let leaderboard = [...DEFAULT_LEADERBOARD];

function resetComments() {
  comments.length = 0;
  comments.push(...DEFAULT_COMMENTS.map((c) => ({ ...c })));
}

function resetGuestbook() {
  guestbook.length = 0;
  guestbook.push(...DEFAULT_GUESTBOOK.map((e) => ({ ...e })));
}

function resetLeaderboard() {
  leaderboard.length = 0;
  leaderboard.push(...DEFAULT_LEADERBOARD.map((e) => ({ ...e })));
}

function labReturnPath(lab, returnTo) {
  return returnTo === "safe" ? `/lab${lab}/safe` : `/lab${lab}`;
}

function hiddenReturnTo(escape) {
  return escape ? '<input type="hidden" name="returnTo" value="safe">' : "";
}

function renderClearButton({ action, label, confirmText, escape }) {
  return `<form class="clear-form" method="POST" action="${action}" onsubmit="return confirm('${confirmText}')">
    ${hiddenReturnTo(escape)}
    <button type="submit" class="btn btn--danger">${label}</button>
  </form>`;
}

function renderClearPageLink(href, confirmText) {
  const msg = String(confirmText).replace(/'/g, "\\'");
  return `<a href="${href}" class="btn btn--secondary clear-link" onclick="return confirm('${msg}')">Очистить</a>`;
}

function renderLabToolbar(clearHtml) {
  return clearHtml ? `<div class="lab-toolbar">${clearHtml}</div>` : "";
}

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function typeLabel(type) {
  if (type === "stored") return "STORED";
  if (type === "reflected") return "REFLECTED";
  if (type === "dom") return "DOM-XSS";
  return "Все";
}

function renderMainNav(activeId) {
  const links = MAIN_NAV.map(
    (item) =>
      `<a href="${item.href}" class="nav__link${item.id === activeId ? " nav__link--active" : ""}">${item.label}</a>`
  ).join("");
  return `<nav class="nav" aria-label="Меню">${links}</nav>`;
}

function renderTypeFilter(activeType) {
  const types = [
    { id: "all", label: "Все" },
    { id: "stored", label: "STORED" },
    { id: "reflected", label: "REFLECTED" },
    { id: "dom", label: "DOM-XSS" },
  ];
  const links = types
    .map((t) => {
      const href = t.id === "all" ? "/" : `/?type=${t.id}`;
      const active = activeType === t.id ? " type-filter__btn--active" : "";
      const mod = t.id === "all" ? "" : ` type-filter__btn--${t.id}`;
      return `<a href="${href}" class="type-filter__btn${mod}${active}">${t.label}</a>`;
    })
    .join("");
  return `<nav class="type-filter" aria-label="Фильтр по типу XSS">${links}</nav>`;
}

function renderLabStrip(xssType, activeHref) {
  const labs = LAB_CATALOG.filter((l) => l.type === xssType);
  const links = labs
    .map((l) => {
      const active = l.href === activeHref ? " lab-strip__link--active" : "";
      return `<a href="${l.href}" class="lab-strip__link${active}">${l.label}</a>`;
    })
    .join("");
  return `<nav class="lab-strip" aria-label="Лабы ${typeLabel(xssType)}">${links}</nav>`;
}

function renderTypeBadge(xssType) {
  const cls = `badge badge--type badge--type-${xssType}`;
  return `<p class="${cls}">${typeLabel(xssType)}</p>`;
}

function practiceBadgeLabel(set) {
  if (set === 1) return "ПРАКТИКА 1";
  if (set === 2) return "ПРАКТИКА 2";
  if (set === 3) return "ПРАКТИКА 3 — Webhook";
  return "ПРАКТИКА";
}

function renderPracticeStrip(set, activeNum) {
  const count = set === 3 ? 6 : 10;
  const prefix = `/practice/${set}`;
  const items = Array.from({ length: count }, (_, i) => ({ n: i + 1, href: `${prefix}/${i + 1}` }));
  const links = items
    .map((item) => {
      const active = item.n === activeNum ? " practice-strip__link--active" : "";
      return `<a href="${item.href}" class="practice-strip__link${active}">${item.n}</a>`;
    })
    .join("");
  return `<nav class="practice-strip" aria-label="Задания практики ${set}">
    <a href="${prefix}" class="practice-strip__home">Все</a>${links}
  </nav>`;
}

function renderPracticeLayout({ set, activeNum, activeNavId, title, subtitle, content, skipStrip, headScript }) {
  const strip = skipStrip ? "" : renderPracticeStrip(set, activeNum);
  return renderLayout({
    activeId: activeNavId,
    xssType: null,
    title,
    subtitle,
    badge: { type: "practice", text: practiceBadgeLabel(set) },
    headScript: headScript || "",
    content: `${strip}${content}`,
    hideTypeFilter: true,
    hideLabStrip: true,
  });
}

function renderLayout({
  activeId,
  xssType,
  activeHref,
  title,
  subtitle,
  badge,
  content,
  hideTypeFilter,
  hideLabStrip,
  headScript,
  bodyClass,
}) {
  const badgeHtml = badge
    ? `<p class="badge badge--${badge.type}">${badge.text}</p>`
    : "";
  const labStrip = !hideLabStrip && xssType && activeHref ? renderLabStrip(xssType, activeHref) : "";
  const bodyCls = bodyClass ? ` class="${bodyClass}"` : "";

  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} — XSS Lab</title>
  <link rel="stylesheet" href="/style.css">
  ${headScript || ""}
</head>
<body${bodyCls}>
  <header class="site-header">
    <p class="site-header__brand"><a href="/">XSS Lab</a></p>
    ${renderMainNav(activeId || "home")}
    ${hideTypeFilter ? "" : renderTypeFilter(xssType || "all")}
    ${labStrip}
    ${xssType ? renderTypeBadge(xssType) : ""}
    <h1>${title}</h1>
    ${subtitle ? `<p class="subtitle">${subtitle}</p>` : ""}
    ${badgeHtml}
  </header>

  ${content}

  <footer>
    <p>Учебный пример. Только localhost.</p>
  </footer>
</body>
</html>`;
}

function renderLabCard(l) {
  const desc = LAB_DESCRIPTIONS[l.href] || "";
  const shortLabel = l.label.replace(/^(Stored|Reflected|DOM) \d+ — /, "");
  return `<article class="lab-card lab-card--${l.type}">
    <span class="lab-card__tag">${typeLabel(l.type)}</span>
    <h3 class="lab-card__title"><a href="${l.href}">${escapeHtml(shortLabel)}</a></h3>
    ${desc ? `<p class="lab-card__desc">${escapeHtml(desc)}</p>` : ""}
    <div class="lab-card__actions">
      <a href="${l.href}" class="btn btn--sm">Уязвимая</a>
      <a href="${l.safeHref}" class="btn btn--sm btn--outline">Safe</a>
    </div>
  </article>`;
}

function renderHomeLabGrid(filterType) {
  const types =
    filterType === "all" ? ["stored", "reflected", "dom"] : [filterType];
  const blocks = types
    .map((t) => {
      const items = LAB_CATALOG.filter((l) => l.type === t);
      if (!items.length) return "";
      return `<div class="lab-group lab-group--${t}">
        <h2 class="lab-group__title">${typeLabel(t)}</h2>
        <div class="lab-grid">${items.map(renderLabCard).join("")}</div>
      </div>`;
    })
    .join("");
  return blocks || '<p class="empty">Нет лаб для этого фильтра.</p>';
}

function renderPracticeCourseCard(item) {
  const topics = item.topics.map((t) => `<li>${escapeHtml(t)}</li>`).join("");
  const tasks = item.tasks.map((t) => `<li>${escapeHtml(t)}</li>`).join("");
  return `<article class="course-card">
    <div class="course-card__head">
      <div>
        <span class="course-card__badge">${escapeHtml(item.badge)}</span>
        <span class="course-card__level">${escapeHtml(item.level)}</span>
      </div>
      <h3 class="course-card__title"><a href="${item.href}">${escapeHtml(item.label)}</a></h3>
    </div>
    <dl class="course-card__meta">
      <dt>Для кого</dt>
      <dd>${escapeHtml(item.audience)}</dd>
      <dt>Зачем в курсе</dt>
      <dd>${escapeHtml(item.goal)}</dd>
    </dl>
    <div class="course-card__cols">
      <div>
        <p class="course-card__subhead">Чему учит</p>
        <ul class="course-card__list">${topics}</ul>
      </div>
      <div>
        <p class="course-card__subhead">Задания (кратко)</p>
        <ul class="course-card__list course-card__list--compact">${tasks}</ul>
      </div>
    </div>
    <p class="course-card__start"><strong>Как начать:</strong> ${escapeHtml(item.start)}</p>
    <a href="${item.href}" class="btn course-card__btn">Перейти к практике →</a>
  </article>`;
}

function renderHomePracticeSection() {
  return `<section class="home-practice">
    <div class="home-practice__head">
      <h2 class="home-practice__title">Практика XSS</h2>
      <p class="home-practice__lead">Серии заданий для записи курса: от отдельных сценариев к webhook и цельному приложению PulseDesk. Пароли — у преподавателя.</p>
    </div>
    <div class="course-grid">${XSS_PRACTICE_CATALOG.map(renderPracticeCourseCard).join("")}</div>
  </section>`;
}

function renderHomeIntro() {
  return `<section class="home-intro">
    <h2>Структура курса XSS</h2>
    <ol class="home-intro__steps">
      <li><strong>Одиночные лабы</strong> — три типа XSS на простых примерах (ниже).</li>
      <li><strong>Практика 1 → 2 → 3</strong> — закрепление, фильтры, кража cookie через webhook.</li>
      <li><strong>PulseDesk</strong> — боевой проект: XSS в реалистичном портале.</li>
    </ol>
    <p class="home-intro__note">BOLA — в разделе <a href="/other">Остальное</a> (другие темы ИБ).</p>
  </section>`;
}

function renderOtherCard(item) {
  return `<article class="other-card">
    <h3 class="other-card__title"><a href="${item.href}">${escapeHtml(item.label)}</a></h3>
    <p class="other-card__desc">${escapeHtml(item.desc)}</p>
    <a href="${item.href}" class="other-card__link">Открыть →</a>
  </article>`;
}

function renderOtherPage() {
  const sections = OTHER_CATALOG.map(
    (block) => `<section class="other-group">
      <div class="other-group__head">
        <h2 class="other-group__title">${escapeHtml(block.group)}</h2>
        <p class="other-group__note">${escapeHtml(block.note)}</p>
      </div>
      <div class="other-grid">${block.items.map(renderOtherCard).join("")}</div>
    </section>`
  ).join("");

  return renderLayout({
    activeId: "other",
    bodyClass: "page-other",
    title: "Остальное",
    subtitle: "BOLA — отдельный раздел лаборатории",
    hideTypeFilter: true,
    content: `
      <div class="other-page">
        ${sections}
      </div>`,
  });
}

// ——— Главная ———
app.get("/", (req, res) => {
  const filterType = ["all", "stored", "reflected", "dom"].includes(req.query.type)
    ? req.query.type
    : "all";

  res.send(
    renderLayout({
      activeId: "home",
      bodyClass: "page-home",
      xssType: filterType === "all" ? null : filterType,
      hideTypeFilter: true,
      title: "XSS Lab",
      subtitle: "Stored · Reflected · DOM · Практика · PulseDesk",
      content: `
        <div class="home-page">
          ${renderHomeIntro()}
          ${renderTypeFilter(filterType)}
          <div class="home-labs">
            <h2 class="home-labs__title">Одиночные лаборатории</h2>
            ${renderHomeLabGrid(filterType)}
          </div>
          ${renderHomePracticeSection()}
          <section class="home-tip">
            <h2>Быстрый старт: типы XSS</h2>
            <ul class="home-tip__list">
              <li><strong>STORED</strong> — payload сохраняется на сервере (<code>/lab1</code>…).</li>
              <li><strong>REFLECTED</strong> — payload в URL, сервер отражает в HTML (<code>/reflected/1?q=</code>).</li>
              <li><strong>DOM-XSS</strong> — payload в URL/hash, опасный код только в JS (<code>/dom/1#guest=</code>).</li>
            </ul>
          </section>
          <section class="admin">
            <h2>Сброс (Stored)</h2>
            ${renderClearButton({
              action: "/reset-all",
              label: "Очистить Stored-лабы",
              confirmText: "Удалить записи на lab1–lab3?",
            })}
          </section>
        </div>`,
    })
  );
});

app.get("/other", (req, res) => {
  res.send(renderOtherPage());
});

// ——— STORED: лаб 1–3 ———
app.get("/lab1", (req, res) => res.send(renderLab1(comments, false)));
app.get("/lab1/safe", (req, res) => res.send(renderLab1(comments, true)));
app.post("/lab1/comment", (req, res) => {
  const author = (req.body.author || "Аноним").trim().slice(0, 50);
  const text = (req.body.text || "").trim().slice(0, 500);
  if (text) comments.push({ author, text });
  res.redirect(labReturnPath(1, req.body.returnTo));
});
app.post("/lab1/reset", (req, res) => {
  resetComments();
  res.redirect(req.body.returnTo === "safe" ? "/lab1/safe" : "/lab1");
});

app.get("/lab2", (req, res) => res.send(renderLab2(guestbook, false)));
app.get("/lab2/safe", (req, res) => res.send(renderLab2(guestbook, true)));
app.post("/lab2/entry", (req, res) => {
  const name = (req.body.name || "Гость").trim().slice(0, 80);
  const message = (req.body.message || "").trim().slice(0, 300);
  if (message) guestbook.push({ name, message });
  res.redirect(labReturnPath(2, req.body.returnTo));
});
app.post("/lab2/reset", (req, res) => {
  resetGuestbook();
  res.redirect(req.body.returnTo === "safe" ? "/lab2/safe" : "/lab2");
});

app.get("/lab3", (req, res) => res.send(renderLab3(leaderboard, false)));
app.get("/lab3/safe", (req, res) => res.send(renderLab3(leaderboard, true)));
app.post("/lab3/score", (req, res) => {
  const nick = (req.body.nick || "Игрок").trim().slice(0, 60);
  const score = Math.min(99999, Math.max(0, parseInt(req.body.score, 10) || 0));
  if (nick) leaderboard.push({ nick, score });
  res.redirect(labReturnPath(3, req.body.returnTo));
});
app.post("/lab3/reset", (req, res) => {
  resetLeaderboard();
  res.redirect(req.body.returnTo === "safe" ? "/lab3/safe" : "/lab3");
});

app.post("/reset-all", (req, res) => {
  resetComments();
  resetGuestbook();
  resetLeaderboard();
  res.redirect("/");
});

// ——— REFLECTED ———
app.get("/reflected/1", (req, res) => res.send(renderReflected1(req.query.q, false)));
app.get("/reflected/1/safe", (req, res) => res.send(renderReflected1(req.query.q, true)));

app.get("/reflected/2", (req, res) => res.send(renderReflected2(req.query.name, false)));
app.get("/reflected/2/safe", (req, res) => res.send(renderReflected2(req.query.name, true)));

// ——— DOM ———
app.get("/dom/1", (req, res) => res.send(renderDom1(false)));
app.get("/dom/1/safe", (req, res) => res.send(renderDom1(true)));
app.get("/dom/2", (req, res) => res.send(renderDom2(false)));
app.get("/dom/2/safe", (req, res) => res.send(renderDom2(true)));

app.get("/demo/reflected-vs-dom", (req, res) => {
  const payload = encodeURIComponent("<img src=x onerror=alert(1)>");
  res.send(
    renderLayout({
      activeId: "demo-ref-vs-dom",
      title: "Демо: Reflected vs DOM",
      subtitle: "Один и тот же ?q= — разный «виновник»",
      content: `
        <section class="demo-compare">
          <h2>Почему payload один, а тип разный?</h2>
          <p>Тип XSS — это не форма exploit, а <strong>кто вставил</strong> его в страницу.</p>
          <pre class="demo-compare__payload">?q=${escapeHtml(decodeURIComponent(payload))}</pre>
        </section>
        <section class="demo-compare__grid">
          <article class="demo-card demo-card--ref">
            <h3>REFLECTED 1</h3>
            <p class="who-insert__badge who-insert__badge--server">Сервер</p>
            <ol>
              <li>Открыть ссылку с <code>onerror</code> (alert)</li>
              <li><strong>Ctrl+U</strong> — <code>&lt;img</code> уже в <code>&lt;p&gt;Вы искали</code> (сервер)</li>
              <li>Открыть <a href="/reflected/1?q=ПРОВЕРКА" target="_blank" rel="noopener"><code>?q=ПРОВЕРКА</code></a> → текст виден даже без exploit</li>
            </ol>
            <a class="demo-card__btn" href="/reflected/1?q=${payload}" target="_blank" rel="noopener">Открыть Reflected 1 (alert)</a>
          </article>
          <article class="demo-card demo-card--dom">
            <h3>DOM 2</h3>
            <p class="who-insert__badge who-insert__badge--js">JavaScript</p>
            <ol>
              <li>Открыть ссылку с <code>onerror</code> (alert)</li>
              <li><strong>Ctrl+U</strong> — в <code>#dom2-out</code> только <code>—</code></li>
              <li><strong>F12 → Elements</strong> — <code>&lt;img</code> появился после JS</li>
              <li>Открыть <a href="/dom/2?q=ПРОВЕРКА" target="_blank" rel="noopener"><code>?q=ПРОВЕРКА</code></a> → в Ctrl+U в <code>dom2-out</code> по-прежнему <code>—</code></li>
            </ol>
            <a class="demo-card__btn" href="/dom/2?q=${payload}" target="_blank" rel="noopener">Открыть DOM 2 (alert)</a>
          </article>
        </section>
        <section class="hint">
          <h2>Про «Disable JavaScript»</h2>
          <p>С payload <code>&lt;img onerror=alert(1)&gt;</code> alert <strong>пропадёт и на Reflected, и на DOM</strong> — <code>onerror</code> это тоже JS.</p>
          <p><strong>Правильная проверка без JS:</strong> сравните <code>?q=ПРОВЕРКА</code> в Ctrl+U — на Reflected текст в <code>&lt;p&gt;</code>, на DOM в <code>dom2-out</code> пусто.</p>
          <p>Chrome: F12 → Ctrl+Shift+P → «Disable JavaScript» → Reload.</p>
        </section>`,
    })
  );
});

function storedMeta(escape, href) {
  return {
    xssType: "stored",
    activeHref: href,
    badge: { type: escape ? "safe" : "vuln", text: escape ? "Режим: безопасный" : "Режим: уязвимый" },
  };
}

function renderLab1(items, escape) {
  const href = escape ? "/lab1/safe" : "/lab1";
  const list = items
    .map((c) => {
      const author = escape ? escapeHtml(c.author) : c.author;
      const text = escape ? escapeHtml(c.text) : c.text;
      return `<article class="comment"><strong>${author}</strong><p>${text}</p></article>`;
    })
    .join("");

  return renderLayout({
    ...storedMeta(escape, href),
    activeId: "lab1",
    title: "Stored 1 — Комментарии",
    subtitle: "Вредоносный HTML сохраняется на сервере",
    content: `
      <p class="lab-meta"><a href="${escape ? "/lab1" : "/lab1/safe"}">Переключить на ${escape ? "уязвимую" : "безопасную"} версию</a></p>
      <section class="form">
        <h2>Оставить комментарий</h2>
        <form method="POST" action="/lab1/comment">
          ${hiddenReturnTo(escape)}
          <label>Имя <input type="text" name="author" placeholder="Ваше имя" maxlength="50"></label>
          <label>Текст <textarea name="text" rows="3" placeholder="Комментарий..." maxlength="500" required></textarea></label>
          <button type="submit">Отправить</button>
        </form>
      </section>
      <section class="comments">
        <div class="section-head">
          <h2>Комментарии (${items.length})</h2>
          ${renderClearButton({
            action: "/lab1/reset",
            label: "Очистить",
            confirmText: "Удалить все комментарии?",
            escape,
          })}
        </div>
        ${list || '<p class="empty">Пока нет комментариев.</p>'}
      </section>`,
  });
}

function renderLab2(items, escape) {
  const href = escape ? "/lab2/safe" : "/lab2";
  const list = items
    .map((e) => {
      const name = escape ? escapeHtml(e.name) : e.name;
      const message = escape ? escapeHtml(e.message) : e.message;
      if (escape) {
        return `<article class="guest-entry"><h3 class="guest-entry__name">${name}</h3><p class="guest-entry__msg">${message}</p></article>`;
      }
      return `<article class="guest-entry" title="${name}"><h3 class="guest-entry__name">${name}</h3><p class="guest-entry__msg">${message}</p></article>`;
    })
    .join("");

  return renderLayout({
    ...storedMeta(escape, href),
    activeId: "lab2",
    title: "Stored 2 — Гостевая книга",
    subtitle: 'Имя в атрибуте title="..."',
    content: `
      <p class="lab-meta"><a href="${escape ? "/lab2" : "/lab2/safe"}">Переключить на ${escape ? "уязвимую" : "безопасную"} версию</a></p>
      <section class="form">
        <h2>Новая запись</h2>
        <form method="POST" action="/lab2/entry">
          ${hiddenReturnTo(escape)}
          <label>Имя <input type="text" name="name" maxlength="80"></label>
          <label>Сообщение <textarea name="message" rows="3" maxlength="300" required></textarea></label>
          <button type="submit">Добавить</button>
        </form>
      </section>
      <section class="comments">
        <div class="section-head">
          <h2>Записи (${items.length})</h2>
          ${renderClearButton({ action: "/lab2/reset", label: "Очистить", confirmText: "Удалить записи?", escape })}
        </div>
        ${list || '<p class="empty">Пока нет записей.</p>'}
      </section>`,
  });
}

function renderLab3(items, escape) {
  const href = escape ? "/lab3/safe" : "/lab3";
  const greetHelper = `<script>
function greetPlayer(nick) {
  if (typeof console !== "undefined") console.log("[lab3]", nick);
}
</script>`;

  const list = items
    .map((e) => {
      const nickHtml = escape ? escapeHtml(e.nick) : e.nick;
      const score = escape ? escapeHtml(String(e.score)) : e.score;
      const jsPreview = escape ? `greetPlayer(${JSON.stringify(e.nick)});` : `greetPlayer('${e.nick}');`;
      const jsCall = jsPreview;
      return `<article class="leader-entry">
        <p class="leader-entry__line"><strong>${nickHtml}</strong> — ${score} очк.</p>
        <p class="js-preview"><code>${escapeHtml(jsPreview)}</code></p>
        <script>${jsCall}</script>
      </article>`;
    })
    .join("");

  return renderLayout({
    ...storedMeta(escape, href),
    activeId: "lab3",
    title: "Stored 3 — Рейтинг",
    subtitle: "Ник внутри строки JavaScript на сервере",
    content: `
      <p class="lab-meta"><a href="${escape ? "/lab3" : "/lab3/safe"}">Переключить версию</a></p>
      <section class="form">
        <h2>Добавить в рейтинг</h2>
        <form method="POST" action="/lab3/score">
          ${hiddenReturnTo(escape)}
          <label>Ник <input type="text" name="nick" maxlength="60" required></label>
          <label>Очки <input type="number" name="score" min="0" max="99999" value="50"></label>
          <button type="submit">Сохранить</button>
        </form>
      </section>
      <section class="comments">
        <div class="section-head">
          <h2>Таблица (${items.length})</h2>
          ${renderClearButton({ action: "/lab3/reset", label: "Очистить", confirmText: "Сбросить рейтинг?", escape })}
        </div>
        ${greetHelper}
        ${list || '<p class="empty">Пока нет записей.</p>'}
      </section>`,
  });
}

function reflectedMeta(escape, href) {
  return {
    xssType: "reflected",
    activeHref: href,
    badge: { type: escape ? "safe" : "vuln", text: escape ? "Режим: безопасный" : "Режим: уязвимый" },
  };
}

function renderWhoInsertedReflected(raw, escape) {
  const snippet = raw
    ? `<p>Вы искали: ${escape ? escapeHtml(raw) : raw}</p>`
  : `<p class="empty">(пока нет q в URL)</p>`;
  return `
      <section class="who-insert" aria-label="Кто вставил payload">
        <p class="who-insert__badge who-insert__badge--server">Вставил: СЕРВЕР (в HTML ответа)</p>
        <p class="who-insert__lead">Ваш <code>?q=</code> уже внутри HTML ответа сервера (проверка: <code>?q=ПРОВЕРКА</code> + Ctrl+U). Alert через <code>onerror</code> всё равно требует JS в браузере.</p>
        <details open>
          <summary>Фрагмент HTML от сервера (Ctrl+U)</summary>
          <pre class="who-insert__pre">${escapeHtml(snippet)}</pre>
        </details>
        <p class="hint-inline">Сравнение с DOM 2: <a href="/demo/reflected-vs-dom">демо для занятия</a></p>
      </section>`;
}

function renderWhoInsertedDom() {
  return `
      <section class="who-insert" aria-label="Кто вставил payload">
        <p class="who-insert__badge who-insert__badge--js">Вставит: JAVASCRIPT (innerHTML)</p>
        <p class="who-insert__lead">Сервер <strong>не</strong> кладёт <code>?q=</code> в блок результата. Сначала только прочерк.</p>
        <details open>
          <summary>Фрагмент HTML от сервера (Ctrl+U)</summary>
          <pre class="who-insert__pre">&lt;div id="dom2-out" class="dom-out"&gt;—&lt;/div&gt;</pre>
        </details>
        <p id="who-insert-after" class="who-insert__after">После JS: (загрузка…)</p>
        <p class="hint-inline">Сравнение с Reflected 1: <a href="/demo/reflected-vs-dom">демо для занятия</a></p>
      </section>`;
}

function renderReflected1(q, escape) {
  const href = escape ? "/reflected/1/safe" : "/reflected/1";
  const raw = (q || "").trim().slice(0, 200);
  const out = escape ? escapeHtml(raw) : raw;
  const example = encodeURIComponent("<img src=x onerror=alert('ref1')>");

  return renderLayout({
    ...reflectedMeta(escape, href),
    activeId: "reflected1",
    title: "Reflected 1 — Поиск",
    subtitle: "Сервер отражает ?q= в HTML ответа (один запрос)",
    content: `
      <p class="lab-meta"><a href="${escape ? "/reflected/1" : "/reflected/1/safe"}">Переключить версию</a></p>
      ${renderLabToolbar(renderClearPageLink(href, "Сбросить параметры URL?"))}
      ${renderWhoInsertedReflected(raw, escape)}
      <section class="form">
        <h2>Поиск</h2>
        <form method="GET" action="${href}">
          <label>Запрос <input type="text" name="q" value="${escapeHtml(raw)}" placeholder="что ищем?" maxlength="200"></label>
          <button type="submit">Искать</button>
        </form>
      </section>
      <section class="output">
        <h2>Результат</h2>
        ${raw ? `<p>Вы искали: ${out}</p>` : '<p class="empty">Введите запрос или откройте ссылку с <code>?q=</code></p>'}
      </section>
      <section class="hint">
        <h2>Exploit (новая вкладка)</h2>
        <pre>${href}?q=${example}</pre>
        <p class="hint-inline">Reflected: payload в URL, сервер вставляет в страницу. Обновление не нужно — достаточно открыть ссылку.</p>
      </section>`,
  });
}

function renderReflected2(name, escape) {
  const href = escape ? "/reflected/2/safe" : "/reflected/2";
  const raw = (name || "").trim().slice(0, 80);
  const out = escape ? escapeHtml(raw) : raw;
  const example = encodeURIComponent('"><img src=x onerror=alert(\'ref2\')>');

  return renderLayout({
    ...reflectedMeta(escape, href),
    activeId: "reflected2",
    title: "Reflected 2 — Приветствие",
    subtitle: 'Параметр ?name= в атрибуте value="..."',
    content: `
      <p class="lab-meta"><a href="${escape ? "/reflected/2" : "/reflected/2/safe"}">Переключить версию</a></p>
      ${renderLabToolbar(renderClearPageLink(href, "Сбросить параметры URL?"))}
      <section class="form">
        <h2>Ваше имя</h2>
        <form method="GET" action="${href}">
          <label>Имя
            <input type="text" name="name" value="${escape ? escapeHtml(raw) : raw}" maxlength="80">
          </label>
          <button type="submit">OK</button>
        </form>
      </section>
      <section class="output">
        <h2>Ответ</h2>
        <p>Привет! Ваше имя в поле:</p>
        <input type="text" class="hello-input" readonly value="${escape ? escapeHtml(raw) : raw}" placeholder="гость">
      </section>
      <section class="hint">
        <h2>Exploit</h2>
        <pre>${href}?name=${example}</pre>
      </section>`,
  });
}

function domMeta(escape, href) {
  return {
    xssType: "dom",
    activeHref: href,
    badge: { type: escape ? "safe" : "vuln", text: escape ? "Режим: безопасный" : "Режим: уязвимый" },
  };
}

function renderDom1(escape) {
  const href = escape ? "/dom/1/safe" : "/dom/1";
  const safe = escape ? "true" : "false";

  return renderLayout({
    ...domMeta(escape, href),
    activeId: "dom1",
    title: "DOM 1 — Hash + innerHTML",
    subtitle: "Сервер не видит hash; JS читает location.hash и пишет в innerHTML",
    content: `
      <p class="lab-meta"><a href="${escape ? "/dom/1" : "/dom/1/safe"}">Переключить версию</a></p>
      ${renderLabToolbar(renderClearPageLink(href, "Сбросить hash и ввод?"))}
      <section class="form">
        <h2>Имя гостя</h2>
        <form id="dom1-form">
          <label>Имя <input type="text" id="dom1-input" placeholder="Студент" maxlength="80"></label>
          <button type="submit">Показать</button>
        </form>
      </section>
      <section class="output">
        <h2>Вывод</h2>
        <div id="dom1-out" class="dom-out">Загрузка…</div>
      </section>
      <section class="hint">
        <h2>Exploit</h2>
        <pre>${href}#guest=${encodeURIComponent("<img src=x onerror=alert('dom1')>")}</pre>
        <p class="hint-inline">Откройте ссылку целиком или вставьте payload в hash и нажмите Enter.</p>
      </section>
      <script>
      (function () {
        var SAFE = ${safe};
        var form = document.getElementById("dom1-form");
        var input = document.getElementById("dom1-input");
        var out = document.getElementById("dom1-out");

        function readGuest() {
          var hash = location.hash.replace(/^#/, "");
          var params = new URLSearchParams(hash);
          return params.get("guest") || "Студент";
        }

        function render(name) {
          if (SAFE) {
            out.textContent = "";
            out.appendChild(document.createTextNode("Привет, "));
            var strong = document.createElement("strong");
            strong.textContent = name;
            out.appendChild(strong);
          } else {
            out.innerHTML = "Привет, <strong>" + name + "</strong>";
          }
        }

        form.addEventListener("submit", function (e) {
          e.preventDefault();
          location.hash = "guest=" + encodeURIComponent(input.value);
          render(input.value);
        });

        var initial = readGuest();
        input.value = initial;
        render(initial);
      })();
      </script>`,
  });
}

function renderDom2(escape) {
  const href = escape ? "/dom/2/safe" : "/dom/2";
  const safe = escape ? "true" : "false";
  const example = encodeURIComponent("<img src=x onerror=alert('dom2')>");

  return renderLayout({
    ...domMeta(escape, href),
    activeId: "dom2",
    title: "DOM 2 — ?q + innerHTML",
    subtitle: "HTML страницы одинаковый; JS читает ?q= и вставляет в DOM",
    content: `
      <p class="lab-meta"><a href="${escape ? "/dom/2" : "/dom/2/safe"}">Переключить версию</a></p>
      ${renderLabToolbar(renderClearPageLink(href, "Сбросить параметры URL?"))}
      ${renderWhoInsertedDom()}
      <section class="form">
        <h2>Поиск (только JS)</h2>
        <form id="dom2-form">
          <label>Запрос <input type="text" id="dom2-input" placeholder="тест" maxlength="200"></label>
          <button type="submit">Искать</button>
        </form>
      </section>
      <section class="output">
        <h2>Результат</h2>
        <div id="dom2-out" class="dom-out">—</div>
      </section>
      <section class="hint">
        <h2>Exploit</h2>
        <pre>${href}?q=${example}</pre>
        <p class="hint-inline">Отличие от Reflected 1: в View Source в <code>#dom2-out</code> нет вашего <code>q</code> — его вставляет JS. Проверка: отключите JavaScript.</p>
        <p class="hint-inline"><strong>URL вручную не срабатывает?</strong> В адресной строке нужен <code>encodeURIComponent</code>: символ <code>#</code> (например в <code>color:#ff3333</code>) обрывает <code>?q=</code> — браузер считает его началом hash. Форма «Искать» кодирует автоматически.</p>
      </section>
      <script>
      (function () {
        var SAFE = ${safe};
        var form = document.getElementById("dom2-form");
        var input = document.getElementById("dom2-input");
        var out = document.getElementById("dom2-out");
        var params = new URLSearchParams(location.search);
        var q = params.get("q") || "";

        var whoAfter = document.getElementById("who-insert-after");

        function render(query) {
          if (!query) {
            out.textContent = "Введите запрос.";
            if (whoAfter) whoAfter.textContent = "После JS: (пусто — нет q в URL)";
            return;
          }
          if (SAFE) {
            out.textContent = "Результат: " + query;
            if (whoAfter) whoAfter.textContent = "После JS (безопасно): текст через textContent";
          } else {
            out.innerHTML = "Результат: " + query;
            if (whoAfter) whoAfter.textContent = "После JS: innerHTML вставил «" + query.slice(0, 40) + (query.length > 40 ? "…" : "") + "»";
          }
        }

        input.value = q;
        render(q);

        form.addEventListener("submit", function (e) {
          e.preventDefault();
          var v = input.value;
          history.pushState(null, "", "?q=" + encodeURIComponent(v));
          render(v);
        });
      })();
      </script>`,
  });
}

app.get("/safe", (req, res) => res.redirect("/lab1/safe"));
app.post("/comment", (req, res) => res.redirect(307, "/lab1/comment"));

const { OPEN_ACCESS } = require("./lab-config");
const { mountPractice } = require("./practice");
const { mountPractice3 } = require("./practice3-webhook");
const { mountBattle } = require("./battle-project");
const { mountBola } = require("./bola-lab");
const { mountBola2 } = require("./bola2-lab");
mountPractice(app, { escapeHtml, renderPracticeLayout });
mountPractice3(app, { escapeHtml, renderPracticeLayout });
mountBattle(app, { escapeHtml });
mountBola(app, { escapeHtml });
mountBola2(app, { escapeHtml });

app.listen(PORT, () => {
  console.log(`\n  XSS Lab: http://localhost:${PORT}/`);
  console.log(`  STORED:    /lab1  /lab2  /lab3`);
  console.log(`  REFLECTED: /reflected/1  /reflected/2`);
  console.log(`  DOM-XSS:   /dom/1  /dom/2`);
  const accessNote = OPEN_ACCESS ? "без пароля" : "пароли у преподавателя";
  console.log(`  ОСТАЛЬНОЕ: /other — BOLA  (${accessNote})\n`);
});
