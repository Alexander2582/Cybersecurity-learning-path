/**
 * ПРАКТИКА 1 и ПРАКТИКА 2 — задания для студентов (намеренно уязвимые).
 */

const { OPEN_ACCESS } = require("./lab-config");

const PRACTICE1_PASSWORD = "xss56789";
const PRACTICE2_PASSWORD = "xss12345";
const P1_COOKIE = "p1auth";
const P2_COOKIE = "p2auth";

const PRACTICE1_RESEARCH = require("./practice1-research");

const PRACTICE1 = [
  {
    n: 1,
    title: "Визитка",
    difficulty: 1,
    hint: "HTML-тело",
    type: "stored",
    codeRef: "форма «О себе» → Network (POST /practice/1/1/save) → Ctrl+U / Elements (.practice-card__bio)",

    wontWork: [
      "<script>alert(1)</script> — здесь сработает, но на заданиях 3–5, 7–10 уже нет; попробуйте <img onerror> или <svg onload>",
      "');alert(1);// — это выход из JS-строки, здесь обычный HTML",
      "?tag= / ?code= / #city= — на этой странице нет таких параметров",
      "javascript:alert(1) простым текстом — без тега <a href> не выполнится",
    ],
  },
  {
    n: 2,
    title: "Метка товара",
    difficulty: 2,
    hint: "Reflected в абзаце",
    type: "reflected",
    codeRef: "ссылки на странице (href) → адресная строка → Elements (.tag-line)",

    wontWork: [
      "POST — параметры только в GET-ссылках и ?tag= в URL",
      "<script>alert(1)</script> — в <strong> не выполнится как отдельная страница",
      "');alert(1);// — не JS-контекст",
      "#city= в hash — сервер hash не отражает",
      "javascript:alert(1) без ссылки — в <strong> это просто текст",
    ],
  },
  {
    n: 3,
    title: "Контакты",
    difficulty: 3,
    hint: "Атрибут title",
    type: "stored",
    codeRef: "форма → Network (POST) → Elements (title= у .contact-row__name)",

    wontWork: [
      "<script>alert(1)</script> — внутри title= не создаётся выполняемый <script>",
      "<img src=x onerror=alert(1)> без закрытия кавычки — нужен выход: \"><img …>",
      "');alert(1);// — обёртка onmouseover=\"pulse('…')\", не greetPlayer",
      "XSS только в поле «Телефон» — оно экранируется; уязвимо поле «Имя»",
    ],
  },
  {
    n: 4,
    title: "Ссылка-приглашение",
    difficulty: 4,
    hint: "Reflected in href",
    type: "reflected",
    codeRef: "ссылки-приглашения (href) → Elements (a.invite-link)",

    wontWork: [
      "POST — только GET-ссылки и ?link= в URL",
      "<script>alert(1)</script> в ?link= — попадёт в href, браузер не выполнит как HTML-страницу",
      "<img src=x onerror=alert(1)> без \"> — остаётесь внутри href=\"…\"",
      "');alert(1);// — не JavaScript-строка на сервере",
      "?tag= — другой параметр, здесь нужен ?link=",
    ],
  },
  {
    n: 5,
    title: "Город доставки",
    difficulty: 5,
    hint: "DOM + hash",
    type: "dom",
    codeRef: "ссылки маршрута (#city= в href) → Elements (#p15-out)",

    wontWork: [
      "<script>alert(1)</script> — innerHTML не запускает <script>",
      "?code= / ?tag= — читает только hash #city=",
      "POST / ?tag= — город только в hash #city=",
      "');alert(1);// — не серверный JS, только клиентский innerHTML",
    ],
  },
  {
    n: 6,
    title: "Доска объявлений",
    difficulty: 6,
    hint: "Stored: заголовок безопасен, текст — нет",
    type: "stored",
    codeRef: "форма → Network (POST) → Elements (h3 vs .board-post__body)",

    wontWork: [
      "<script>…</script> в поле «Заголовок» — escapeHtml, увидите текст &lt;script&gt;",
      "Payload только в заголовок — тело объявления не изменится",
      "#city= / ?tag= — нет такого отражения",
      "');alert(1);// в заголовок или текст как единственный трюк в JS — здесь HTML",
    ],
  },
  {
    n: 7,
    title: "Промокод",
    difficulty: 7,
    hint: "Reflected в value",
    type: "reflected",
    codeRef: "ссылки промокодов (href) → Elements (input.coupon-field, value)",

    wontWork: [
      "<img onerror> без \" — остаётся текстом внутри value=\"…\"",
      "<script>alert(1)</script> — внутри value не выполняется",
      "?code= / ?tag= — здесь параметр ?promo=",
      "javascript:alert(1) — это value поля, не href ссылки",
    ],
  },
  {
    n: 8,
    title: "Команда проекта",
    difficulty: 8,
    hint: "Событие onmouseover",
    type: "stored",
    codeRef: "форма → Network (POST) → Elements (.team-chip, onmouseover)",

    wontWork: [
      "<script>alert(1)</script> — ник внутри onmouseover=\"pulse('…')\", не в HTML-теле",
      "<img src=x onerror=alert(1)> как ник — останется строкой внутри pulse('…')",
      "?link=javascript:… — здесь Stored, нужен ник в форме",
      "Только ?tag= в URL — не отражается",
    ],
  },
  {
    n: 9,
    title: "Статус заказа",
    difficulty: 9,
    hint: "DOM + document.write",
    type: "dom",
    codeRef: "ссылки заказов (href) → Network (query) → Elements после JS",

    wontWork: [
      "<img src=x onerror=…> — внутри <textarea> это текст, не HTML",
      "<script>alert(1)</script> — в textarea не выполняется",
      "alert(1) без HTML — просто текст «Статус: alert(1)»",
      "#city= — читается ?code= из search, не hash",
      "Stored POST — статус не сохраняется на сервере",
    ],
  },
  {
    n: 10,
    title: "Живой превью",
    difficulty: 10,
    hint: "DOM при вводе (без сохранения)",
    type: "dom",
    codeRef: "Elements (#p110-in, #p110-preview) + Event Listeners",

    wontWork: [
      "<script>alert(1)</script> — innerHTML не выполняет вставленные <script>",
      "F5 с надеждой увидеть Stored — текст не уходит на сервер",
      "?code= / ?tag= — превью только из textarea",
      "');alert(1);// — нет серверного greetPlayer('…')",
    ],
  },
];

