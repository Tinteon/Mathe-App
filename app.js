"use strict";

const TASKS_PER_ROUND = 10;
const POINTS_FIRST_TRY = 10;
const POINTS_SECOND_TRY = 5;

const LEVELS = {
  easy: { max: 10 },
  medium: { max: 50 },
  hard: { max: 100 },
};

const CATEGORY_NAMES = {
  add: "Addition",
  sub: "Subtraktion",
  mul: "Multiplikation",
  div: "Division",
  mix: "Gemischt",
  fractions: "Brüche",
  formulas: "Formeln",
};

const GUEST = "__guest__";

const state = {
  category: null,
  level: "easy",
  taskIndex: 0,
  score: 0,
  correctCount: 0,
  attempts: 0,
  currentTask: null,
  answered: false,
};

let currentUser = null;

const screens = {
  auth: document.getElementById("screen-auth"),
  start: document.getElementById("screen-start"),
  quiz: document.getElementById("screen-quiz"),
  result: document.getElementById("screen-result"),
};

const el = {
  userBar: document.getElementById("user-bar"),
  userGreeting: document.getElementById("user-greeting"),
  streakBanner: document.getElementById("streak-banner"),
  authForm: document.getElementById("auth-form"),
  authName: document.getElementById("auth-name"),
  authPassword: document.getElementById("auth-password"),
  authError: document.getElementById("auth-error"),
  authSubmit: document.getElementById("auth-submit"),
  task: document.getElementById("task"),
  answerForm: document.getElementById("answer-form"),
  answerInput: document.getElementById("answer-input"),
  choiceGrid: document.getElementById("choice-grid"),
  feedback: document.getElementById("feedback"),
  progress: document.getElementById("progress"),
  progressFill: document.getElementById("progress-fill"),
  score: document.getElementById("score"),
  resultTitle: document.getElementById("result-title"),
  resultSummary: document.getElementById("result-summary"),
  resultMessage: document.getElementById("result-message"),
  resultStreak: document.getElementById("result-streak"),
  highscore: document.getElementById("highscore-display"),
};

// --- Hilfsfunktionen ---

function showScreen(name) {
  Object.values(screens).forEach((s) => s.classList.remove("active"));
  screens[name].classList.add("active");
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    [a, b] = [b, a % b];
  }
  return a || 1;
}

// --- Profil-Verwaltung (lokal) ---

function hashPassword(pw) {
  let h = 5381;
  for (let i = 0; i < pw.length; i++) {
    h = ((h << 5) + h + pw.charCodeAt(i)) >>> 0;
  }
  return h.toString(16);
}

function loadUsers() {
  try {
    return JSON.parse(localStorage.getItem("mathe-app-users")) || {};
  } catch {
    return {};
  }
}

function saveUsers(users) {
  localStorage.setItem("mathe-app-users", JSON.stringify(users));
}

function defaultData() {
  return {
    highscores: {},
    streak: { count: 0, lastDate: null },
    totalRounds: 0,
  };
}

function dataKey(user) {
  return `mathe-app-data-${user}`;
}

function getData(user) {
  try {
    const raw = JSON.parse(localStorage.getItem(dataKey(user)));
    return Object.assign(defaultData(), raw || {});
  } catch {
    return defaultData();
  }
}

function saveData(user, data) {
  localStorage.setItem(dataKey(user), JSON.stringify(data));
}

// --- Streak-Logik ---

function dateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function todayStr() {
  return dateStr(new Date());
}

function yesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dateStr(d);
}

// Aktualisiert die Streak und gibt Infos für die Anzeige zurück.
function updateStreak(data) {
  const today = todayStr();
  const streak = data.streak;
  let changed = false;

  if (streak.lastDate === today) {
    // Heute schon gespielt – Streak bleibt unverändert.
  } else if (streak.lastDate === yesterdayStr()) {
    streak.count += 1;
    changed = true;
  } else {
    streak.count = 1;
    changed = true;
  }
  streak.lastDate = today;
  return changed;
}

// Setzt die Streak zurück, falls seit dem letzten Spiel zu viel Zeit verging.
function streakForDisplay(data) {
  const streak = data.streak;
  if (!streak.lastDate) return 0;
  if (streak.lastDate === todayStr() || streak.lastDate === yesterdayStr()) {
    return streak.count;
  }
  return 0; // Kette unterbrochen
}

