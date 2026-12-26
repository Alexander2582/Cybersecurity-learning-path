/**
 * ПРАКТИКА 3 — XSS + exfil cookie на webhook (учебный «сервер атакующего»).
 */

const { OPEN_ACCESS } = require("./lab-config");

const PRACTICE3_PASSWORD = "xss3hook99";
const P3_COOKIE = "p3auth";

/** Временно скрыть колонку «Время» в журнале webhook (вернуть: false) */
const HIDE_TIMESTAMPS = true;

const PRACTICE3 = [
  { n: 1, title: "Почта поддержки", difficulty: 1 },
  { n: 2, title: "Поиск заказа", difficulty: 2 },
  { n: 3, title: "Заметка в hash", difficulty: 3 },
  { n: 4, title: "Имя оператора", difficulty: 4 },
  { n: 5, title: "Редирект", difficulty: 5 },
  { n: 6, title: "Статус (DOM)", difficulty: 6 },
];

const GIF_1X1 = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

const DEFAULT_P3_1 = [{ body: "Опишите проблему. Цель — отправить cookie на webhook." }];
const DEFAULT_P3_4 = [{ name: "Оператор" }];

let p3_1_tickets = DEFAULT_P3_1.map((x) => ({ ...x }));
let p3_4_ops = DEFAULT_P3_4.map((x) => ({ ...x }));
const vaultCaptures = [];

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

function setP3Auth(res) {
  res.append("Set-Cookie", `${P3_COOKIE}=1; Path=/practice/3; HttpOnly; SameSite=Lax`);
}

function clearP3Auth(res) {
  res.append("Set-Cookie", `${P3_COOKIE}=; Path=/practice/3; Max-Age=0; HttpOnly`);
}

function isP3Authed(req) {
  return getCookie(req, P3_COOKIE) === "1";
}

function applyVictimCookies(res) {
  res.append("Set-Cookie", "vault_session=PRACTICE3_STOLEN_ME; Path=/practice/3; SameSite=Lax");
  res.append("Set-Cookie", "vault_role=student; Path=/practice/3; SameSite=Lax");
  res.append("Set-Cookie", "vault_flag=demo_secret_42; Path=/practice/3; SameSite=Lax");
}

function hookBase(req) {
  const proto = req.headers["x-forwarded-proto"] || req.protocol || "http";
  const host = req.get("host") || "localhost:3847";
  return `${proto}://${host}/practice/3/hook`;
}

function recordCapture(req) {
  const c = (req.query.c || req.query.cookie || req.body?.c || "").trim().slice(0, 2000);
  if (!c) return false;
  vaultCaptures.unshift({
    at: new Date().toISOString(),
    cookie: c,
    lab: String(req.query.lab || req.query.l || "—").slice(0, 20),
    page: String(req.query.page || req.query.p || "").slice(0, 120),
    referer: String(req.headers.referer || "").slice(0, 200),
    ua: String(req.headers["user-agent"] || "").slice(0, 120),
  });
  if (vaultCaptures.length > 150) vaultCaptures.length = 150;
  return true;
}

function stars(level) {
  return "★".repeat(level) + "☆".repeat(10 - level);
}

function p3TimingNotice() {
  return `<aside class="p3-timing-notice" role="note">
    <strong>Если в журнале webhook пусто:</strong> иногда <code>document.cookie</code> доступны только после повторной загрузки страницы.
    Нажмите кнопку отправки/поиска <strong>ещё раз</strong> или обновите страницу (<kbd>F5</kbd>), затем снова откройте URL с вашим payload.
  </aside>`;
}

function challengeIntro(c) {
  return `
    <p class="practice-task"><span class="practice-task__level">Сложность: ${stars(c.difficulty)} (${c.difficulty}/6)</span></p>
    <p class="practice-goal"><strong>Цель:</strong> XSS → отправить <code>document.cookie</code> на webhook атакующего. Успех — новая строка в <a href="/practice/3#vault">журнале webhook</a>.</p>
    <p class="practice-brief">На этой практике у вас есть учебные cookie (<code>vault_*</code>). Их нужно «украсть», а не только вызвать <code>alert</code>.</p>
    ${p3TimingNotice()}`;
}