PRACTICE1.forEach((c) => {
  c.research = PRACTICE1_RESEARCH[c.n] || [];
});

const PRACTICE2 = [
  {
    n: 1,
    title: "Фильтр script",
    difficulty: 1,
    hint: "Чёрный список тегов",
    type: "reflected",
    wontWork: [
      "<script>alert(1)</script> — вырезается <script и </script",
      "onclick=alert(1) — слово onclick в чёрном списке",
      "#city= — нужен ?q= в query",
      "Поля ввода нет — только ?q= в адресной строке",
    ],
  },
  {
    n: 2,
    title: "Только буквы?",
    difficulty: 2,
    hint: "Фильтр в URL, дыра в атрибуте",
    type: "reflected",
    wontWork: [
      "\"><img src=x onerror=alert(1)> в ?id= для «лога» — в логе останутся только буквы/цифры",
      "<script>…</script> в id — символы < > \" отрежутся или не попадут в value",
      "Поля ввода нет — смотрите атрибут value в Ctrl+U, не блок «Лог»",
      "javascript: в id без кавычек — спецсимволы режутся в логе, смотрите поле value",
    ],
  },
  {
    n: 3,
    title: "Без угловых скобок",
    difficulty: 3,
    hint: "href и javascript:",
    type: "stored",
    wontWork: [
      "<img src=x onerror=alert(1)> — угловые скобки удаляются из URL",
      "<script>alert(1)</script> — то же",
      "Payload в «Название» — XSS в поле URL ссылки",
      "?q= — Stored в список ссылок, не Reflected",
    ],
  },
  {
    n: 4,
    title: "Слово alert",
    difficulty: 4,
    hint: "Замена перед innerHTML",
    type: "dom",
    wontWork: [
      "alert(1) и onerror=alert(1) — подстрока alert удаляется",
      "<script>alert(1)</script> — innerHTML всё равно не запустит <script>, плюс alert режется",
      "Поля ввода нет — только ?c= в адресной строке",
      "Stored POST — только клиентский innerHTML",
    ],
  },
  {
    n: 5,
    title: "Полуэкранирование",
    difficulty: 5,
    hint: "Экранируют <, но не кавычку",
    type: "reflected",
    wontWork: [
      "<script>alert(1)</script> — < превращается в &lt;, тег не создаётся",
      "<img src=x onerror=alert(1)> — то же, нужен выход из атрибута через \"",
      "Поля ввода нет — только ?color= в адресной строке",
      "javascript: в ?color= без закрытия style=\" — вы внутри style=\"color: …\"",
    ],
  },
  {
    n: 6,
    title: "Галерея файлов",
    difficulty: 6,
    hint: "Имя файла в src",
    type: "stored",
    wontWork: [
      "<script>alert(1)</script> как имя — вставка в src=\"…\", не в HTML-тело",
      "javascript:alert(1) в src без выхода из кавычек — невалидный URL картинки",
      "?color= — Stored, поле «Имя файла»",
      "Только onerror в title — уязвим src атрибута <img>",
    ],
  },
  {
    n: 7,
    title: "Base64 в hash",
    difficulty: 7,
    hint: "Декод → innerHTML",
    type: "dom",
    wontWork: [
      "Сырой <img …> в #b64= без Base64 — atob() ошибка",
      "<script>alert(1)</script> даже после decode — innerHTML не выполняет script",
      "Поля ввода нет — только #b64= в hash адресной строки",
      "alert(1) plain text в hash без кодирования",
    ],
  },
  {
    n: 8,
    title: "Тема оформления",
    difficulty: 8,
    hint: "Объект в <script>",
    type: "stored",
    wontWork: [
      "<img src=x onerror=alert(1)> в теме — попадёт в JSON-строку \"skin\": \"…\"",
      "<script>…</script> целиком — обрыв объекта, нужен выход из строки",
      "?cb= — Stored в <script>var userTheme",
      "XSS в e-mail — поля нет, только «Тема»",
    ],
  },
  {
    n: 9,
    title: "Профиль 2.0",
    difficulty: 9,
    hint: "Два поля, два контекста",
    type: "stored",
    wontWork: [
      "<script> в E-mail — escapeHtml, безопасно",
      "<img onerror> только в e-mail — не попадёт в data-user",
      "');alert(1);// в e-mail — экранируется",
      "?page= — уязвим ник в data-user=\"…\"",
    ],
  },
  {
    n: 10,
    title: "Виджет iframe",
    difficulty: 10,
    hint: "Reflected src + sandbox слабый",
    type: "reflected",
    wontWork: [
      "<script>alert(1)</script> в ?page= — попадёт в src iframe, не в родительскую страницу (нужен javascript: или data: URL)",
      "onerror= в ?page= без выхода из src=\" — остаётесь внутри атрибута",
      "Stored-форма — только ?page=",
      "#b64= — не читается",
    ],
  },
];

// ——— данные stored-заданий ———
const DEFAULT_P1_1 = [{ bio: "Привет! Опишите себя в поле ниже." }];
const DEFAULT_P1_3 = [{ name: "Поддержка", phone: "000" }];
const DEFAULT_P1_6 = [{ title: "Добро пожаловать", body: "Текст объявления уязвим к HTML." }];
const DEFAULT_P1_8 = [{ nick: "Капитан" }];
const DEFAULT_P2_3 = [{ label: "Главная", url: "/" }];
const DEFAULT_P2_6 = [{ filename: "photo.jpg" }];
const DEFAULT_P2_8 = [{ theme: "light" }];
const DEFAULT_P2_9 = [{ email: "admin@lab.local", nick: "Admin" }];

const p1_1_cards = DEFAULT_P1_1.map((x) => ({ ...x }));
const p1_3_contacts = DEFAULT_P1_3.map((x) => ({ ...x }));
const p1_6_board = DEFAULT_P1_6.map((x) => ({ ...x }));
const p1_8_team = DEFAULT_P1_8.map((x) => ({ ...x }));
const p2_3_links = DEFAULT_P2_3.map((x) => ({ ...x }));
const p2_6_files = DEFAULT_P2_6.map((x) => ({ ...x }));
const p2_8_themes = DEFAULT_P2_8.map((x) => ({ ...x }));
const p2_9_profiles = DEFAULT_P2_9.map((x) => ({ ...x }));