// --- Aufgaben-Generierung ---

function generateArithmetic(category, level) {
  const max = LEVELS[level].max;
  let op = category;
  if (op === "mix") {
    op = ["add", "sub", "mul", "div"][randomInt(0, 3)];
  }

  let a, b, result, symbol;
  switch (op) {
    case "add":
      a = randomInt(1, max);
      b = randomInt(1, max);
      result = a + b;
      symbol = "+";
      break;
    case "sub":
      a = randomInt(1, max);
      b = randomInt(1, a);
      result = a - b;
      symbol = "−";
      break;
    case "mul": {
      const factorMax = Math.max(2, Math.round(Math.sqrt(max)) + 2);
      a = randomInt(2, factorMax);
      b = randomInt(2, factorMax);
      result = a * b;
      symbol = "·";
      break;
    }
    case "div": {
      const divisorMax = Math.max(2, Math.round(Math.sqrt(max)) + 2);
      b = randomInt(2, divisorMax);
      result = randomInt(1, divisorMax);
      a = b * result;
      symbol = ":";
      break;
    }
  }
  return { mode: "input", text: `${a} ${symbol} ${b} = ?`, result };
}

function formatFraction(n, d) {
  if (d === 1) return String(n);
  return `${n}/${d}`;
}

function generateFraction(level) {
  const denomPool =
    level === "easy" ? [2, 3, 4] : level === "medium" ? [2, 3, 4, 5, 6] : [2, 3, 4, 5, 6, 8, 10];

  const d1 = denomPool[randomInt(0, denomPool.length - 1)];
  const d2 = denomPool[randomInt(0, denomPool.length - 1)];
  const n1 = randomInt(1, d1 - 1);
  const n2 = randomInt(1, d2 - 1);
  const add = Math.random() < 0.5 || n1 / d1 < n2 / d2 ? true : false;

  // Gemeinsamer Nenner
  const common = (d1 * d2) / gcd(d1, d2);
  let rn, symbol;
  if (add) {
    rn = n1 * (common / d1) + n2 * (common / d2);
    symbol = "+";
  } else {
    rn = n1 * (common / d1) - n2 * (common / d2);
    symbol = "−";
  }
  let rd = common;
  const g = gcd(rn, rd);
  rn /= g;
  rd /= g;

  const correct = formatFraction(rn, rd);

  // Distraktoren: typische Fehler
  const candidates = new Set([correct]);
  // Fehler: Zähler und Nenner direkt addieren/subtrahieren
  candidates.add(formatFraction(add ? n1 + n2 : Math.abs(n1 - n2), d1 === d2 ? d1 : d1 + d2));
  // Fehler: leicht daneben beim Zähler
  for (const delta of [1, -1, 2]) {
    const nn = rn + delta;
    if (nn > 0) candidates.add(formatFraction(nn, rd));
  }
  // Fehler: anderer Nenner
  if (d1 !== d2) candidates.add(formatFraction(n1 + n2, Math.max(d1, d2)));

  const choices = buildChoices(correct, [...candidates].filter((c) => c !== correct));

  return {
    mode: "choice",
    text: `${formatFraction(n1, d1)} ${symbol} ${formatFraction(n2, d2)} = ?`,
    result: correct,
    choices,
  };
}

