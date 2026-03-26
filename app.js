/**
 * app.js — Български политически компас, Избори 2026
 * ====================================================
 * Съдържа:
 *  1. Данни        — parties[], questions[]
 *  2. State        — userX, userY, currentQuestionIndex
 *  3. Логика       — normalize(), euclideanDistance(), score update
 *  4. UI рендиране — прогрес бар, въпроси, резултати
 */

"use strict";

/* ══════════════════════════════════════════════════════════════
   СЕКЦИЯ 1 — ДАННИ
   ══════════════════════════════════════════════════════════════ */

/**
 * Масив с партии.
 * Координатите (x, y) са в пространство [-10, 10]:
 *   x → Икономическа ос: отрицателно = ляво, положително = дясно
 *   y → Социална ос:     отрицателно = националистко/суверенистко,
 *                        положително = прогресивно/проевропейско
 */
const parties = [
  { id: "gerb",         name: "ГЕРБ-СДС",                  abbr: "ГЕРБ",    x:  3, y:  4, color: "#005baa" },
  { id: "ppdb",         name: "ПП-ДБ",                     abbr: "ПП-ДБ",  x:  1, y:  8, color: "#1a6fb5" },
  { id: "vazrazhdane",  name: "Възраждане",                 abbr: "ВЪЗ",    x: -5, y: -9, color: "#555555" },
  { id: "progresivna",  name: "Прогресивна България",       abbr: "ПБ",     x: -4, y: -6, color: "#2e8b57" },
  { id: "bsp",          name: "БСП – Обединена левица",     abbr: "БСП",    x: -7, y: -4, color: "#ed1c24" },
  { id: "itn",          name: "Има такъв народ",            abbr: "ИТН",    x:  4, y: -3, color: "#0072ce" },
  { id: "dps_nn",       name: "ДПС – Ново начало",          abbr: "ДПС-НН", x:  2, y:  2, color: "#0055a4" },
  { id: "aps",          name: "Алианс за права и свободи",  abbr: "АПС",    x:  0, y:  1, color: "#8a2be2" },
  { id: "mech",         name: "МЕЧ",                        abbr: "МЕЧ",    x: -2, y: -7, color: "#c0392b" },
  { id: "blue_bg",      name: "Синя България",              abbr: "СИНЯ",   x:  7, y:  5, color: "#003580" },
];

/**
 * Масив с въпроси.
 *  axis   — "x" (икономика) или "y" (социална/външна политика)
 *  weight — тежест; положителни → дясна/проевропейска посока,
 *           отрицателни → лява/суверенистка посока
 *
 * Механика: отговорът на потребителя се умножава по weight:
 *   "Напълно съгласен"     → ×  1.0
 *   "По-скоро съгласен"    → ×  0.5
 *   "По-скоро несъгласен"  → × -0.5
 *   "Напълно несъгласен"   → × -1.0
 */