function resetPractice1Stored() {
  p1_1_cards.length = 0;
  p1_1_cards.push(...DEFAULT_P1_1.map((x) => ({ ...x })));
  p1_3_contacts.length = 0;
  p1_3_contacts.push(...DEFAULT_P1_3.map((x) => ({ ...x })));
  p1_6_board.length = 0;
  p1_6_board.push(...DEFAULT_P1_6.map((x) => ({ ...x })));
  p1_8_team.length = 0;
  p1_8_team.push(...DEFAULT_P1_8.map((x) => ({ ...x })));
}

function resetPractice2Stored() {
  p2_3_links.length = 0;
  p2_3_links.push(...DEFAULT_P2_3.map((x) => ({ ...x })));
  p2_6_files.length = 0;
  p2_6_files.push(...DEFAULT_P2_6.map((x) => ({ ...x })));
  p2_8_themes.length = 0;
  p2_8_themes.push(...DEFAULT_P2_8.map((x) => ({ ...x })));
  p2_9_profiles.length = 0;
  p2_9_profiles.push(...DEFAULT_P2_9.map((x) => ({ ...x })));
}

function renderPracticeClearStored(action, returnTo) {
  const safeReturn = String(returnTo).replace(/"/g, "&quot;");
  return `<form class="clear-form practice-clear" method="POST" action="${action}" onsubmit="return confirm('Удалить все сохранённые записи (Stored) в этой практике?')">
    <input type="hidden" name="returnTo" value="${safeReturn}">
    <button type="submit" class="btn btn--danger">Очистить</button>
  </form>`;
}

function renderPracticeLabClearStored(action, returnTo, confirmText) {
  const safeReturn = String(returnTo).replace(/"/g, "&quot;");
  const msg = String(confirmText).replace(/'/g, "\\'");
  return `<form class="clear-form practice-clear practice-clear--lab" method="POST" action="${action}" onsubmit="return confirm('${msg}')">
    <input type="hidden" name="returnTo" value="${safeReturn}">
    <button type="submit" class="btn btn--danger">Очистить</button>
  </form>`;
}

function renderPracticeLabClearUrl(href, confirmText) {
  const msg = String(confirmText).replace(/'/g, "\\'");
  return `<a href="${href}" class="btn btn--secondary practice-clear-link" onclick="return confirm('${msg}')">Очистить</a>`;
}

function renderPracticeLabToolbar(clearHtml) {
  return clearHtml ? `<div class="practice-lab-toolbar">${clearHtml}</div>` : "";
}

function practiceLabPath(set, n) {
  return `/practice/${set}/${n}`;
}

function practiceReturnRedirect(req, res, fallback) {
  const back = (req.body.returnTo || fallback).trim();
  const prefix = fallback.replace(/\/\d+$/, "");
  res.redirect(back.startsWith(prefix) ? back : fallback);
}

function practiceLoginReturnPath(set, raw) {
  const prefix = `/practice/${set}`;
  const path = String(raw || "").trim().split("?")[0].split("#")[0];
  if (path.startsWith(`${prefix}/login`)) return prefix;
  if (path.startsWith(prefix) && !path.includes("//")) return path;
  return prefix;
}

const P1_STORED_RESET = {
  1: () => {
    p1_1_cards.length = 0;
    p1_1_cards.push(...DEFAULT_P1_1.map((x) => ({ ...x })));
  },
  3: () => {
    p1_3_contacts.length = 0;
    p1_3_contacts.push(...DEFAULT_P1_3.map((x) => ({ ...x })));
  },
  6: () => {
    p1_6_board.length = 0;
    p1_6_board.push(...DEFAULT_P1_6.map((x) => ({ ...x })));
  },
  8: () => {
    p1_8_team.length = 0;
    p1_8_team.push(...DEFAULT_P1_8.map((x) => ({ ...x })));
  },
};

const P2_STORED_RESET = {
  3: () => {
    p2_3_links.length = 0;
    p2_3_links.push(...DEFAULT_P2_3.map((x) => ({ ...x })));
  },
  6: () => {
    p2_6_files.length = 0;
    p2_6_files.push(...DEFAULT_P2_6.map((x) => ({ ...x })));
  },
  8: () => {
    p2_8_themes.length = 0;
    p2_8_themes.push(...DEFAULT_P2_8.map((x) => ({ ...x })));
  },
  9: () => {
    p2_9_profiles.length = 0;
    p2_9_profiles.push(...DEFAULT_P2_9.map((x) => ({ ...x })));
  },
};

function p1ClearStored(n) {
  return renderPracticeLabClearStored(
    `${practiceLabPath(1, n)}/reset`,
    practiceLabPath(1, n),
    "Сбросить записи этого задания?"
  );
}

function p1ClearUrl(n) {
  return renderPracticeLabClearUrl(practiceLabPath(1, n), "Сбросить URL и ввод на странице?");
}

function p2ClearStored(n) {
  return renderPracticeLabClearStored(
    `${practiceLabPath(2, n)}/reset`,
    practiceLabPath(2, n),
    "Сбросить записи этого задания?"
  );
}

function p2ClearUrl(n) {
  return renderPracticeLabClearUrl(practiceLabPath(2, n), "Сбросить URL и ввод на странице?");
}

function getCookie(req, name) {
  const raw = req.headers.cookie || "";
  const parts = raw.split(";").map((s) => s.trim());
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq) === name) return decodeURIComponent(part.slice(eq + 1));
  }
  return null;
}

function setP1Auth(res) {
  res.setHeader("Set-Cookie", `${P1_COOKIE}=1; Path=/practice/1; HttpOnly; SameSite=Lax`);
}

function clearP1Auth(res) {
  res.setHeader("Set-Cookie", `${P1_COOKIE}=; Path=/practice/1; Max-Age=0; HttpOnly`);
}

function isP1Authed(req) {
  return getCookie(req, P1_COOKIE) === "1";
}

function setP2Auth(res) {
  res.setHeader("Set-Cookie", `${P2_COOKIE}=1; Path=/practice/2; HttpOnly; SameSite=Lax`);
}

function clearP2Auth(res) {
  res.setHeader("Set-Cookie", `${P2_COOKIE}=; Path=/practice/2; Max-Age=0; HttpOnly`);
}

function isP2Authed(req) {
  return getCookie(req, P2_COOKIE) === "1";
}

function stars(level) {
  return "★".repeat(level) + "☆".repeat(10 - level);
}

function renderResearchBlock(c, esc) {
  if (!c.research || !c.research.length) return "";
  const items = c.research
    .map((item) => `<li>${esc(typeof item === "string" ? item : item.q)}</li>`)
    .join("");
  const codeRef = c.codeRef
    ? `<p class="practice-research__ref"><strong>Где смотреть в браузере:</strong> <code>${esc(c.codeRef)}</code></p>`
    : "";
  return `
    <section class="practice-research">
      <h2 class="practice-research__title">Часть B — разбор (запишите ответы)</h2>
      <p class="practice-research__lead">Ответы ищите только в браузере: DevTools (Network, Elements), Ctrl+U, href ссылок на странице. Исходники сервера не нужны.</p>
      ${codeRef}
      <ol class="practice-research__list">${items}</ol>
    </section>`;
}

function challengeIntro(c, esc, set = 1) {
  const typeLabel =
    c.type === "stored"
      ? "Stored XSS"
      : c.type === "reflected"
        ? "Reflected XSS"
        : c.type === "dom"
          ? "DOM-XSS"
          : "";
  const typeHtml = typeLabel
    ? `<span class="practice-task__type practice-task__type--${c.type}">${esc(typeLabel)}</span>`
    : "";
  const alertHint =
    set === 2 ? `alert('p2-${c.n}')` : c.research ? `alert('p1-${c.n}')` : `alert(1)`;

  if (!c.research || !c.research.length) {
    return `
    <p class="practice-task">
      <span class="practice-task__level">Сложность: ${stars(c.difficulty)} (${c.difficulty}/10)</span>
      ${typeHtml}
    </p>
    <p class="practice-goal"><strong>Цель:</strong> выполнить XSS (<code>${alertHint}</code> или <code>alert(1)</code>).</p>
    <p class="practice-brief">Сами найдите, <strong>куда</strong> попадает ввод (Ctrl+U, DevTools, эксперименты).</p>`;
  }

  const research = renderResearchBlock(c, esc);
  return `
    <p class="practice-task">
      <span class="practice-task__level">Сложность: ${stars(c.difficulty)} (${c.difficulty}/10)</span>
      ${typeHtml}
    </p>
    <section class="practice-parts">
      <p class="practice-goal"><strong>Часть A — exploit:</strong> выполнить XSS (<code>${alertHint}</code> или <code>alert(1)</code>).</p>
      <p class="practice-brief">Сами найдите, <strong>куда</strong> попадает ввод (форма, URL, hash, DevTools).</p>
      <p class="practice-brief"><strong>Часть B — разбор:</strong> ответьте на вопросы в блоке ниже по исходникам и поведению страницы.</p>
    </section>
    ${research}`;
}

function mountPractice(app, { escapeHtml, renderPracticeLayout }) {
  function practiceLayout({ showLogout = false, ...opts }) {
    const set = opts.set;
    const activeNum = opts.activeNum || 0;
    const returnTo = activeNum ? `/practice/${set}/${activeNum}` : `/practice/${set}`;
    const clearBtn = renderPracticeClearStored(`/practice/${set}/reset-stored`, returnTo);
    const logoutBtn = showLogout
      ? `<form class="practice-logout" method="POST" action="/practice/${set}/logout"><button type="submit" class="btn btn--danger">Выйти</button></form>`
      : "";
    const toolbar = `<div class="practice-toolbar">${clearBtn}${logoutBtn}</div>`;
    return renderPracticeLayout({ ...opts, content: toolbar + opts.content });
  }

  function gateP1(req, res, next) {
    if (OPEN_ACCESS || isP1Authed(req)) return next();
    const back = encodeURIComponent(req.originalUrl.split("?")[0]);
    res.redirect(`/practice/1/login?returnTo=${back}`);
  }

  // ——— ПРАКТИКА 1: auth ———
  app.get("/practice/1/login", (req, res) => {
    const returnTo = practiceLoginReturnPath(1, req.query.returnTo);
    if (OPEN_ACCESS || isP1Authed(req)) return res.redirect(returnTo);
    const err = req.query.err ? '<p class="practice-login__err">Неверный пароль</p>' : "";
    const safeReturn = escapeHtml(returnTo);
    res.send(
      renderPracticeLayout({
        set: 1,
        activeNum: 0,
        activeNavId: "practice1",
        title: "ПРАКТИКА 1",
        subtitle: "Доступ по паролю",
        headScript: `<script>
          (function () {
            if (!location.hash) return;
            try { sessionStorage.setItem("p1-login-hash", location.hash.slice(1)); } catch (e) {}
          })();
        </script>`,
        content: `
          <section class="practice-login">
            <p>10 заданий для студентов. Пароль выдаёт преподаватель.</p>
            ${err}
            <form method="POST" action="/practice/1/login">
              <input type="hidden" name="returnTo" value="${safeReturn}">
              <label>Пароль <input type="password" name="password" autocomplete="current-password" required></label>
              <button type="submit">Войти</button>
            </form>
          </section>`,
        skipStrip: true,
      })
    );
  });

  app.post("/practice/1/login", (req, res) => {
    const returnTo = practiceLoginReturnPath(1, req.body.returnTo);
    if ((req.body.password || "") === PRACTICE1_PASSWORD) {
      setP1Auth(res);
      return res.redirect(returnTo);
    }
    res.redirect(`/practice/1/login?err=1&returnTo=${encodeURIComponent(returnTo)}`);
  });

  app.post("/practice/1/logout", (req, res) => {
    clearP1Auth(res);
    res.redirect("/practice/1/login");
  });


  app.post("/practice/1/:num/reset", gateP1, (req, res) => {
    const num = parseInt(req.params.num, 10);
    if (P1_STORED_RESET[num]) P1_STORED_RESET[num]();
    practiceReturnRedirect(req, res, practiceLabPath(1, num));
  });

  app.post("/practice/1/reset-stored", gateP1, (req, res) => {
    resetPractice1Stored();
    const back = (req.body.returnTo || "/practice/1").trim();
    res.redirect(back.startsWith("/practice/1") ? back : "/practice/1");
  });

  // ——— ПРАКТИКА 1: оглавление ———
  app.get("/practice/1", gateP1, (req, res) => {
    const list = PRACTICE1.map(
      (c) => `<li class="practice-catalog__item">
        <span class="practice-catalog__n">${c.n}</span>
        <a href="/practice/1/${c.n}"><strong>${c.title}</strong></a>
        <span class="practice-catalog__meta">${stars(c.difficulty)}</span>
      </li>`
    ).join("");
    res.send(
      practiceLayout({
        set: 1,
        activeNum: 0,
        activeNavId: "practice1",
        title: "ПРАКТИКА 1",
        subtitle: "10 заданий — от простого к сложному",
        showLogout: true,
        content: `
          <section class="practice-intro">
            <p>Каждый уровень — <strong>две части</strong>: A) exploit (alert), B) разбор кода и типа XSS (вопросы на странице).</p>
            <p class="practice-intro__muted">Часть B — только браузер (Network, Elements, Ctrl+U). «Очистить» — сброс Stored-данных.</p>
          </section>
          <ul class="practice-catalog">${list}</ul>`,
      })
    );
  });

  // P1-1: stored bio in div
  app.get("/practice/1/1", gateP1, (req, res) => {
    const c = PRACTICE1[0];
    const cards = p1_1_cards
      .map(
        (x, i) => `<article class="practice-card">
          <p class="practice-card__label">Запись ${i + 1}</p>
          <div class="practice-card__bio">${x.bio}</div>
          <p class="practice-card__raw"><small>Сохранено на сервере (безопасный просмотр):</small> <code>${escapeHtml(x.bio)}</code></p>
        </article>`
      )
      .join("");
    res.send(
      practiceLayout({
        set: 1,
        activeNum: 1,
        activeNavId: "practice1",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 1)}${renderPracticeLabToolbar(p1ClearStored(1))}
          <section class="form">
            <h2>Ваша визитка</h2>
            <form method="POST" action="/practice/1/1/save">
              <label>О себе <textarea name="bio" rows="4" maxlength="800" required placeholder="Расскажите о себе…"></textarea></label>
              <button type="submit">Опубликовать</button>
            </form>
          </section>
          <section class="comments"><h2>Опубликовано</h2>${cards}</section>`,
      })
    );
  });
  app.post("/practice/1/1/save", gateP1, (req, res) => {
    const bio = (req.body.bio || "").trim().slice(0, 800);
    if (bio) p1_1_cards.push({ bio });
    res.redirect("/practice/1/1");
  });

  // P1-2: reflected tag in paragraph
  app.get("/practice/1/2", gateP1, (req, res) => {
    const c = PRACTICE1[1];
    const tag = (req.query.tag || "").trim().slice(0, 120);
    res.send(
      practiceLayout({
        set: 1,
        activeNum: 2,
        activeNavId: "practice1",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 1)}${renderPracticeLabToolbar(p1ClearUrl(2))}
          <section class="lab-context">
            <p>Карточки позиций на складе (открываются по ссылке):</p>
            <ul class="lab-context__links">
              <li><a href="/practice/1/2?tag=SKU-1001">SKU-1001 — коробка 12 кг</a></li>
              <li><a href="/practice/1/2?tag=SKU-2044">SKU-2044 — паллета</a></li>
            </ul>
          </section>
          <section class="output">
            ${tag ? `<p class="tag-line">Тег на складе: <strong>${tag}</strong></p>` : '<p class="empty">Выберите позицию по ссылке или добавьте ?tag= в URL</p>'}
          </section>`,
      })
    );
  });

  // P1-3: stored name in title attribute
  app.get("/practice/1/3", gateP1, (req, res) => {
    const c = PRACTICE1[2];
    const list = p1_3_contacts
      .map(
        (e) => `<li class="contact-row">
          <span class="contact-row__phone">${escapeHtml(e.phone)}</span>
          <span class="contact-row__name" title="${e.name}">${escapeHtml(e.name)}</span>
        </li>`
      )
      .join("");
    res.send(
      practiceLayout({
        set: 1,
        activeNum: 3,
        activeNavId: "practice1",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 1)}${renderPracticeLabToolbar(p1ClearStored(3))}
          <section class="form">
            <form method="POST" action="/practice/1/3/save">
              <label>Имя <input type="text" name="name" maxlength="80" required></label>
              <label>Телефон <input type="text" name="phone" maxlength="20" value="555-0100"></label>
              <button type="submit">Добавить</button>
            </form>
          </section>
          <ul class="contact-list">${list}</ul>`,
      })
    );
  });
  app.post("/practice/1/3/save", gateP1, (req, res) => {
    const name = (req.body.name || "").trim().slice(0, 80);
    const phone = escapeHtml((req.body.phone || "").trim().slice(0, 20));
    if (name) p1_3_contacts.push({ name, phone });
    res.redirect("/practice/1/3");
  });

  // P1-4: reflected in href
  app.get("/practice/1/4", gateP1, (req, res) => {
    const c = PRACTICE1[3];
    const link = (req.query.link || "").trim().slice(0, 200);
    res.send(
      practiceLayout({
        set: 1,
        activeNum: 4,
        activeNavId: "practice1",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 1)}${renderPracticeLabToolbar(p1ClearUrl(4))}
          <section class="lab-context">
            <p>Приглашения рассылаются ссылкой:</p>
            <ul class="lab-context__links">
              <li><a href="/practice/1/4?link=https://example.com/standup">Daily standup</a></li>
              <li><a href="/practice/1/4?link=https://example.com/demo-day">Demo day</a></li>
            </ul>
          </section>
          <section class="output">
            ${link ? `<p>Приглашение: <a class="invite-link" href="${link}">Перейти по ссылке</a></p>` : '<p class="empty">Откройте приглашение по ссылке выше или добавьте ?link= в URL</p>'}
          </section>`,
      })
    );
  });

  // P1-5: DOM hash city
  app.get("/practice/1/5", gateP1, (req, res) => {
    const c = PRACTICE1[4];
    res.send(
      practiceLayout({
        set: 1,
        activeNum: 5,
        activeNavId: "practice1",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 1)}${renderPracticeLabToolbar(p1ClearUrl(5))}
          <section class="lab-context">
            <p>Маршруты доставки:</p>
            <ul class="lab-context__links">
              <li><a href="/practice/1/5#city=${encodeURIComponent("New York")}">New York</a></li>
              <li><a href="/practice/1/5#city=${encodeURIComponent("Chicago")}">Chicago</a></li>
            </ul>
          </section>
          <section class="form">
            <form id="p15-form">
              <label>Город доставки <input type="text" id="p15-input" placeholder="New York" maxlength="120"></label>
              <button type="submit">Показать маршрут</button>
            </form>
          </section>
          <div id="p15-out" class="dom-out">—</div>
          <script>
          (function(){
            var out = document.getElementById("p15-out");
            var form = document.getElementById("p15-form");
            var input = document.getElementById("p15-input");
            function read() {
              var h = location.hash.replace(/^#/, "");
              if (!h) return "";
              return new URLSearchParams(h).get("city") || "";
            }
            function render(v) {
              if (!v) { out.textContent = "—"; return; }
              out.innerHTML = "Доставка в: <strong>" + v + "</strong>";
            }
            function syncInput(v) {
              if (input && document.activeElement !== input) input.value = v;
            }
            function run() {
              var v = read();
              syncInput(v);
              render(v);
            }
            try {
              var saved = sessionStorage.getItem("p1-login-hash");
              if (saved && !location.hash) {
                sessionStorage.removeItem("p1-login-hash");
                location.hash = saved;
              }
            } catch (e) {}
            run();
            window.addEventListener("hashchange", run);
            form.addEventListener("submit", function (e) {
              e.preventDefault();
              location.hash = "city=" + encodeURIComponent(input.value);
              render(input.value);
            });
          })();
          </script>`,
      })
    );
  });

  // P1-6: board title escaped, body not
  app.get("/practice/1/6", gateP1, (req, res) => {
    const c = PRACTICE1[5];
    const list = p1_6_board
      .map(
        (e) => `<article class="board-post">
          <h3>${escapeHtml(e.title)}</h3>
          <div class="board-post__body">${e.body}</div>
        </article>`
      )
      .join("");
    res.send(
      practiceLayout({
        set: 1,
        activeNum: 6,
        activeNavId: "practice1",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 1)}${renderPracticeLabToolbar(p1ClearStored(6))}
          <section class="form">
            <form method="POST" action="/practice/1/6/save">
              <label>Заголовок <input type="text" name="title" maxlength="60" required></label>
              <label>Текст <textarea name="body" rows="4" maxlength="600" required></textarea></label>
              <button type="submit">Разместить</button>
            </form>
          </section>
          <section>${list}</section>`,
      })
    );
  });
  app.post("/practice/1/6/save", gateP1, (req, res) => {
    const title = (req.body.title || "").trim().slice(0, 60);
    const body = (req.body.body || "").trim().slice(0, 600);
    if (title && body) p1_6_board.push({ title, body });
    res.redirect("/practice/1/6");
  });

  // P1-7: reflected promo in input value
  app.get("/practice/1/7", gateP1, (req, res) => {
    const c = PRACTICE1[6];
    const promo = (req.query.promo || "").trim().slice(0, 80);
    res.send(
      practiceLayout({
        set: 1,
        activeNum: 7,
        activeNavId: "practice1",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 1)}${renderPracticeLabToolbar(p1ClearUrl(7))}
          <section class="lab-context">
            <p>Промокоды (открываются по ссылке):</p>
            <ul class="lab-context__links">
              <li><a href="/practice/1/7?promo=SAVE10">SAVE10 — скидка 10%</a></li>
              <li><a href="/practice/1/7?promo=WELCOME">WELCOME — новичку</a></li>
            </ul>
          </section>
          <section class="output">
            ${
              promo
                ? `<p>Проверка промокода:</p>
            <input type="text" readonly class="coupon-field" value="${promo}">
            <p class="hint-inline">Промокод принят.</p>`
                : '<p class="empty">Выберите промокод по ссылке или добавьте ?promo= в URL</p>'
            }
          </section>`,
      })
    );
  });

  // P1-8: onmouseover attribute
  app.get("/practice/1/8", gateP1, (req, res) => {
    const c = PRACTICE1[7];
    const list = p1_8_team
      .map(
        (e) => `<span class="team-chip" onmouseover="pulse('${e.nick}')">${escapeHtml(e.nick)}</span>`
      )
      .join(" ");
    res.send(
      practiceLayout({
        set: 1,
        activeNum: 8,
        activeNavId: "practice1",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 1)}${renderPracticeLabToolbar(p1ClearStored(8))}
          <script>function pulse(n){ document.getElementById("p18-log").textContent = "hover: "+n; }</script>
          <section class="form">
            <form method="POST" action="/practice/1/8/save">
              <label>Ник в команде <input type="text" name="nick" maxlength="50" required></label>
              <button type="submit">Вступить</button>
            </form>
          </section>
          <p>Наведите на участника:</p>
          <div class="team-row">${list}</div>
          <p id="p18-log" class="hint-inline">—</p>`,
      })
    );
  });
  app.post("/practice/1/8/save", gateP1, (req, res) => {
    const nick = (req.body.nick || "").trim().slice(0, 50);
    if (nick) p1_8_team.push({ nick });
    res.redirect("/practice/1/8");
  });

  // P1-9: DOM document.write from search
  app.get("/practice/1/9", gateP1, (req, res) => {
    const c = PRACTICE1[8];
    res.send(
      practiceLayout({
        set: 1,
        activeNum: 9,
        activeNavId: "practice1",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 1)}${renderPracticeLabToolbar(p1ClearUrl(9))}
          <section class="lab-context">
            <p>Отслеживание заказа:</p>
            <ul class="lab-context__links">
              <li><a href="/practice/1/9?code=ORD-771">Заказ ORD-771</a></li>
              <li><a href="/practice/1/9?code=ORD-902">Заказ ORD-902</a></li>
            </ul>
          </section>
          <div id="p19-slot"></div>
          <script>
          (function(){
            var slot = document.getElementById("p19-slot");
            var q = new URLSearchParams(location.search).get("code") || "";
            slot.innerHTML = "";
            if (!q) return;
            document.write('<textarea readonly class="status-msg" rows="1">Статус: ' + q + '</textarea>');
          })();
          </script>`,
      })
    );
  });

  // P1-10: live preview innerHTML
  app.get("/practice/1/10", gateP1, (req, res) => {
    const c = PRACTICE1[9];
    res.send(
      practiceLayout({
        set: 1,
        activeNum: 10,
        activeNavId: "practice1",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 1)}${renderPracticeLabToolbar(renderPracticeLabClearUrl(practiceLabPath(1, 10), "Очистить превью и поле ввода?"))}
          <section class="form">
            <label>Черновик поста
              <textarea id="p110-in" rows="4" maxlength="500" placeholder="Введите разметку…"></textarea>
            </label>
          </section>
          <section class="output">
            <h2>Превью</h2>
            <div id="p110-preview" class="practice-preview">…</div>
          </section>
          <script>
          (function(){
            var ta = document.getElementById("p110-in");
            var prev = document.getElementById("p110-preview");
            function upd() { prev.innerHTML = ta.value || "…"; }
            ta.addEventListener("input", upd);
            upd();
          })();
          </script>`,
      })
    );
  });

  // ——— ПРАКТИКА 2: auth ———
  function gateP2(req, res, next) {
    if (OPEN_ACCESS || isP2Authed(req)) return next();
    res.redirect("/practice/2/login");
  }

  app.get("/practice/2/login", (req, res) => {
    if (OPEN_ACCESS || isP2Authed(req)) return res.redirect("/practice/2");
    const err = req.query.err ? '<p class="practice-login__err">Неверный пароль</p>' : "";
    res.send(
      renderPracticeLayout({
        set: 2,
        activeNum: 0,
        activeNavId: "practice2",
        title: "ПРАКТИКА 2",
        subtitle: "Доступ по паролю",
        content: `
          <section class="practice-login">
            <p>10 продвинутых заданий. Пароль выдаёт преподаватель.</p>
            ${err}
            <form method="POST" action="/practice/2/login">
              <label>Пароль <input type="password" name="password" autocomplete="current-password" required></label>
              <button type="submit">Войти</button>
            </form>
          </section>`,
        skipStrip: true,
      })
    );
  });

  app.post("/practice/2/login", (req, res) => {
    if ((req.body.password || "") === PRACTICE2_PASSWORD) {
      setP2Auth(res);
      return res.redirect("/practice/2");
    }
    res.redirect("/practice/2/login?err=1");
  });

  app.post("/practice/2/logout", (req, res) => {
    clearP2Auth(res);
    res.redirect("/practice/2/login");
  });


  app.post("/practice/2/:num/reset", gateP2, (req, res) => {
    const num = parseInt(req.params.num, 10);
    if (P2_STORED_RESET[num]) P2_STORED_RESET[num]();
    practiceReturnRedirect(req, res, practiceLabPath(2, num));
  });

  app.post("/practice/2/reset-stored", gateP2, (req, res) => {
    resetPractice2Stored();
    const back = (req.body.returnTo || "/practice/2").trim();
    res.redirect(back.startsWith("/practice/2") ? back : "/practice/2");
  });

  app.get("/practice/2", gateP2, (req, res) => {
    const list = PRACTICE2.map(
      (c) => `<li class="practice-catalog__item">
        <span class="practice-catalog__n">${c.n}</span>
        <a href="/practice/2/${c.n}"><strong>${c.title}</strong></a>
        <span class="practice-catalog__meta">${stars(c.difficulty)}</span>
      </li>`
    ).join("");
    res.send(
      practiceLayout({
        set: 2,
        activeNum: 0,
        activeNavId: "practice2",
        title: "ПРАКТИКА 2",
        subtitle: "Продвинутый набор — 10 уровней",
        showLogout: true,
        content: `
          <p class="practice-intro__muted">«Очистить» — сброс всех записей, сохранённых на сервере в этой практике.</p>
          <ul class="practice-catalog">${list}</ul>`,
      })
    );
  });

  // P2-1: blacklist script/onclick
  function filterP2_1(input) {
    return String(input)
      .replace(/<script/gi, "")
      .replace(/<\/script/gi, "")
      .replace(/onclick/gi, "");
  }

  app.get("/practice/2/1", gateP2, (req, res) => {
    const c = PRACTICE2[0];
    const raw = (req.query.q || "").trim().slice(0, 200);
    const out = filterP2_1(raw);
    res.send(
      practiceLayout({
        set: 2,
        activeNum: 1,
        activeNavId: "practice2",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 2)}${renderPracticeLabToolbar(p2ClearUrl(1))}
          <section class="output">${out ? `<p>Ответ: ${out}</p>` : '<p class="empty">—</p>'}</section>`,
      })
    );
  });

  // P2-2: alphanumeric filter in log only; raw value in attribute
  app.get("/practice/2/2", gateP2, (req, res) => {
    const c = PRACTICE2[1];
    const raw = (req.query.id || "").trim().slice(0, 80);
    const filtered = raw.replace(/[^a-zA-Z0-9]/g, "");
    res.send(
      practiceLayout({
        set: 2,
        activeNum: 2,
        activeNavId: "practice2",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 2)}${renderPracticeLabToolbar(p2ClearUrl(2))}
          <section class="output">
            <p>Карточка пользователя:</p>
            <input type="text" class="hello-input" readonly value="${raw}">
            <p class="practice-log-line">Лог: <code>${escapeHtml(filtered || "—")}</code></p>
          </section>`,
      })
    );
  });

  // P2-3: strip < and > only - use javascript: in href
  app.get("/practice/2/3", gateP2, (req, res) => {
    const c = PRACTICE2[2];
    const list = p2_3_links
      .map((e) => {
        const label = escapeHtml(e.label);
        const url = e.url.replace(/</g, "").replace(/>/g, "");
        return `<li><a href="${url}">${label}</a></li>`;
      })
      .join("");
    res.send(
      practiceLayout({
        set: 2,
        activeNum: 3,
        activeNavId: "practice2",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 2)}${renderPracticeLabToolbar(p2ClearStored(3))}
          <section class="form">
            <form method="POST" action="/practice/2/3/save">
              <label>Название <input type="text" name="label" maxlength="40" required></label>
              <label>URL <input type="text" name="url" maxlength="200" required></label>
              <button type="submit">Добавить</button>
            </form>
          </section>
          <ul>${list}</ul>`,
      })
    );
  });
  app.post("/practice/2/3/save", gateP2, (req, res) => {
    const label = (req.body.label || "").trim().slice(0, 40);
    let url = (req.body.url || "").trim().slice(0, 200);
    url = url.replace(/</g, "").replace(/>/g, "");
    if (label && url) p2_3_links.push({ label, url });
    res.redirect("/practice/2/3");
  });

  // P2-4: replace alert before innerHTML
  app.get("/practice/2/4", gateP2, (req, res) => {
    const c = PRACTICE2[3];
    res.send(
      practiceLayout({
        set: 2,
        activeNum: 4,
        activeNavId: "practice2",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 2)}${renderPracticeLabToolbar(p2ClearUrl(4))}
          <div id="p24-out" class="dom-out">—</div>
          <script>
          (function(){
            var out = document.getElementById("p24-out");
            var q = new URLSearchParams(location.search).get("c") || "";
            function sanitize(s) { return s.replace(/alert/gi, ""); }
            function render(v) {
              if (!v) { out.textContent = "—"; return; }
              out.innerHTML = sanitize(v);
            }
            render(q);
          })();
          </script>`,
      })
    );
  });

  // P2-5: escape < but not " in attribute
  app.get("/practice/2/5", gateP2, (req, res) => {
    const c = PRACTICE2[4];
    const raw = (req.query.color || "").trim().slice(0, 60);
    const partial = raw.replace(/</g, "&lt;");
    res.send(
      practiceLayout({
        set: 2,
        activeNum: 5,
        activeNavId: "practice2",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 2)}${renderPracticeLabToolbar(p2ClearUrl(5))}
          <section class="output">
            <p>Тема: <span class="theme-swatch" style="color: ${partial}">■■■</span></p>
            <input type="hidden" name="x" value="${partial}">
          </section>`,
      })
    );
  });

  // P2-6: filename in img src
  app.get("/practice/2/6", gateP2, (req, res) => {
    const c = PRACTICE2[5];
    const list = p2_6_files
      .map(
        (f) => `<figure class="file-thumb">
          <img src="/practice/assets/${f.filename}" alt="${escapeHtml(f.filename)}" width="120" height="80">
          <figcaption>${escapeHtml(f.filename)}</figcaption>
        </figure>`
      )
      .join("");
    res.send(
      practiceLayout({
        set: 2,
        activeNum: 6,
        activeNavId: "practice2",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 2)}${renderPracticeLabToolbar(p2ClearStored(6))}
          <section class="form">
            <form method="POST" action="/practice/2/6/save">
              <label>Имя файла <input type="text" name="filename" maxlength="80" required placeholder="x.jpg"></label>
              <button type="submit">Загрузить (имитация)</button>
            </form>
          </section>
          <div class="file-grid">${list || '<p class="empty">Нет файлов</p>'}</div>`,
      })
    );
  });
  app.post("/practice/2/6/save", gateP2, (req, res) => {
    const filename = (req.body.filename || "").trim().slice(0, 80);
    if (filename) p2_6_files.push({ filename });
    res.redirect("/practice/2/6");
  });

  // Placeholder image for broken src (optional)
  app.get("/practice/assets/:name", (req, res) => {
    res.status(404).type("text/plain").send("no file");
  });

  // P2-7: base64 hash -> innerHTML
  app.get("/practice/2/7", gateP2, (req, res) => {
    const c = PRACTICE2[6];
    res.send(
      practiceLayout({
        set: 2,
        activeNum: 7,
        activeNavId: "practice2",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 2)}${renderPracticeLabToolbar(p2ClearUrl(7))}
          <div id="p27-out" class="dom-out">—</div>
          <script>
          (function(){
            var out = document.getElementById("p27-out");
            function run() {
              var h = location.hash.replace(/^#/, "");
              var b64 = new URLSearchParams(h).get("b64");
              if (!b64) { out.textContent = "—"; return; }
              try {
                var decoded = atob(b64);
                out.innerHTML = "Декодировано: " + decoded;
              } catch (e) {
                out.textContent = "Ошибка Base64";
              }
            }
            run();
            window.addEventListener("hashchange", run);
          })();
          </script>`,
      })
    );
  });

  // P2-8: theme in script object
  app.get("/practice/2/8", gateP2, (req, res) => {
    const c = PRACTICE2[7];
    const blocks = p2_8_themes
      .map((t) => `<script>var userTheme = { "skin": "${t.theme}" };</script>`)
      .join("\n");
    res.send(
      practiceLayout({
        set: 2,
        activeNum: 8,
        activeNavId: "practice2",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 2)}${renderPracticeLabToolbar(p2ClearStored(8))}
          <section class="form">
            <form method="POST" action="/practice/2/8/save">
              <label>Тема <input type="text" name="theme" maxlength="40" required></label>
              <button type="submit">Применить</button>
            </form>
          </section>
          ${blocks}`,
      })
    );
  });
  app.post("/practice/2/8/save", gateP2, (req, res) => {
    const theme = (req.body.theme || "").trim().slice(0, 40);
    if (theme) p2_8_themes.push({ theme });
    res.redirect("/practice/2/8");
  });

  // P2-9: email safe, nick in data-user attribute
  app.get("/practice/2/9", gateP2, (req, res) => {
    const c = PRACTICE2[8];
    const list = p2_9_profiles
      .map(
        (p) => `<div class="profile-card" data-user="${p.nick}">
          <p class="profile-card__email">${escapeHtml(p.email)}</p>
          <p class="profile-card__nick">${escapeHtml(p.nick)}</p>
        </div>`
      )
      .join("");
    res.send(
      practiceLayout({
        set: 2,
        activeNum: 9,
        activeNavId: "practice2",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 2)}${renderPracticeLabToolbar(p2ClearStored(9))}
          <section class="form">
            <form method="POST" action="/practice/2/9/save">
              <label>E-mail <input type="email" name="email" maxlength="80" required></label>
              <label>Ник <input type="text" name="nick" maxlength="60" required></label>
              <button type="submit">Создать</button>
            </form>
          </section>
          ${list}`,
      })
    );
  });
  app.post("/practice/2/9/save", gateP2, (req, res) => {
    const email = (req.body.email || "").trim().slice(0, 80);
    const nick = (req.body.nick || "").trim().slice(0, 60);
    if (email && nick) p2_9_profiles.push({ email, nick });
    res.redirect("/practice/2/9");
  });

  // P2-10: iframe src from query
  app.get("/practice/2/10", gateP2, (req, res) => {
    const c = PRACTICE2[9];
    const page = (req.query.page || "").trim().slice(0, 300);
    const iframe = page
      ? `<iframe class="practice-frame" title="widget" src="${page}" width="100%" height="200"></iframe>`
      : '<p class="empty">—</p>';
    res.send(
      practiceLayout({
        set: 2,
        activeNum: 10,
        activeNavId: "practice2",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c, escapeHtml, 2)}${renderPracticeLabToolbar(p2ClearUrl(10))}
          <section class="form">
            <form method="GET" action="/practice/2/10">
              <label>page <input type="text" name="page" value="${escapeHtml(page)}" maxlength="300"></label>
              <button type="submit">Встроить</button>
            </form>
          </section>
          <section class="output">${iframe}</section>`,
      })
    );
  });

}

module.exports = { mountPractice, PRACTICE1_PASSWORD, PRACTICE2_PASSWORD };
