/**
 * Генерирует DOCS/practice1-qa.txt — payloads + вопрос / ответ.
 * node scripts/gen-practice1-qa.js
 */

const fs = require("fs");
const path = require("path");

const P1R = require("../practice1-research");
const PAYLOADS = require("./practice1-payloads");

const practiceJs = fs.readFileSync(path.join(__dirname, "../practice.js"), "utf8");
const block = practiceJs.slice(
  practiceJs.indexOf("const PRACTICE1 = ["),
  practiceJs.indexOf("PRACTICE1.forEach")
);
const titles = [...block.matchAll(/n: (\d+),\s*\n\s*title: "([^"]+)"/g)].map((m) => [
  Number(m[1]),
  m[2],
]);

let out = "";
out += "ПРАКТИКА 1 — вопросы, ответы и payloads\n";
out += "Только для преподавателя. Студентам не выкладывать.\n\n";
out += "Сайт: http://localhost:3847/practice/1\n";
out += "Пароль: xss56789\n";
out += "Источник вопросов: practice1-research.js\n";
out += "Payloads: scripts/practice1-payloads.js\n";
out += "Перегенерация: node scripts/gen-practice1-qa.js\n\n";
out += "=".repeat(70) + "\n\n";

for (const [n, title] of titles) {
  const qa = P1R[n] || [];
  const pl = PAYLOADS[n];

  out += `ЗАДАНИЕ ${n} — ${title}\n`;
  out += `Страница: http://localhost:3847/practice/1/${n}\n`;
  out += "-".repeat(70) + "\n\n";

  if (pl) {
    out += `Контекст:\n${pl.context}\n\n`;
    out += "Payloads (минимум 5 рабочих вариантов):\n";
    pl.payloads.forEach((p, i) => {
      out += `  ${i + 1}. ${p}\n`;
    });
    out += `\nПримечание:\n${pl.note}\n\n`;
  }

  qa.forEach((item, i) => {
    out += `Вопрос ${i + 1}:\n${item.q}\n\n`;
    out += `Ответ:\n${item.a}\n\n`;
    if (item.note) out += `Пояснение:\n${item.note}\n\n`;
  });

  out += "=".repeat(70) + "\n\n";
}

const outPath = path.join(__dirname, "../DOCS/practice1-qa.txt");
fs.writeFileSync(outPath, out);
console.log("Written", outPath, fs.statSync(outPath).size, "bytes");