const questions = [
  // ── Икономика и данъци (Ос X) ─────────────────────────────────────────────
  {
    text: "България трябва да запази плоския данък от 10%, вместо да въвежда прогресивно подоходно облагане.",
    axis: "x", weight: 2,
  },
  {
    text: "Държавата трябва да има право да замразява цените на основните хранителни продукти при криза.",
    axis: "x", weight: -3,
  },
  {
    text: "Чуждестранните инвестиции и пълната приватизация са най-добрият двигател за икономиката.",
    axis: "x", weight: 3,
  },
  {
    text: "Малкият и среден бизнес трябва да бъде освободен от данък печалба за първите 3 години от създаването си.",
    axis: "x", weight: 2,
  },
  {
    text: "Трябва да се въведат много по-строги държавни регулации за хазарта и фирмите за бързи кредити.",
    axis: "x", weight: -2,
  },
  {
    text: "Здравеопазването трябва да бъде напълно безплатно и финансирано от държавата, без доплащане в частни болници.",
    axis: "x", weight: -3,
  },
  {
    text: "Пенсиите и социалните помощи трябва да се увеличават постоянно, дори това да означава теглене на външен дълг.",
    axis: "x", weight: -3,
  },
  {
    text: "Държавата трябва да улесни максимално вноса на работна ръка от трети страни (Азия, Африка), за да спаси бизнеса.",
    axis: "x", weight: 2,
  },
  {
    text: "Нови ядрени мощности трябва да се строят само с частни пари, без държавни гаранции.",
    axis: "x", weight: 2,
  },
  {
    text: "Държавните субсидии за губещи предприятия трябва да бъдат напълно спрени.",
    axis: "x", weight: 2,
  },

  // ── Социална и външна политика (Ос Y) ─────────────────────────────────────
  {
    text: "Приемането на еврото и влизането в Еврозоната трябва да се случи възможно най-скоро.",
    axis: "y", weight: 3,
  },
  {
    text: "България трябва да запази българския лев като гарант за финансов суверенитет.",
    axis: "y", weight: -3,
  },
  {
    text: "Страната ни трябва да продължи и да разшири военната си помощ за Украйна.",
    axis: "y", weight: 3,
  },
  {
    text: "България трябва да води независима външна политика, дори ако това води до конфронтация с ЕС и НАТО.",
    axis: "y", weight: -4,
  },
  {
    text: "Необходимо е връщането на задължителната наборна военна служба (казармата).",
    axis: "y", weight: -2,
  },
  {
    text: "Традиционното семейство между мъж и жена се нуждае от специална конституционна защита.",
    axis: "y", weight: -3,
  },
  {
    text: "България трябва да разреши легализирането на еднополовите бракове.",
    axis: "y", weight: 4,
  },
  {
    text: "Въглищните централи в Маришкия басейн трябва да работят възможно най-дълго, пренебрегвайки Зелената сделка на ЕС.",
    axis: "y", weight: -2,
  },
  {
    text: "Националното законодателство винаги трябва да има превес над директивите на Европейския съюз.",
    axis: "y", weight: -3,
  },
  {
    text: "Необходима е радикална реформа в прокуратурата и външен контрол над службите за сигурност.",
    axis: "y", weight: 2,
  },
];

/* ══════════════════════════════════════════════════════════════
   СЕКЦИЯ 2 — ИЗЧИСЛЕНИ КОНСТАНТИ
   ══════════════════════════════════════════════════════════════ */

/**
 * Изчисляваме максималния суров резултат по всяка ос динамично.
 * Сумираме абсолютните стойности на тежестите за всяка ос —
 * това е максимално постижимият резултат при отговор ×1.0 на всеки въпрос.
 */
const MAX_RAW = questions.reduce(
  (acc, q) => {
    if (q.axis === "x") acc.x += Math.abs(q.weight);
    else                acc.y += Math.abs(q.weight);
    return acc;
  },
  { x: 0, y: 0 }
);

/* ══════════════════════════════════════════════════════════════
   СЕКЦИЯ 3 — ГЛОБАЛНО СЪСТОЯНИЕ (STATE)
   ══════════════════════════════════════════════════════════════ */

const state = {
  /** Индекс на текущия въпрос (0-базиран) */
  currentQuestionIndex: 0,

  /** Суров натрупан резултат по икономическата ос */
  userX: 0,

  /** Суров натрупан резултат по социалната/геополит. ос */
  userY: 0,

  /** Блокира повторно кликване по време на анимация */
  isAnimating: false,
};

/* ══════════════════════════════════════════════════════════════
   СЕКЦИЯ 4 — МАТЕМАТИЧЕСКИ ПОМОЩНИ ФУНКЦИИ
   ══════════════════════════════════════════════════════════════ */

/**
 * Нормализира сурова точка към диапазон [-10, 10].
 * Formula: (raw / maxRaw) * 10
 *
 * @param {number} raw    — суровата натрупана стойност
 * @param {number} maxRaw — максималната абсолютна стойност по оста
 * @returns {number}      — нормализирана стойност ∈ [-10, 10]
 */
