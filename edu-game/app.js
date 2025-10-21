const LEVELS = [
  { id: 1, title: "Level 1: Easy", requiredScore: 3, total: 5, difficulty: "easy" },
  { id: 2, title: "Level 2: Medium", requiredScore: 3, total: 5, difficulty: "medium" },
  { id: 3, title: "Level 3: Hard", requiredScore: 3, total: 5, difficulty: "hard" },
];

const SAMPLE_QUESTIONS = {
  easy: [
    { q: "2 + 2 = ?", choices: ["3", "4", "5", "22"], correctIdx: 1 },
    { q: "Which is a fruit?", choices: ["Carrot", "Apple", "Celery", "Potato"], correctIdx: 1 },
    { q: "Sun rises in the …", choices: ["North", "South", "East", "West"], correctIdx: 2 },
    { q: "Color of the sky on a clear day", choices: ["Green", "Blue", "Red", "Yellow"], correctIdx: 1 },
    { q: "Which is an even number?", choices: ["3", "5", "8", "9"], correctIdx: 2 },
  ],
  medium: [
    { q: "5 x 6 = ?", choices: ["11", "30", "56", "65"], correctIdx: 1 },
    { q: "Capital of France?", choices: ["Berlin", "Paris", "Rome", "Madrid"], correctIdx: 1 },
    { q: "Square root of 81?", choices: ["8", "9", "7", "6"], correctIdx: 1 },
    { q: "Mammal: ", choices: ["Shark", "Frog", "Eagle", "Dolphin"], correctIdx: 3 },
    { q: "Prime number:", choices: ["9", "12", "17", "21"], correctIdx: 2 },
  ],
  hard: [
    { q: "Derivative of x^2?", choices: ["x", "2x", "x^3", "2"], correctIdx: 1 },
    { q: "H2O is:", choices: ["Oxygen", "Hydrogen", "Water", "Salt"], correctIdx: 2 },
    { q: "Si unit of force:", choices: ["Newton", "Pascal", "Joule", "Watt"], correctIdx: 0 },
    { q: "Area of circle (r):", choices: ["2πr", "πr^2", "πd", "r^2"], correctIdx: 1 },
    { q: "Who wrote '1984'?", choices: ["Orwell", "Huxley", "Tolkien", "Austen"], correctIdx: 0 },
  ],
};

const STORAGE_KEY = "eduGameProgress:v1";

function getProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : { unlockedLevel: 1, bestScores: {} };
  } catch (e) {
    return { unlockedLevel: 1, bestScores: {} };
  }
}

function saveProgress(progress) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

function resetProgress() {
  saveProgress({ unlockedLevel: 1, bestScores: {} });
}

function shuffle(array) {
  const a = array.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function render(templateId) {
  const root = document.getElementById('screen');
  const tpl = document.getElementById(templateId);
  root.innerHTML = '';
  root.appendChild(tpl.content.cloneNode(true));
}

function renderHome() {
  render('tpl-home');
  const progress = getProgress();
  const levelsEl = document.getElementById('levels');

  LEVELS.forEach(level => {
    const isUnlocked = progress.unlockedLevel >= level.id;
    const card = document.createElement('div');
    card.className = 'level';

    const title = document.createElement('h3');
    title.textContent = level.title;

    const meta = document.createElement('div');
    const best = (progress.bestScores[level.id] !== undefined && progress.bestScores[level.id] !== null)
      ? progress.bestScores[level.id]
      : 0;
    meta.className = 'meta';
    meta.textContent = `Best score: ${best}/${level.total}`;

    const status = document.createElement('div');
    status.className = 'meta ' + (isUnlocked ? 'unlocked' : 'locked');
    status.textContent = isUnlocked ? 'Unlocked' : 'Locked';

    const startBtn = document.createElement('button');
    startBtn.className = 'btn btn-primary';
    startBtn.textContent = isUnlocked ? 'Start' : 'Locked';
    startBtn.disabled = !isUnlocked;
    startBtn.addEventListener('click', () => startLevel(level));

    card.appendChild(title);
    card.appendChild(meta);
    card.appendChild(status);
    card.appendChild(startBtn);

    levelsEl.appendChild(card);
  });
}

function startLevel(level) {
  const qs = shuffle(SAMPLE_QUESTIONS[level.difficulty]).slice(0, level.total);
  const state = {
    level,
    questions: qs,
    currentIndex: 0,
    correctCount: 0,
    answered: false,
  };
  renderQuiz(state);
}

function renderQuiz(state) {
  render('tpl-quiz');
  const question = state.questions[state.currentIndex];

  document.getElementById('quizLevel').textContent = state.level.title;
  document.getElementById('progressText').textContent = `${state.currentIndex + 1} / ${state.level.total}`;
  document.getElementById('questionText').textContent = question.q;

  const answersEl = document.getElementById('answers');
  answersEl.innerHTML = '';

  // shuffle answers preserving correct index mapping
  const indexedChoices = question.choices.map((text, idx) => ({ text, idx }));
  const shuffledChoices = shuffle(indexedChoices);

  shuffledChoices.forEach(({ text, idx }) => {
    const li = document.createElement('li');
    li.className = 'answer';
    li.textContent = text;
    li.tabIndex = 0;

    li.addEventListener('click', () => onAnswer(idx));
    li.addEventListener('keydown', function(e) { if (e.key === 'Enter' || e.keyCode === 13) onAnswer(idx); });

    answersEl.appendChild(li);
  });

  const nextBtn = document.getElementById('nextBtn');
  const quitBtn = document.getElementById('quitBtn');
  nextBtn.disabled = !state.answered;

  nextBtn.addEventListener('click', () => {
    if (!state.answered) return;
    state.currentIndex += 1;
    if (state.currentIndex >= state.level.total) {
      return showResults(state);
    }
    state.answered = false;
    renderQuiz(state);
  });

  quitBtn.addEventListener('click', () => renderHome());

  function onAnswer(selectedIdx) {
    if (state.answered) return;
    state.answered = true;

    const correctIdx = state.questions[state.currentIndex].correctIdx;
    const items = Array.from(answersEl.querySelectorAll('.answer'));

    items.forEach((item, index) => {
      const choiceOriginalIdx = shuffledChoices[index].idx;
      const isCorrect = choiceOriginalIdx === correctIdx;
      if (isCorrect) item.classList.add('correct');
      if (!isCorrect && choiceOriginalIdx === selectedIdx) item.classList.add('incorrect');
    });

    if (selectedIdx === correctIdx) state.correctCount += 1;
    nextBtn.disabled = false;
  }
}

function showResults(state) {
  render('tpl-results');
  const progress = getProgress();

  const passed = state.correctCount >= state.level.requiredScore;
  const summary = `You scored ${state.correctCount}/${state.level.total}. ` + (passed ? 'Great job!' : 'Try again.');

  document.getElementById('resultsSummary').textContent = summary;

  const prevBest = (progress.bestScores[state.level.id] !== undefined && progress.bestScores[state.level.id] !== null)
    ? progress.bestScores[state.level.id]
    : 0;
  if (state.correctCount > prevBest) {
    progress.bestScores[state.level.id] = state.correctCount;
  }
  if (passed && progress.unlockedLevel < state.level.id + 1) {
    progress.unlockedLevel = state.level.id + 1;
  }
  saveProgress(progress);

  document.getElementById('retryBtn').addEventListener('click', () => startLevel(state.level));
  document.getElementById('homeBtn').addEventListener('click', renderHome);
}

function main() {
  document.getElementById('resetProgress').addEventListener('click', () => {
    resetProgress();
    renderHome();
  });
  renderHome();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', main);
} else {
  main();
}