function generateFormula(level) {
  const max = LEVELS[level].max;
  const types = ["linear", "rect-area", "rect-perimeter", "square-area", "triangle-area"];
  const type = types[randomInt(0, types.length - 1)];
  const cap = Math.max(5, Math.round(max / 5) + 4); // handhabbare Größen

  let text, correct;
  switch (type) {
    case "linear": {
      // a·x + b = c, x ganzzahlig
      const a = randomInt(2, Math.max(2, Math.min(9, cap)));
      const x = randomInt(1, cap);
      const b = randomInt(1, max);
      const c = a * x + b;
      text = `${a}x + ${b} = ${c}\nWie groß ist x?`;
      correct = x;
      break;
    }
    case "rect-area": {
      const a = randomInt(2, cap);
      const b = randomInt(2, cap);
      text = `Rechteck: a = ${a}, b = ${b}\nFläche A = ?`;
      correct = a * b;
      break;
    }
    case "rect-perimeter": {
      const a = randomInt(2, cap);
      const b = randomInt(2, cap);
      text = `Rechteck: a = ${a}, b = ${b}\nUmfang U = ?`;
      correct = 2 * (a + b);
      break;
    }
    case "square-area": {
      const a = randomInt(2, cap);
      text = `Quadrat mit Seite a = ${a}\nFläche A = ?`;
      correct = a * a;
      break;
    }
    case "triangle-area": {
      const g = randomInt(2, cap);
      const h = randomInt(2, cap) * 2; // gerade Höhe -> ganzzahliges Ergebnis
      text = `Dreieck: g = ${g}, h = ${h}\nFläche A = (g·h)/2 = ?`;
      correct = (g * h) / 2;
      break;
    }
  }

  // Numerische Distraktoren rund um das richtige Ergebnis.
  // Der Bereich wächst mit, falls nahe an der richtigen Lösung zu wenige
  // verschiedene positive Werte existieren (z. B. bei kleinem Ergebnis).
  const candidates = new Set();
  let spread = Math.max(3, Math.round(correct * 0.25));
  let attempts = 0;
  while (candidates.size < 3 && attempts < 200) {
    attempts++;
    const offset = randomInt(-spread, spread);
    const val = correct + offset;
    if (val > 0 && val !== correct) candidates.add(val);
    if (attempts % 25 === 0) spread += 3; // Bereich erweitern, falls es eng wird
  }
  const choices = buildChoices(String(correct), [...candidates].map(String));

  return { mode: "choice", text, result: String(correct), choices };
}

// Baut genau 4 gemischte Antwortmöglichkeiten (1 richtig + 3 falsche).
function buildChoices(correct, distractors) {
  const wrong = shuffle([...new Set(distractors)].filter((d) => d !== correct)).slice(0, 3);
  // Notnagel, falls weniger als 3 Distraktoren geliefert wurden.
  const correctNum = Number(correct);
  let filler = 1;
  while (wrong.length < 3) {
    let candidate;
    if (Number.isFinite(correctNum) && !correct.includes("/")) {
      candidate = String(correctNum + filler); // numerischer Ersatz
    } else {
      candidate = `${correct} (?${filler})`;
    }
    if (!wrong.includes(candidate) && candidate !== correct) wrong.push(candidate);
    filler++;
  }
  return shuffle([correct, ...wrong]);
}

function generateTask(category, level) {
  if (category === "fractions") return generateFraction(level);
  if (category === "formulas") return generateFormula(level);
  return generateArithmetic(category, level);
}

// --- Highscore ---

function loadHighscore(category, level) {
  const data = getData(currentUser);
  return data.highscores[`${category}-${level}`] || 0;
}

function saveHighscore(category, level, score) {
  const data = getData(currentUser);
  data.highscores[`${category}-${level}`] = score;
  saveData(currentUser, data);
}

// --- Spielablauf ---

function startRound(category) {
  state.category = category;
  state.taskIndex = 0;
  state.score = 0;
  state.correctCount = 0;
  showScreen("quiz");
  nextTask();
}

function nextTask() {
  state.taskIndex += 1;
  state.attempts = 0;
  state.answered = false;
  state.currentTask = generateTask(state.category, state.level);

  el.task.textContent = state.currentTask.text;
  el.feedback.textContent = "";
  el.feedback.className = "feedback";
  el.progress.textContent = `Aufgabe ${state.taskIndex} / ${TASKS_PER_ROUND}`;
  el.score.textContent = `⭐ ${state.score} Punkte`;
  el.progressFill.style.width = `${((state.taskIndex - 1) / TASKS_PER_ROUND) * 100}%`;

  if (state.currentTask.mode === "choice") {
    renderChoices(state.currentTask.choices);
  } else {
    renderInput();
  }
}

function renderInput() {
  el.choiceGrid.hidden = true;
  el.choiceGrid.innerHTML = "";
  el.answerForm.hidden = false;
  el.answerInput.value = "";
  el.answerInput.disabled = false;
  el.answerInput.focus();
}