function normalize(raw, maxRaw) {
  if (maxRaw === 0) return 0;
  const clamped = Math.max(-maxRaw, Math.min(maxRaw, raw));
  return parseFloat(((clamped / maxRaw) * 10).toFixed(2));
}

/**
 * Евклидово разстояние между две точки в 2D пространство.
 * Formula: d = √( (x₂ − x₁)² + (y₂ − y₁)² )
 *
 * @param {number} x1 @param {number} y1 — първа точка
 * @param {number} x2 @param {number} y2 — втора точка
 * @returns {number}
 */
function euclideanDistance(x1, y1, x2, y2) {
  return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
}

/**
 * Намира партията с най-малко евклидово разстояние до потребителя.
 *
 * @param {number} normX — нормализирана X координата
 * @param {number} normY — нормализирана Y координата
 * @returns {Array<{party, distance: number}>} — сортиран масив (най-близка първа)
 */
function getRankedParties(normX, normY) {
  return parties
    .map((party) => ({
      party,
      distance: euclideanDistance(normX, normY, party.x, party.y),
    }))
    .sort((a, b) => a.distance - b.distance);
}

/* ══════════════════════════════════════════════════════════════
   СЕКЦИЯ 5 — DOM РЕФЕРЕНЦИИ
   ══════════════════════════════════════════════════════════════ */

const $ = (id) => document.getElementById(id);

const screens = {
  start:   $("screen-start"),
  quiz:    $("screen-quiz"),
  results: $("screen-results"),
};

const ui = {
  // Начален екран
  btnStart:      $("btn-start"),

  // Тест
  progressFill:  $("progress-fill"),
  progressText:  $("progress-text"),
  questionNum:   $("question-num"),
  questionTotal: $("question-total"),
  questionText:  $("question-text"),
  questionCard:  $("question-card"),
  axisTag:       $("axis-tag"),

  // Резултати
  matchParty:    $("match-party"),
  matchDesc:     $("match-desc"),
  coordX:        $("coord-x"),
  coordY:        $("coord-y"),
  labelX:        $("label-x"),
  labelY:        $("label-y"),
  rankingList:   $("ranking-list"),
  btnRestart:    $("btn-restart"),
  compassSvg:    $("compass-svg"),
};

/* Мултипликатори за 4-те бутона за отговор */
const ANSWER_MULTIPLIERS = [
  { id: "btn-sa",  label: "Напълно съгласен",    emoji: "✅", multiplier:  1.0 },
  { id: "btn-pa",  label: "По-скоро съгласен",   emoji: "👍", multiplier:  0.5 },
  { id: "btn-pd",  label: "По-скоро несъгласен", emoji: "👎", multiplier: -0.5 },
  { id: "btn-sd",  label: "Напълно несъгласен",  emoji: "❌", multiplier: -1.0 },
];

/* ══════════════════════════════════════════════════════════════
   СЕКЦИЯ 6 — УПРАВЛЕНИЕ НА ЕКРАНИТЕ
   ══════════════════════════════════════════════════════════════ */

/** Показва само целевия екран, скрива останалите. */
function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle("active", key === name);
  });
}

/* ══════════════════════════════════════════════════════════════
   СЕКЦИЯ 7 — ЛОГИКА НА ТЕСТА
   ══════════════════════════════════════════════════════════════ */

/** Нулира state-а и стартира теста от начало. */
function startQuiz() {
  state.currentQuestionIndex = 0;
  state.userX                = 0;
  state.userY                = 0;
  state.isAnimating          = false;
  renderQuestion(0);
  showScreen("quiz");
}

/**
 * Рендира въпроса на дадения индекс в UI.
 * @param {number} index
 */
