"use strict";

const TASKS_PER_ROUND = 10;
const POINTS_FIRST_TRY = 10;
const POINTS_SECOND_TRY = 5;

const LEVELS = {
  easy: { max: 10 },
  medium: { max: 50 },
  hard: { max: 100 },
};

const OPERATION_NAMES = {
  add: "Addition",
  sub: "Subtraktion",
  mul: "Multiplikation",
  div: "Division",
  mix: "Gemischt",
};

const state = {
  operation: null,
  level: "easy",
  taskIndex: 0,
  score: 0,
  correctCount: 0,
  attempts: 0,
  currentTask: null,
};

const screens = {
  start: document.getElementById("screen-start"),
  quiz: document.getElementById("screen-quiz"),
  result: document.getElementById("screen-result"),
};

const el = {
  task: document.getElementById("task"),
  answerForm: document.getElementById("answer-form"),
  answerInput: document.getElementById("answer-input"),
  feedback: document.getElementById("feedback"),
  progress: document.getElementById("progress"),
  progressFill: document.getElementById("progress-fill"),
  score: document.getElementById("score"),
  resultTitle: document.getElementById("result-title"),
  resultSummary: document.getElementById("result-summary"),
  resultMessage: document.getElementById("result-message"),
  highscore: document.getElementById("highscore-display"),
};

function showScreen(name) {
  Object.values(screens).forEach((s) => s.classList.remove("active"));
  screens[name].classList.add("active");
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateTask(operation, level) {
  const max = LEVELS[level].max;
  let op = operation;
  if (op === "mix") {
    const ops = ["add", "sub", "mul", "div"];
    op = ops[randomInt(0, ops.length - 1)];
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
      b = randomInt(1, a); // Ergebnis bleibt >= 0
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
      a = b * result; // immer ohne Rest teilbar
      symbol = ":";
      break;
    }
  }

  return { text: `${a} ${symbol} ${b} = ?`, result };
}

function highscoreKey() {
  return `mathe-app-highscore-${state.operation}-${state.level}`;
}

function loadHighscore(operation, level) {
  const value = localStorage.getItem(`mathe-app-highscore-${operation}-${level}`);
  return value ? parseInt(value, 10) : 0;
}

function startRound(operation) {
  state.operation = operation;
  state.taskIndex = 0;
  state.score = 0;
  state.correctCount = 0;
  showScreen("quiz");
  nextTask();
}

function nextTask() {
  state.taskIndex += 1;
  state.attempts = 0;
  state.currentTask = generateTask(state.operation, state.level);

  el.task.textContent = state.currentTask.text;
  el.feedback.textContent = "";
  el.feedback.className = "feedback";
  el.answerInput.value = "";
  el.answerInput.disabled = false;
  el.answerInput.focus();
  el.progress.textContent = `Aufgabe ${state.taskIndex} / ${TASKS_PER_ROUND}`;
  el.score.textContent = `⭐ ${state.score} Punkte`;
  el.progressFill.style.width = `${((state.taskIndex - 1) / TASKS_PER_ROUND) * 100}%`;
}

function checkAnswer(value) {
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

  const previousBest = loadHighscore(state.operation, state.level);
  const isNewHighscore = state.score > previousBest;
  if (isNewHighscore) {
    localStorage.setItem(highscoreKey(), String(state.score));
  }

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

  showScreen("result");
}

function updateHighscoreDisplay() {
  const best = Object.keys(OPERATION_NAMES)
    .map((op) => ({ op, score: loadHighscore(op, state.level) }))
    .filter((entry) => entry.score > 0)
    .sort((x, y) => y.score - x.score)[0];

  el.highscore.textContent = best
    ? `🏆 Bester Highscore (${OPERATION_NAMES[best.op]}): ${best.score} Punkte`
    : "";
}

// --- Event-Listener ---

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
  checkAnswer(Number(el.answerInput.value));
});

document.getElementById("quit-btn").addEventListener("click", () => {
  showScreen("start");
  updateHighscoreDisplay();
});

document.getElementById("restart-btn").addEventListener("click", () => {
  startRound(state.operation);
});

document.getElementById("home-btn").addEventListener("click", () => {
  showScreen("start");
  updateHighscoreDisplay();
});

updateHighscoreDisplay();