/** Повторный запуск XSS/exfil после появления vault_* в document.cookie (обход «срабатывает со 2-го раза»). */
function p3ExfilRetryScript() {
  return `<script>
(function(){
  function ready() { return document.cookie.indexOf("vault_session=") !== -1; }
  function bump() {
    if (!ready()) return;
    if (typeof window.__p31inject === "function") window.__p31inject();
    if (typeof window.__p32payload === "string") {
      var o = document.getElementById("p32-out");
      if (o) o.innerHTML = window.__p32payload;
    }
    if (typeof window.__p33render === "function") window.__p33render();
    if (typeof window.__p36render === "function") window.__p36render();
    document.querySelectorAll("img").forEach(function(img) {
      var s = (img.getAttribute("src") || "").toLowerCase();
      if (s === "x") img.src = "x";
    });
    document.querySelectorAll("[onerror]").forEach(function(el) {
      try { el.dispatchEvent(new Event("error", { bubbles: true })); } catch (e) {}
    });
  }
  function schedule() {
    bump();
    setTimeout(bump, 0);
    setTimeout(bump, 100);
    setTimeout(bump, 350);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", schedule);
  else schedule();
})();
</script>`;
}

function renderHookBox(req, labNum, escapeHtml) {
  const base = hookBase(req);
  const url = `${base}?lab=${labNum}&c=`;
  const enc = escapeHtml(url);
  return `
    <section class="webhook-box">
      <h2>Webhook атакующего</h2>
      <p class="webhook-box__lead">В payload подставьте отправку cookie, например через <code>fetch</code> или <code>new Image().src=…</code>. В конец URL добавьте <code>encodeURIComponent(document.cookie)</code>.</p>
      <pre class="webhook-url" id="hook-url-${labNum}">${enc}<span class="webhook-url__hint">+ document.cookie</span></pre>
      <p class="webhook-box__copy">
        <button type="button" class="btn btn--secondary webhook-copy" data-copy="${enc}">Копировать базовый URL</button>
      </p>
    </section>
    <script>
    (function(){
      document.querySelectorAll(".webhook-copy").forEach(function(btn){
        btn.addEventListener("click", function(){
          var t = btn.getAttribute("data-copy") || "";
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(t).then(function(){ btn.textContent = "Скопировано"; });
          } else { prompt("Скопируйте URL:", t); }
        });
      });
    })();
    </script>`;
}

function renderVaultSection(entries, escapeHtml) {
  if (!entries.length) {
    return `<section class="webhook-vault" id="vault">
      <h2>Журнал webhook</h2>
      <p class="empty">Пока пусто. После успешного XSS здесь появятся украденные cookie.</p>
    </section>`;
  }
  const timeHeader = HIDE_TIMESTAMPS ? "" : "<th>Время</th>";
  const rows = entries
    .map((e) => {
      const timeCell = HIDE_TIMESTAMPS
        ? ""
        : `<td><time datetime="${escapeHtml(e.at)}">${escapeHtml(e.at.replace("T", " ").slice(0, 19))}</time></td>`;
      return `<tr>
        ${timeCell}
        <td>${escapeHtml(e.lab)}</td>
        <td><code class="vault-cookie">${escapeHtml(e.cookie)}</code></td>
        <td class="vault-meta">${escapeHtml(e.page || e.referer || "—")}</td>
      </tr>`;
    })
    .join("");
  return `<section class="webhook-vault" id="vault">
    <h2>Журнал webhook (сервер атакующего)</h2>
    <p class="webhook-vault__count">Записей: <strong>${entries.length}</strong></p>
    <div class="vault-table-wrap">
      <table class="vault-table">
        <thead><tr>${timeHeader}<th>lab</th><th>Cookie</th><th>Откуда</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </section>`;
}