function renderQuestion(index) {
  const q     = questions[index];
  const total = questions.length;

  ui.questionText.textContent  = q.text;
  ui.questionNum.textContent   = index + 1;
  ui.questionTotal.textContent = total;

  // Ос тагове
  ui.axisTag.textContent  = q.axis === "x" ? "📈 Икономика" : "🌍 Социална/外政";
  ui.axisTag.dataset.axis = q.axis;

  // Прогрес бар
  const pct = Math.round((index / total) * 100);
  ui.progressFill.style.width = `${pct}%`;
  ui.progressText.textContent = `${pct}%`;

  // Анимация на въпрос картата
  ui.questionCard.classList.remove("slide-in");
  void ui.questionCard.offsetWidth; // force reflow
  ui.questionCard.classList.add("slide-in");

  // Изчистваме "selected" от всички бутони
  ANSWER_MULTIPLIERS.forEach(({ id }) => {
    const btn = $(id);
    if (btn) btn.classList.remove("selected");
  });
}

/**
 * Обработва избор на отговор: обновява state и преминава към следващия въпрос.
 * @param {number} multiplier — стойност: 1.0, 0.5, -0.5 или -1.0
 * @param {string} btnId      — ID на натиснатия бутон
 */
function handleAnswer(multiplier, btnId) {
  if (state.isAnimating) return;

  const q = questions[state.currentQuestionIndex];
  const delta = multiplier * q.weight;

  // Натрупваме резултата по съответната ос
  if (q.axis === "x") state.userX += delta;
  else                state.userY += delta;

  // Визуална обратна връзка
  const btn = $(btnId);
  if (btn) {
    btn.classList.add("selected");
    state.isAnimating = true;
    setTimeout(() => {
      state.isAnimating = false;
      advanceOrFinish();
    }, 380);
  } else {
    advanceOrFinish();
  }
}

/** Преминава към следващ въпрос или показва резултатите. */
function advanceOrFinish() {
  state.currentQuestionIndex++;
  if (state.currentQuestionIndex < questions.length) {
    renderQuestion(state.currentQuestionIndex);
  } else {
    showResults();
  }
}

/* ══════════════════════════════════════════════════════════════
   СЕКЦИЯ 8 — РЕЗУЛТАТИ
   ══════════════════════════════════════════════════════════════ */

/** Изчислява, попълва и показва екрана с резултати. */
function showResults() {
  // 1. Нормализиране към [-10, 10]
  const normX = normalize(state.userX, MAX_RAW.x);
  const normY = normalize(state.userY, MAX_RAW.y);

  // 2. Класиране по евклидово разстояние
  const ranked = getRankedParties(normX, normY);
  const { party: best, distance: bestDist } = ranked[0];

  // 3. Попълване на координатните плочки
  ui.coordX.textContent = normX >= 0 ? `+${normX}` : `${normX}`;
  ui.coordY.textContent = normY >= 0 ? `+${normY}` : `${normY}`;
  ui.labelX.textContent = economicLabel(normX);
  ui.labelY.textContent = socialLabel(normY);

  // 4. Карта с победителя
  ui.matchParty.textContent  = best.name;
  ui.matchParty.style.color  = best.color;
  ui.matchDesc.textContent   = `Разстояние: ${bestDist.toFixed(2)} единици в политическото пространство`;

  // 5. Листа с всички партии
  ui.rankingList.innerHTML = ranked
    .map(({ party: p, distance }, idx) => {
      const isWinner = idx === 0;
      return `
        <div class="rank-row ${isWinner ? "rank-row--top" : ""}">
          <span class="rank-pos">${isWinner ? "🏆" : idx + 1}</span>
          <span class="rank-abbr" style="color:${p.color}">${p.abbr}</span>
          <span class="rank-name">${p.name}</span>
          <span class="rank-dist">${distance.toFixed(2)}</span>
        </div>`;
    })
    .join("");

  // 6. Прогрес бар на 100%
  ui.progressFill.style.width = "100%";
  ui.progressText.textContent = "100%";

  // 7. SVG компас
  renderCompass(normX, normY);

  showScreen("results");
}

/**
 * Текстово описание за икономическата ос.
 * @param {number} x
 */
function economicLabel(x) {
  if (x <= -7)  return "Крайно ляво";
  if (x <= -3)  return "Ляво";
  if (x < -0.5) return "Леко ляво";
  if (x <=  0.5) return "Център";
  if (x <   3)  return "Леко дясно";
  if (x <   7)  return "Дясно";
  return "Крайно дясно";
}