function renderChoices(choices) {
  el.answerForm.hidden = true;
  el.choiceGrid.hidden = false;
  el.choiceGrid.innerHTML = "";
  choices.forEach((choice) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "choice-btn";
    btn.textContent = choice;
    btn.addEventListener("click", () => handleChoice(btn, choice));
    el.choiceGrid.appendChild(btn);
  });
}

function handleChoice(btn, value) {
  if (state.answered) return;
  state.answered = true;
  const correct = value === state.currentTask.result;

  el.choiceGrid.querySelectorAll(".choice-btn").forEach((b) => {
    b.disabled = true;
    if (b.textContent === state.currentTask.result) b.classList.add("correct");
  });

  if (correct) {
    state.score += POINTS_FIRST_TRY;
    state.correctCount += 1;
    el.feedback.textContent = `Richtig! +${POINTS_FIRST_TRY} Punkte 🎉`;
    el.feedback.className = "feedback correct";
  } else {
    btn.classList.add("wrong");
    el.feedback.textContent = `Die richtige Antwort war ${state.currentTask.result}.`;
    el.feedback.className = "feedback wrong";
  }
  setTimeout(advance, correct ? 900 : 1500);
}

function checkInputAnswer(value) {
  state.attempts += 1;
  const correct = value === state.currentTask.result;

  if (correct) {
    const points = state.attempts === 1 ? POINTS_FIRST_TRY : POINTS_SECOND_TRY;
    state.score += points;
    state.correctCount += 1;
    el.feedback.textContent = `Richtig! +${points} Punkte 🎉`;
    el.feedback.className = "feedback correct";
    el.answerInput.disabled = true;
    setTimeout(advance, 900);
  } else if (state.attempts === 1) {
    el.feedback.textContent = "Leider falsch – versuch es noch einmal!";
    el.feedback.className = "feedback wrong";
    el.answerInput.select();
  } else {
    el.feedback.textContent = `Die richtige Antwort war ${state.currentTask.result}.`;
    el.feedback.className = "feedback wrong";
    el.answerInput.disabled = true;
    setTimeout(advance, 1400);
  }
}

function advance() {
  if (state.taskIndex >= TASKS_PER_ROUND) {
    finishRound();
  } else {
    nextTask();
  }
}

function finishRound() {
  el.progressFill.style.width = "100%";

  const previousBest = loadHighscore(state.category, state.level);
  const isNewHighscore = state.score > previousBest;
  if (isNewHighscore) {
    saveHighscore(state.category, state.level, state.score);
  }

  // Streak und Statistik aktualisieren
  const data = getData(currentUser);
  updateStreak(data);
  data.totalRounds += 1;
  saveData(currentUser, data);

  el.resultTitle.textContent =
    state.correctCount === TASKS_PER_ROUND ? "Perfekt! 🏆" : "Geschafft! 🎉";
  el.resultSummary.textContent =
    `${state.correctCount} von ${TASKS_PER_ROUND} richtig – ${state.score} Punkte`;

  if (isNewHighscore) {
    el.resultMessage.textContent = "Neuer Highscore! 🌟";
  } else if (previousBest > 0) {
    el.resultMessage.textContent = `Dein Highscore: ${previousBest} Punkte`;
  } else {
    el.resultMessage.textContent = "Weiter so!";
  }

  const streakCount = data.streak.count;
  el.resultStreak.textContent =
    streakCount > 1
      ? `🔥 ${streakCount} Tage in Folge geübt!`
      : "🔥 Streak gestartet – komm morgen wieder!";

  showScreen("result");
}

// --- Anzeige aktualisieren ---

function updateHighscoreDisplay() {
  const best = Object.keys(CATEGORY_NAMES)
    .map((cat) => ({ cat, score: loadHighscore(cat, state.level) }))
    .filter((entry) => entry.score > 0)
    .sort((x, y) => y.score - x.score)[0];

  el.highscore.textContent = best
    ? `🏆 Bester Highscore (${CATEGORY_NAMES[best.cat]}): ${best.score} Punkte`
    : "";
}