function renderPracticeClearVault(action, returnTo) {
  return `<form class="clear-form practice-clear" method="POST" action="${action}" onsubmit="return confirm('Очистить журнал webhook?')">
    <input type="hidden" name="returnTo" value="${String(returnTo).replace(/"/g, "&quot;")}">
    <button type="submit" class="btn btn--danger">Очистить журнал webhook</button>
  </form>`;
}

function renderP3LabClearUrl(href) {
  return `<a href="${href}" class="btn btn--secondary practice-clear-link" onclick="return confirm('Сбросить URL и ввод на странице?')">Очистить</a>`;
}

function renderP3LabClearStored(action, returnTo) {
  return `<form class="clear-form practice-clear practice-clear--lab" method="POST" action="${action}" onsubmit="return confirm('Сбросить записи этого задания?')">
    <input type="hidden" name="returnTo" value="${String(returnTo).replace(/"/g, "&quot;")}">
    <button type="submit" class="btn btn--danger">Очистить</button>
  </form>`;
}

function renderP3LabToolbar(clearHtml) {
  return clearHtml ? `<div class="practice-lab-toolbar">${clearHtml}</div>` : "";
}

function renderVaultBlock(entries, escapeHtml, returnTo) {
  return `
    <div class="vault-block-toolbar">
      ${renderPracticeClearVault("/practice/3/clear-vault", returnTo)}
    </div>
    ${renderVaultSection(entries, escapeHtml)}`;
}

function resetPractice3Stored() {
  p3_1_tickets.length = 0;
  p3_1_tickets.push(...DEFAULT_P3_1.map((x) => ({ ...x })));
  p3_4_ops.length = 0;
  p3_4_ops.push(...DEFAULT_P3_4.map((x) => ({ ...x })));
}

/** Cookie vault_* доступны document.cookie до XSS в том же ответе (Set-Cookie из заголовков иногда позже onerror). */
function p3CookieSeedScript() {
  return `<script>
(function () {
  var p = "/practice/3", s = "SameSite=Lax";
  document.cookie = "vault_session=PRACTICE3_STOLEN_ME; path=" + p + "; " + s;
  document.cookie = "vault_role=student; path=" + p + "; " + s;
  document.cookie = "vault_flag=demo_secret_42; path=" + p + "; " + s;
})();
</script>`;
}