/**
 * Текстово описание за социалната/геополитическата ос.
 * @param {number} y
 */
function socialLabel(y) {
  if (y <= -7)  return "Националистко-суверенистко";
  if (y <= -3)  return "Консервативно";
  if (y < -0.5) return "Леко консервативно";
  if (y <=  0.5) return "Неутрално";
  if (y <   3)  return "Леко проевропейско";
  if (y <   7)  return "Проевропейско";
  return "Силно проевропейско";
}

/* ══════════════════════════════════════════════════════════════
   СЕКЦИЯ 9 — SVG КОМПАСНА ДИАГРАМА
   ══════════════════════════════════════════════════════════════ */

/**
 * Рисува компасната SVG диаграма с партиите и потребителската позиция.
 * @param {number} ux — нормализирана X на потребителя [-10, 10]
 * @param {number} uy — нормализирана Y на потребителя [-10, 10]
 */
function renderCompass(ux, uy) {
  const svg = ui.compassSvg;
  const W = 520, H = 520;
  const cx = W / 2, cy = H / 2;
  const pad = 40;
  const range = 10;

  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = "";

  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, text) => {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (text !== undefined) e.textContent = text;
    return e;
  };

  /** Конвертира световни координати към SVG пиксели */
  const toSVG = (wx, wy) => ({
    x: cx + (wx / range) * (cx - pad),
    y: cy - (wy / range) * (cy - pad), // инвертираме Y
  });

  // ── Фонови квадранти ───────────────────────────────────────
  const quads = [
    { wx: -1, wy:  1, fill: "rgba(237,28,36,0.07)",   label: "Ляво-Проевропейско" },
    { wx:  1, wy:  1, fill: "rgba(0,91,170,0.07)",    label: "Дясно-Проевропейско" },
    { wx: -1, wy: -1, fill: "rgba(139,0,0,0.07)",     label: "Ляво-Суверенистко" },
    { wx:  1, wy: -1, fill: "rgba(0,114,206,0.07)",   label: "Дясно-Суверенистко" },
  ];

  const qW = cx - pad, qH = cy - pad;
  quads.forEach(({ wx, wy, fill, label }) => {
    const { x, y } = toSVG(wx > 0 ? 5 : -5, wy > 0 ? 5 : -5);
    const rx = wx > 0 ? cx : pad;
    const ry = wy > 0 ? pad : cy;
    svg.appendChild(el("rect", { x: rx, y: ry, width: qW, height: qH, fill, rx: 4 }));
    const t = el("text", {
      x: rx + qW / 2, y: ry + qH / 2,
      "text-anchor": "middle",
      "dominant-baseline": "middle",
      fill: "rgba(255,255,255,0.13)",
      "font-size": "10",
      "font-family": "Inter, sans-serif",
      "font-weight": "600",
    }, label);
    svg.appendChild(t);
  });

  // ── Решетъчни линии ───────────────────────────────────────
  for (let v = -8; v <= 8; v += 2) {
    if (v === 0) continue;
    const { x: gx } = toSVG(v, 0);
    const { y: gy } = toSVG(0, v);
    svg.appendChild(el("line", { x1: gx, y1: pad, x2: gx, y2: H - pad, stroke: "rgba(255,255,255,0.07)", "stroke-width": "1" }));
    svg.appendChild(el("line", { x1: pad, y1: gy, x2: W - pad, y2: gy, stroke: "rgba(255,255,255,0.07)", "stroke-width": "1" }));
  }

  // ── Главни оси ────────────────────────────────────────────
  svg.appendChild(el("line", { x1: pad,      y1: cy,      x2: W - pad, y2: cy,      stroke: "rgba(255,255,255,0.3)", "stroke-width": "1.5" }));
  svg.appendChild(el("line", { x1: cx,       y1: pad,     x2: cx,      y2: H - pad, stroke: "rgba(255,255,255,0.3)", "stroke-width": "1.5" }));

  // Надписи на осите
  const axStyle = { fill: "rgba(255,255,255,0.5)", "font-size": "9", "font-family": "Inter, sans-serif", "font-weight": "700", "letter-spacing": "0.5" };
  svg.appendChild(el("text", { x: pad + 2,      y: cy - 7, "text-anchor": "start", ...axStyle }, "← ЛЯВО"));
  svg.appendChild(el("text", { x: W - pad - 2,  y: cy - 7, "text-anchor": "end",   ...axStyle }, "ДЯСНО →"));
  svg.appendChild(el("text", { x: cx + 5,       y: pad + 12, "text-anchor": "start", ...axStyle }, "↑ ПРОЕВРОПЕЙСКО"));
  svg.appendChild(el("text", { x: cx + 5,       y: H - pad - 4, "text-anchor": "start", ...axStyle }, "↓ СУВЕРЕНИСТКО"));

  // ── Точки на партиите ─────────────────────────────────────
  parties.forEach((p) => {
    const { x, y } = toSVG(p.x, p.y);
    const r = 9;
    // Сянка
    svg.appendChild(el("circle", { cx: x + 2, cy: y + 2, r: r + 1, fill: "rgba(0,0,0,0.35)" }));
    // Цветен кръг
    svg.appendChild(el("circle", { cx: x, cy: y, r, fill: p.color, opacity: "0.88", stroke: "rgba(255,255,255,0.35)", "stroke-width": "1.5" }));
    // Абревиатура
    svg.appendChild(el("text", {
      x, y: y + 1,
      "text-anchor": "middle",
      "dominant-baseline": "middle",
      fill: "#ffffff",
      "font-size": "6",
      "font-family": "Inter, sans-serif",
      "font-weight": "800",
      "pointer-events": "none",
    }, p.abbr.length <= 3 ? p.abbr : ""));
    // Название под точката
    svg.appendChild(el("text", {
      x, y: y + r + 11,
      "text-anchor": "middle",
      fill: p.color,
      "font-size": "8",
      "font-family": "Inter, sans-serif",
      "font-weight": "700",
    }, p.abbr));
  });

  // ── Позиция на потребителя ────────────────────────────────
  const { x: px, y: py } = toSVG(ux, uy);

  // Пулсиращ пръстен
  const pulse = el("circle", { cx: px, cy: py, r: "18", fill: "none", stroke: "rgba(255,255,255,0.22)", "stroke-width": "2" });
  pulse.classList.add("user-pulse");
  svg.appendChild(pulse);

  // Бял кръг
  svg.appendChild(el("circle", { cx: px, cy: py, r: "12", fill: "#ffffff", stroke: "rgba(255,255,255,0.9)", "stroke-width": "2" }));
  svg.appendChild(el("text", {
    x: px, y: py + 1,
    "text-anchor": "middle",
    "dominant-baseline": "middle",
    fill: "#0d0d1a",
    "font-size": "7",
    "font-weight": "900",
    "font-family": "Inter, sans-serif",
  }, "ВИЕ"));
}

/* ══════════════════════════════════════════════════════════════
   СЕКЦИЯ 10 — EVENT LISTENERS
   ══════════════════════════════════════════════════════════════ */

// Начален бутон
ui.btnStart.addEventListener("click", startQuiz);

// Рестарт
ui.btnRestart.addEventListener("click", () => showScreen("start"));

// Бутони за отговор (генерират се динамично в HTML, слушаме ги тук)
ANSWER_MULTIPLIERS.forEach(({ id, multiplier }) => {
  const btn = $(id);
  if (btn) {
    btn.addEventListener("click", () => handleAnswer(multiplier, id));
  }
});

/* ══════════════════════════════════════════════════════════════
   СЕКЦИЯ 11 — ИНИЦИАЛИЗАЦИЯ
   ══════════════════════════════════════════════════════════════ */

/** Показваме началния екран при зареждане */
showScreen("start");