function updateStreakBanner() {
  const data = getData(currentUser);
  const count = streakForDisplay(data);
  if (count > 0) {
    el.streakBanner.classList.remove("empty");
    const playedToday = data.streak.lastDate === todayStr();
    el.streakBanner.textContent = playedToday
      ? `🔥 ${count} Tage in Folge – heute schon geübt!`
      : `🔥 ${count} Tage in Folge – übe heute, um die Serie zu halten!`;
  } else {
    el.streakBanner.classList.add("empty");
    el.streakBanner.textContent = "";
  }
}

function refreshStartScreen() {
  updateHighscoreDisplay();
  updateStreakBanner();
}

// --- Anmeldung ---

let authMode = "login";

function setAuthMode(mode) {
  authMode = mode;
  document.querySelectorAll(".auth-tab").forEach((t) => {
    t.classList.toggle("selected", t.dataset.mode === mode);
  });
  el.authSubmit.textContent = mode === "login" ? "Anmelden" : "Konto erstellen";
  el.authError.textContent = "";
}

function enterApp(user, label) {
  currentUser = user;
  localStorage.setItem("mathe-app-current-user", user);
  el.userBar.hidden = false;
  el.userGreeting.textContent = label;
  showScreen("start");
  refreshStartScreen();
}

function handleAuthSubmit(event) {
  event.preventDefault();
  const name = el.authName.value.trim();
  const password = el.authPassword.value;
  el.authError.textContent = "";

  if (name.length < 2) {
    el.authError.textContent = "Bitte einen Namen mit mindestens 2 Zeichen wählen.";
    return;
  }
  if (password.length < 4) {
    el.authError.textContent = "Das Passwort muss mindestens 4 Zeichen haben.";
    return;
  }

  const users = loadUsers();
  const key = name.toLowerCase();

  if (authMode === "register") {
    if (users[key]) {
      el.authError.textContent = "Diesen Namen gibt es schon. Bitte anmelden.";
      return;
    }
    users[key] = { name, passwordHash: hashPassword(password) };
    saveUsers(users);
    enterApp(key, `Hallo, ${name}! 👋`);
  } else {
    const user = users[key];
    if (!user || user.passwordHash !== hashPassword(password)) {
      el.authError.textContent = "Name oder Passwort ist falsch.";
      return;
    }
    enterApp(key, `Hallo, ${user.name}! 👋`);
  }
  el.authForm.reset();
}

function logout() {
  currentUser = null;
  localStorage.removeItem("mathe-app-current-user");
  el.userBar.hidden = true;
  el.authForm.reset();
  setAuthMode("login");
  showScreen("auth");
}

// --- Event-Listener ---

document.querySelectorAll(".auth-tab").forEach((tab) => {
  tab.addEventListener("click", () => setAuthMode(tab.dataset.mode));
});

el.authForm.addEventListener("submit", handleAuthSubmit);

document.getElementById("guest-btn").addEventListener("click", () => {
  enterApp(GUEST, "Gast 👤");
});

document.getElementById("logout-btn").addEventListener("click", logout);

document.querySelectorAll("#operation-buttons .option-btn").forEach((btn) => {
  btn.addEventListener("click", () => startRound(btn.dataset.op));
});

document.querySelectorAll("#difficulty-buttons .option-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll("#difficulty-buttons .option-btn")
      .forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    state.level = btn.dataset.level;
    updateHighscoreDisplay();
  });
});

el.answerForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (el.answerInput.disabled || el.answerInput.value.trim() === "") return;
  checkInputAnswer(Number(el.answerInput.value));
});

document.getElementById("quit-btn").addEventListener("click", () => {
  showScreen("start");
  refreshStartScreen();
});

document.getElementById("restart-btn").addEventListener("click", () => {
  startRound(state.category);
});

document.getElementById("home-btn").addEventListener("click", () => {
  showScreen("start");
  refreshStartScreen();
});

// --- Initialisierung ---

function init() {
  const saved = localStorage.getItem("mathe-app-current-user");
  if (saved === GUEST) {
    enterApp(GUEST, "Gast 👤");
  } else if (saved && loadUsers()[saved]) {
    enterApp(saved, `Hallo, ${loadUsers()[saved].name}! 👋`);
  } else {
    setAuthMode("login");
    showScreen("auth");
  }
}

init();