function mountPractice3(app, { escapeHtml, renderPracticeLayout: renderPracticeLayoutBase }) {
  function renderPracticeLayout(opts) {
    if (opts.set === 3 && !opts.skipCookieSeed) {
      opts = { ...opts, headScript: p3CookieSeedScript() };
    }
    return renderPracticeLayoutBase(opts);
  }

  function gateP3(req, res, next) {
    if (OPEN_ACCESS || isP3Authed(req)) {
      applyVictimCookies(res);
      return next();
    }
    res.redirect("/practice/3/login");
  }

  // Webhook — без авторизации (запрос идёт из браузера жертвы)
  app.get("/practice/3/hook", (req, res) => {
    recordCapture(req);
    res.setHeader("Cache-Control", "no-store");
    res.type("image/gif").send(GIF_1X1);
  });

  app.get("/practice/3/login", (req, res) => {
    if (OPEN_ACCESS || isP3Authed(req)) return res.redirect("/practice/3");
    const err = req.query.err ? '<p class="practice-login__err">Неверный пароль</p>' : "";
    res.send(
      renderPracticeLayout({
        set: 3,
        activeNum: 0,
        activeNavId: "practice3",
        title: "ПРАКТИКА 3",
        subtitle: "Webhook · кража cookie",
        content: `
          <section class="practice-login">
            <p>XSS с отправкой cookie на учебный webhook (имитация сервера хакера).</p>
            ${err}
            <form method="POST" action="/practice/3/login">
              <label>Пароль <input type="password" name="password" autocomplete="current-password" required></label>
              <button type="submit">Войти</button>
            </form>
          </section>`,
        skipStrip: true,
        skipCookieSeed: true,
      })
    );
  });

  app.post("/practice/3/login", (req, res) => {
    if ((req.body.password || "") === PRACTICE3_PASSWORD) {
      setP3Auth(res);
      applyVictimCookies(res);
      return res.redirect("/practice/3");
    }
    res.redirect("/practice/3/login?err=1");
  });

  app.post("/practice/3/logout", (req, res) => {
    clearP3Auth(res);
    res.redirect("/practice/3/login");
  });

  app.post("/practice/3/clear-vault", gateP3, (req, res) => {
    vaultCaptures.length = 0;
    const back = (req.body.returnTo || "/practice/3").trim();
    res.redirect(back.startsWith("/practice/3") ? back : "/practice/3");
  });

  app.post("/practice/3/reset-stored", gateP3, (req, res) => {
    resetPractice3Stored();
    const back = (req.body.returnTo || "/practice/3").trim();
    res.redirect(back.startsWith("/practice/3") ? back : "/practice/3");
  });

  app.post("/practice/3/:num/reset", gateP3, (req, res) => {
    const num = parseInt(req.params.num, 10);
    if (num === 1) {
      p3_1_tickets.length = 0;
      p3_1_tickets.push(...DEFAULT_P3_1.map((x) => ({ ...x })));
    } else if (num === 4) {
      p3_4_ops.length = 0;
      p3_4_ops.push(...DEFAULT_P3_4.map((x) => ({ ...x })));
    }
    const back = (req.body.returnTo || `/practice/3/${num}`).trim();
    res.redirect(back.startsWith("/practice/3") ? back : `/practice/3/${num}`);
  });

  app.get("/practice/3", gateP3, (req, res) => {
    const list = PRACTICE3.map(
      (c) => `<li class="practice-catalog__item">
        <span class="practice-catalog__n">${c.n}</span>
        <a href="/practice/3/${c.n}"><strong>${c.title}</strong></a>
        <span class="practice-catalog__meta">${stars(c.difficulty)}</span>
      </li>`
    ).join("");
    res.send(
      renderPracticeLayout({
        set: 3,
        activeNum: 0,
        activeNavId: "practice3",
        title: "ПРАКТИКА 3 — Webhook",
        subtitle: "Украсть cookie и увидеть их в журнале ниже",
        content: `
          <div class="practice-toolbar">
            ${renderPracticeClearStoredP3("/practice/3/reset-stored", "/practice/3")}
            <form class="practice-logout" method="POST" action="/practice/3/logout"><button type="submit" class="btn btn--danger">Выйти</button></form>
          </div>
          ${renderHookBox(req, "0", escapeHtml)}
          ${p3TimingNotice()}
          <ul class="practice-catalog">${list}</ul>
          ${renderVaultBlock(vaultCaptures, escapeHtml, "/practice/3")}
          <p class="practice-intro__muted">Обновите страницу после атаки, чтобы увидеть новые cookie в журнале. Webhook: <code>GET /practice/3/hook?lab=N&amp;c=…</code></p>`,
      })
    );
  });

  // P3-1 Stored HTML (тикеты вставляются скриптом после cookie в &lt;head&gt;)
  app.get("/practice/3/1", gateP3, (req, res) => {
    const c = PRACTICE3[0];
    const ticketBodies = JSON.stringify(p3_1_tickets.map((t) => t.body));
    res.send(
      renderPracticeLayout({
        set: 3,
        activeNum: 1,
        activeNavId: "practice3",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c)}${renderP3LabToolbar(renderP3LabClearStored("/practice/3/1/reset", "/practice/3/1"))}${renderHookBox(req, "1", escapeHtml)}
          <section class="form">
            <form method="POST" action="/practice/3/1/save">
              <label>Сообщение <textarea name="body" rows="4" maxlength="800" required></textarea></label>
              <button type="submit">Отправить</button>
            </form>
          </section>
          <section class="comments"><h2>Тикеты</h2><div id="p31-tickets"></div></section>
          <script>
          (function () {
            var bodies = ${ticketBodies};
            window.__p31inject = function () {
              var root = document.getElementById("p31-tickets");
              if (!root) return;
              root.innerHTML = bodies.map(function (body, i) {
                return '<article class="practice-card"><p class="practice-card__label">#' + (i + 1)
                  + '</p><div class="practice-card__bio">' + body + '</div></article>';
              }).join("");
            };
            window.__p31inject();
          })();
          </script>
          ${renderVaultBlock(vaultCaptures.slice(0, 5), escapeHtml, "/practice/3/1")}
          ${p3ExfilRetryScript()}`,
      })
    );
  });
  app.post("/practice/3/1/save", gateP3, (req, res) => {
    const body = (req.body.body || "").trim().slice(0, 800);
    if (body) p3_1_tickets.push({ body });
    res.redirect("/practice/3/1");
  });

  // P3-2 Reflected (отложенная вставка q — cookie уже в document.cookie до XSS)
  app.get("/practice/3/2", gateP3, (req, res) => {
    const c = PRACTICE3[1];
    const q = (req.query.q || "").trim().slice(0, 200);
    const reflectedBlock = q
      ? `<section class="output">
          <p>Заказ:</p>
          <div id="p32-out"><strong class="empty">Загрузка…</strong></div>
          <script>
          (function () {
            window.__p32payload = ${JSON.stringify(q)};
            document.getElementById("p32-out").innerHTML = window.__p32payload;
          })();
          </script>
        </section>`
      : '<section class="output"><p class="empty">Введите запрос</p></section>';
    res.send(
      renderPracticeLayout({
        set: 3,
        activeNum: 2,
        activeNavId: "practice3",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c)}${renderP3LabToolbar(renderP3LabClearUrl("/practice/3/2"))}${renderHookBox(req, "2", escapeHtml)}
          <section class="form">
            <form method="GET" action="/practice/3/2">
              <label>Номер заказа <input type="text" name="q" value="${escapeHtml(q)}" maxlength="200"></label>
              <button type="submit">Найти</button>
            </form>
          </section>
          ${reflectedBlock}
          ${renderVaultBlock(vaultCaptures.slice(0, 5), escapeHtml, "/practice/3/2")}
          ${p3ExfilRetryScript()}`,
      })
    );
  });

  // P3-3 DOM hash
  app.get("/practice/3/3", gateP3, (req, res) => {
    const c = PRACTICE3[2];
    res.send(
      renderPracticeLayout({
        set: 3,
        activeNum: 3,
        activeNavId: "practice3",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c)}${renderP3LabToolbar(renderP3LabClearUrl("/practice/3/3"))}${renderHookBox(req, "3", escapeHtml)}
          <section class="form">
            <form id="p33-form">
              <label>Заметка <input type="text" id="p33-in" maxlength="300"></label>
              <button type="submit">Показать</button>
            </form>
          </section>
          <div id="p33-out" class="dom-out">—</div>
          ${renderVaultBlock(vaultCaptures.slice(0, 5), escapeHtml, "/practice/3/3")}
          <script>
          (function(){
            var form = document.getElementById("p33-form");
            var input = document.getElementById("p33-in");
            var out = document.getElementById("p33-out");
            function read(){
              var h = location.hash.replace(/^#/, "");
              if (!h.startsWith("note=")) return "";
              var raw = h.slice(5);
              try { return decodeURIComponent(raw); } catch (e) { return raw; }
            }
            function render(v){ if(!v){ out.textContent="Пусто (#note=)"; return; } out.innerHTML="<p>"+v+"</p>"; }
            window.__p33render = function(){ input.value = read(); render(input.value); };
            window.__p33render();
            form.addEventListener("submit", function(e){ e.preventDefault(); location.hash="note="+encodeURIComponent(input.value); render(input.value); });
          })();
          </script>
          ${p3ExfilRetryScript()}`,
      })
    );
  });

  // P3-4 Stored title
  app.get("/practice/3/4", gateP3, (req, res) => {
    const c = PRACTICE3[3];
    const list = p3_4_ops
      .map(
        (o) =>
          `<li><span class="op-chip" title="${o.name}">${escapeHtml(o.name)}</span></li>`
      )
      .join("");
    res.send(
      renderPracticeLayout({
        set: 3,
        activeNum: 4,
        activeNavId: "practice3",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c)}${renderP3LabToolbar(renderP3LabClearStored("/practice/3/4/reset", "/practice/3/4"))}${renderHookBox(req, "4", escapeHtml)}
          <section class="form">
            <form method="POST" action="/practice/3/4/save">
              <label>Имя <input type="text" name="name" maxlength="200" required></label>
              <button type="submit">Добавить</button>
            </form>
          </section>
          <ul class="op-list">${list}</ul>
          ${renderVaultBlock(vaultCaptures.slice(0, 5), escapeHtml, "/practice/3/4")}
          ${p3ExfilRetryScript()}`,
      })
    );
  });
  app.post("/practice/3/4/save", gateP3, (req, res) => {
    const name = (req.body.name || "").trim().slice(0, 200);
    if (name) p3_4_ops.push({ name });
    res.redirect("/practice/3/4");
  });

  // P3-5 Reflected href
  app.get("/practice/3/5", gateP3, (req, res) => {
    const c = PRACTICE3[4];
    const next = (req.query.next || "").trim().slice(0, 300);
    res.send(
      renderPracticeLayout({
        set: 3,
        activeNum: 5,
        activeNavId: "practice3",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c)}${renderP3LabToolbar(renderP3LabClearUrl("/practice/3/5"))}${renderHookBox(req, "5", escapeHtml)}
          <section class="form">
            <form method="GET" action="/practice/3/5">
              <label>Куда перейти <input type="text" name="next" value="${escapeHtml(next)}" maxlength="300"></label>
              <button type="submit">OK</button>
            </form>
          </section>
          <section class="output">${next ? `<p><a href="${next}">Продолжить</a></p>` : ""}</section>
          ${renderVaultBlock(vaultCaptures.slice(0, 5), escapeHtml, "/practice/3/5")}
          ${p3ExfilRetryScript()}`,
      })
    );
  });

  // P3-6 DOM search
  app.get("/practice/3/6", gateP3, (req, res) => {
    const c = PRACTICE3[5];
    res.send(
      renderPracticeLayout({
        set: 3,
        activeNum: 6,
        activeNavId: "practice3",
        title: `Задание ${c.n} — ${c.title}`,
        content: `${challengeIntro(c)}${renderP3LabToolbar(renderP3LabClearUrl("/practice/3/6"))}${renderHookBox(req, "6", escapeHtml)}
          <section class="form">
            <form id="p36-form">
              <label>Код <input type="text" id="p36-in" maxlength="200"></label>
              <button type="submit">Показать</button>
            </form>
          </section>
          <div id="p36-out" class="dom-out">—</div>
          ${renderVaultBlock(vaultCaptures.slice(0, 5), escapeHtml, "/practice/3/6")}
          <script>
          (function(){
            var form = document.getElementById("p36-form");
            var input = document.getElementById("p36-in");
            var out = document.getElementById("p36-out");
            var q = new URLSearchParams(location.search).get("s") || "";
            function render(v){ if(!v){ out.textContent="Нет ?s="; return; } out.innerHTML="Статус: "+v; }
            window.__p36render = function(){ var s = new URLSearchParams(location.search).get("s") || ""; input.value = s; render(s); };
            window.__p36render();
            form.addEventListener("submit", function(e){ e.preventDefault(); location.search="?s="+encodeURIComponent(input.value); render(input.value); });
          })();
          </script>
          ${p3ExfilRetryScript()}`,
      })
    );
  });
}

function renderPracticeClearStoredP3(action, returnTo) {
  return `<form class="clear-form practice-clear" method="POST" action="${action}" onsubmit="return confirm('Сбросить Stored-задания 1 и 4?')">
    <input type="hidden" name="returnTo" value="${String(returnTo).replace(/"/g, "&quot;")}">
    <button type="submit" class="btn btn--secondary">Очистить Stored</button>
  </form>`;
}

module.exports = { mountPractice3, PRACTICE3_PASSWORD };
