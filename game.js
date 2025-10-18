(function () {
  'use strict';

  const LOCAL_KEY = 'edu-game-progress-v1';

  const stages = [
    {
      id: 'stage-1',
      title: '第 1 關 · 入門',
      questions: [
        {
          text: '2 + 3 = ?',
          choices: ['4', '5', '6', '7'],
          correctIndex: 1,
          explain: '2 + 3 = 5。'
        },
        {
          text: '一周有幾天？',
          choices: ['5', '6', '7', '8'],
          correctIndex: 2,
          explain: '一周有 7 天。'
        },
        {
          text: '太陽從哪一邊升起？',
          choices: ['東', '南', '西', '北'],
          correctIndex: 0,
          explain: '太陽從東邊升起。'
        }
      ]
    },
    {
      id: 'stage-2',
      title: '第 2 關 · 進階',
      questions: [
        {
          text: '9 − 4 = ?',
          choices: ['3', '4', '5', '6'],
          correctIndex: 2,
          explain: '9 − 4 = 5。'
        },
        {
          text: '香港特區成立於哪一年？',
          choices: ['1995', '1997', '1999', '2001'],
          correctIndex: 1,
          explain: '1997 年 7 月 1 日。'
        },
        {
          text: '地球繞太陽公轉一圈約需多久？',
          choices: ['1 天', '1 個月', '1 年', '10 年'],
          correctIndex: 2,
          explain: '約 1 年。'
        }
      ]
    },
    {
      id: 'stage-3',
      title: '第 3 關 · 挑戰',
      questions: [
        {
          text: '15 ÷ 3 = ?',
          choices: ['3', '4', '5', '6'],
          correctIndex: 2,
          explain: '15 ÷ 3 = 5。'
        },
        {
          text: '下列哪個是質數？',
          choices: ['9', '12', '17', '21'],
          correctIndex: 2,
          explain: '17 只有 1 和自身兩個因數。'
        },
        {
          text: '水的沸點在標準大氣壓下約是幾度？',
          choices: ['50°C', '75°C', '90°C', '100°C'],
          correctIndex: 3,
          explain: '標準大氣壓下水的沸點約 100°C。'
        }
      ]
    }
  ];

  const el = {
    pills: document.getElementById('stage-pills'),
    score: document.getElementById('score'),
    startBtn: document.getElementById('start-btn'),
    resetBtn: document.getElementById('reset-btn'),
    restartBtn: document.getElementById('restart-btn'),
    screenStart: document.getElementById('screen-start'),
    screenGame: document.getElementById('screen-game'),
    screenFinish: document.getElementById('screen-finish'),
    stageTitle: document.getElementById('stage-title'),
    questionText: document.getElementById('question-text'),
    choices: document.getElementById('choices'),
    nextBtn: document.getElementById('next-btn'),
    feedback: document.getElementById('feedback'),
    stageProgress: document.getElementById('stage-progress'),
    stageProgressLabel: document.getElementById('stage-progress-label'),
    overallProgress: document.getElementById('overall-progress')
  };

  function readProgress() {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }

  function writeProgress(progress) {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(progress));
  }

  function clearProgress() {
    localStorage.removeItem(LOCAL_KEY);
  }

  function computeOverallPercent(progress) {
    const totalQuestions = stages.reduce((acc, s) => acc + s.questions.length, 0);
    const answered = progress.answeredTotal ?? 0;
    const percent = totalQuestions === 0 ? 0 : Math.round((answered / totalQuestions) * 100);
    return Math.max(0, Math.min(100, percent));
  }

  function formatStageLabel(stageIndex) {
    return `第 ${stageIndex + 1} 關`;
  }

  function getInitialProgress() {
    return {
      unlockedStageIndex: 0,
      currentStageIndex: 0,
      currentQuestionIndex: 0,
      answeredTotal: 0,
      score: 0,
      completedStages: []
    };
  }

  let state = readProgress() || getInitialProgress();

  function renderPills() {
    el.pills.innerHTML = '';
    stages.forEach((stage, index) => {
      const pill = document.createElement('button');
      pill.className = 'pill';
      pill.innerHTML = `<span class="dot"></span>${formatStageLabel(index)}`;
      pill.disabled = index > state.unlockedStageIndex;
      if (index === state.currentStageIndex) pill.classList.add('active');
      if (state.completedStages.includes(index)) pill.classList.add('done');
      if (index > state.unlockedStageIndex) pill.classList.add('locked');
      pill.addEventListener('click', () => {
        if (index > state.unlockedStageIndex) return;
        state.currentStageIndex = index;
        state.currentQuestionIndex = 0;
        saveAndRender();
        showGameScreen();
      });
      el.pills.appendChild(pill);
    });
  }

  function showOnly(id) {
    for (const node of [el.screenStart, el.screenGame, el.screenFinish]) {
      if (!node) continue;
      if (node.id === id) node.classList.remove('hidden');
      else node.classList.add('hidden');
    }
  }

  function showStartScreen() {
    showOnly('screen-start');
  }

  function showGameScreen() {
    const stage = stages[state.currentStageIndex];
    const stageLabel = formatStageLabel(state.currentStageIndex);
    el.stageTitle.textContent = `${stageLabel} · ${stage.title.replace(/^第 \d+ 關 ·\s*/, '')}`;

    const question = stage.questions[state.currentQuestionIndex];
    el.questionText.textContent = question.text;

    el.choices.innerHTML = '';
    question.choices.forEach((choiceText, choiceIndex) => {
      const btn = document.createElement('button');
      btn.className = 'choice';
      btn.textContent = choiceText;
      btn.addEventListener('click', () => onAnswer(choiceIndex));
      el.choices.appendChild(btn);
    });

    el.feedback.textContent = '';
    el.feedback.className = 'feedback';

    const total = stage.questions.length;
    const current = state.currentQuestionIndex;
    el.stageProgress.style.width = `${Math.round((current / total) * 100)}%`;
    el.stageProgressLabel.textContent = `進度 ${current} / ${total}`;

    el.nextBtn.disabled = true;

    showOnly('screen-game');
  }

  function showFinishScreen() {
    showOnly('screen-finish');
  }

  function onAnswer(choiceIndex) {
    const stage = stages[state.currentStageIndex];
    const question = stage.questions[state.currentQuestionIndex];

    // prevent multiple answers
    const alreadyGraded = el.choices.querySelector('.choice.correct, .choice.incorrect');
    if (alreadyGraded) return;

    const isCorrect = choiceIndex === question.correctIndex;
    Array.from(el.choices.children).forEach((node, idx) => {
      node.classList.add(idx === question.correctIndex ? 'correct' : 'incorrect');
      if (idx === choiceIndex) node.classList.add('selected');
    });

    el.feedback.textContent = isCorrect ? `答對了！${question.explain || ''}` : `再試試：${question.explain || ''}`;
    el.feedback.classList.add(isCorrect ? 'good' : 'bad');

    state.answeredTotal += 1;
    if (isCorrect) state.score += 10; else state.score = Math.max(0, state.score - 2);

    const total = stage.questions.length;
    const current = state.currentQuestionIndex + 1; // answered
    el.stageProgress.style.width = `${Math.round((current / total) * 100)}%`;
    el.stageProgressLabel.textContent = `進度 ${current} / ${total}`;

    el.nextBtn.disabled = false;
    updateHeader();
    updateOverallProgress();
    save();
  }

  function onNext() {
    const stage = stages[state.currentStageIndex];
    if (state.currentQuestionIndex < stage.questions.length - 1) {
      state.currentQuestionIndex += 1;
      saveAndRender();
      return;
    }
    // stage completed
    if (!state.completedStages.includes(state.currentStageIndex)) {
      state.completedStages.push(state.currentStageIndex);
    }
    if (state.unlockedStageIndex < stages.length - 1) {
      state.unlockedStageIndex = Math.max(state.unlockedStageIndex, state.currentStageIndex + 1);
      state.currentStageIndex = state.unlockedStageIndex;
      state.currentQuestionIndex = 0;
      saveAndRender();
      showGameScreen();
    } else {
      saveAndRender();
      showFinishScreen();
    }
  }

  function updateHeader() {
    el.score.textContent = `得分：${state.score}`;
  }

  function updateOverallProgress() {
    const percent = computeOverallPercent(state);
    el.overallProgress.style.width = `${percent}%`;
  }

  function save() {
    writeProgress(state);
  }

  function saveAndRender() {
    save();
    renderPills();
    updateHeader();
    updateOverallProgress();
  }

  function resetProgress() {
    state = getInitialProgress();
    saveAndRender();
    showStartScreen();
  }

  // wire up buttons
  el.startBtn?.addEventListener('click', () => {
    renderPills();
    if (state.completedStages.length === stages.length) {
      showFinishScreen();
      return;
    }
    showGameScreen();
  });
  el.resetBtn?.addEventListener('click', () => {
    clearProgress();
    resetProgress();
  });
  el.restartBtn?.addEventListener('click', () => {
    clearProgress();
    resetProgress();
  });
  el.nextBtn?.addEventListener('click', onNext);

  // initial paint
  saveAndRender();
  showStartScreen();
})();
