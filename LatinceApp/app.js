const SCORE_MIN = 0;
const SCORE_MAX = 10;
const STEP = 2;

const progressKey = 'latin-progress-v3';
const prefsKey = 'latin-prefs-v3';

const unitMeta = Array.isArray(window.UNIT_META) ? window.UNIT_META : [{ key: 'all', label: 'Tüm Üniteler' }];
const unitDatasets = window.UNIT_DATASETS || {};

const prefs = loadPrefs();
const initialUnitKey = isValidUnitKey(prefs.currentUnitKey) ? prefs.currentUnitKey : (unitMeta[0]?.key || 'all');

const state = {
  currentUnitKey: initialUnitKey,
  words: loadWords(initialUnitKey),
  turn: 0,
  phase: 'initial',
  initialIndex: 0,
  reviewQueue: [],
  reviewIndex: 0,
  currentWord: null,
  questionType: 'written',
  options: [],
  streak: 0,
  bestStreak: prefs.bestStreak || 0,
  darkMode: prefs.darkMode || false,
  lastFeedback: null,
};

const ui = {
  app: document.getElementById('app'),
  toast: document.getElementById('toast')
};

if (state.darkMode) document.body.classList.add('dark');
start();

function isValidUnitKey(unitKey) {
  return unitMeta.some((unit) => unit.key === unitKey);
}

function getUnitLabel(unitKey) {
  return unitMeta.find((unit) => unit.key === unitKey)?.label || unitKey;
}

function getBaseWordsForUnit(unitKey) {
  if (unitKey === 'all') {
    return Object.entries(unitDatasets)
      .flatMap(([key, list]) => (list || []).map((item) => ({
        id: `${key}::${item.latin}`,
        unitKey: key,
        latin: item.latin,
        turkish: item.turkish,
      })));
  }

  return (unitDatasets[unitKey] || []).map((item) => ({
    id: `${unitKey}::${item.latin}`,
    unitKey,
    latin: item.latin,
    turkish: item.turkish,
  }));
}

function getProgressStore() {
  try {
    return JSON.parse(localStorage.getItem(progressKey) || '{}');
  } catch {
    return {};
  }
}

function loadWords(unitKey) {
  const baseWords = getBaseWordsForUnit(unitKey);
  const progressStore = getProgressStore();
  const savedWords = progressStore[unitKey] || [];
  const savedMap = new Map(savedWords.map((item) => [item.id, item]));

  return baseWords.map((word) => {
    const saved = savedMap.get(word.id);
    return {
      ...word,
      score: saved?.score ?? 0,
      lastAsked: saved?.lastAsked ?? null,
      correctCount: saved?.correctCount ?? 0,
      wrongCount: saved?.wrongCount ?? 0,
      nextEligibleTurn: saved?.nextEligibleTurn ?? 0,
    };
  });
}

function loadPrefs() {
  try { return JSON.parse(localStorage.getItem(prefsKey) || '{}'); } catch { return {}; }
}

function saveAll() {
  const progressStore = getProgressStore();
  progressStore[state.currentUnitKey] = state.words;
  localStorage.setItem(progressKey, JSON.stringify(progressStore));

  localStorage.setItem(prefsKey, JSON.stringify({
    darkMode: state.darkMode,
    bestStreak: state.bestStreak,
    currentUnitKey: state.currentUnitKey,
  }));
}

function start() {
  state.currentWord = state.words[0] || null;
  if (!state.currentWord) {
    render();
    return;
  }
  setQuestion();
  render();
}

function clamp(v) { return Math.max(SCORE_MIN, Math.min(SCORE_MAX, v)); }
function normalize(v) { return (v || '').toLocaleLowerCase('tr-TR').trim().replace(/\s+/g, ' '); }
function shuffle(arr) { return [...arr].sort(() => Math.random() - 0.5); }
function randomCooldown() { return Math.floor(Math.random() * 3) + 1; }

function getStats() {
  const total = state.words.length;
  const learned = state.words.filter(w => w.score >= SCORE_MAX).length;
  const repeatNeeded = state.words.filter(w => w.score < SCORE_MAX).length;
  const percentage = total ? Math.round((learned / total) * 100) : 0;
  const hardWords = [...state.words]
    .filter(w => w.wrongCount > w.correctCount || w.score <= 4)
    .sort((a, b) => a.score - b.score || b.wrongCount - a.wrongCount)
    .slice(0, 5);
  return { total, learned, repeatNeeded, percentage, hardWords };
}

function setQuestion() {
  const shouldForceTest = (state.currentWord?.score ?? 0) < 5;
  state.questionType = shouldForceTest ? 'multiple' : (Math.random() < 0.5 ? 'written' : 'multiple');
  if (state.questionType === 'multiple') {
    const other = shuffle(state.words.filter(w => w.id !== state.currentWord.id)).slice(0, 3).map(w => w.turkish);
    state.options = shuffle([state.currentWord.turkish, ...other]);
  } else {
    state.options = [];
  }
}

function pickAdaptiveWord() {
  const pending = state.words.filter(w => w.score < SCORE_MAX);
  if (!pending.length) return null;
  const due = pending.filter(w => (w.nextEligibleTurn || 0) <= state.turn);
  const pool = due.length ? due : pending;
  const sorted = [...pool].sort((a, b) => (a.score - b.score) || ((b.wrongCount - b.correctCount) - (a.wrongCount - a.correctCount)));
  const slice = sorted.slice(0, Math.min(sorted.length, 5));
  return slice[Math.floor(Math.random() * slice.length)];
}

function nextWord() {
  if (state.phase === 'initial') {
    state.initialIndex += 1;
    const next = state.words[state.initialIndex];
    if (next) { state.currentWord = next; return; }
    if (state.words.every(w => w.score >= SCORE_MAX)) {
      state.phase = 'review';
      state.reviewQueue = shuffle(state.words);
      state.reviewIndex = 0;
      state.currentWord = state.reviewQueue[0];
      return;
    }
    state.phase = 'adaptive';
    state.currentWord = pickAdaptiveWord();
    return;
  }

  if (state.phase === 'adaptive') {
    if (state.words.every(w => w.score >= SCORE_MAX)) {
      state.phase = 'review';
      state.reviewQueue = shuffle(state.words);
      state.reviewIndex = 0;
      state.currentWord = state.reviewQueue[0];
      return;
    }
    state.currentWord = pickAdaptiveWord();
    return;
  }

  if (state.phase === 'review') {
    state.reviewIndex += 1;
    const next = state.reviewQueue[state.reviewIndex];
    if (!next) {
      state.phase = 'completed';
      state.currentWord = null;
      return;
    }
    state.currentWord = next;
  }
}

function motivation(isCorrect, score) {
  if (state.phase === 'review') return isCorrect ? 'Süper tekrar! 🔁' : 'Tekrarda hata normal, devam!';
  if (isCorrect && score >= 10) return 'Mükemmel! Bu kelime tamamlandı. 🏆';
  if (isCorrect && score >= 8) return 'Harika! Bu kelimeyi öğrenmeye çok yaklaştın. 🎉';
  if (isCorrect) return 'Güzel gidiyorsun! 🚀';
  return score <= 2 ? 'Bu kelimeyi tekrar güçlendireceğiz. 📌' : 'Yanlış yapmak öğrenmenin parçası. 🌱';
}

function submit(answer) {
  if (!state.currentWord || state.phase === 'completed') return;
  const askedWord = state.currentWord;
  const correctAnswer = askedWord.turkish;
  const isCorrect = normalize(answer) === normalize(correctAnswer);
  let currentScore = state.currentWord.score;
  state.turn += 1;

  if (state.phase !== 'review') {
    state.words = state.words.map(w => {
      if (w.id !== state.currentWord.id) return w;
      const score = clamp(w.score + (isCorrect ? STEP : -STEP));
      currentScore = score;
      return {
        ...w,
        score,
        lastAsked: Date.now(),
        correctCount: isCorrect ? w.correctCount + 1 : w.correctCount,
        wrongCount: isCorrect ? w.wrongCount : w.wrongCount + 1,
        nextEligibleTurn: state.turn + randomCooldown()
      };
    });
    state.currentWord = state.words.find(w => w.id === state.currentWord.id);
  }

  state.streak = isCorrect ? state.streak + 1 : 0;
  if (state.streak > state.bestStreak) state.bestStreak = state.streak;

  state.lastFeedback = {
    isCorrect,
    latin: askedWord.latin,
    userAnswer: answer,
    correctAnswer,
  };

  flash(
    isCorrect ? 'Doğru ✅' : `Yanlış ❌ | Doğru: ${correctAnswer}`,
    isCorrect ? 'ok' : 'bad'
  );
  window.__msg = motivation(isCorrect, currentScore);

  nextWord();
  if (state.currentWord) setQuestion();
  saveAll();
  render(isCorrect ? 'pop' : 'shake');
}

function resetAll() {
  const progressStore = getProgressStore();
  delete progressStore[state.currentUnitKey];
  localStorage.setItem(progressKey, JSON.stringify(progressStore));

  state.words = loadWords(state.currentUnitKey);
  state.turn = 0;
  state.phase = 'initial';
  state.initialIndex = 0;
  state.reviewQueue = [];
  state.reviewIndex = 0;
  state.streak = 0;
  state.lastFeedback = null;
  state.currentWord = state.words[0] || null;
  window.__msg = 'Bu ünite sıfırlandı ve yeniden başladı. ✨';
  if (state.currentWord) setQuestion();
  saveAll();
  render();
}

function changeUnit(unitKey) {
  if (!isValidUnitKey(unitKey) || unitKey === state.currentUnitKey) return;

  state.currentUnitKey = unitKey;
  state.words = loadWords(unitKey);
  state.turn = 0;
  state.phase = 'initial';
  state.initialIndex = 0;
  state.reviewQueue = [];
  state.reviewIndex = 0;
  state.streak = 0;
  state.lastFeedback = null;
  state.currentWord = state.words[0] || null;
  window.__msg = `${getUnitLabel(unitKey)} seçildi. Başlayalım! 🚀`;
  if (state.currentWord) setQuestion();
  saveAll();
  render();
}

function toggleDark() {
  state.darkMode = !state.darkMode;
  document.body.classList.toggle('dark', state.darkMode);
  saveAll();
  render();
}

function flash(text, type) {
  ui.toast.textContent = text;
  ui.toast.className = `toast ${type}`;
  ui.toast.style.display = 'block';
  setTimeout(() => (ui.toast.style.display = 'none'), 900);
}

function getUnitOptionsHtml() {
  return unitMeta
    .map((unit) => `<option value="${unit.key}" ${unit.key === state.currentUnitKey ? 'selected' : ''}>${unit.label}</option>`)
    .join('');
}

function render(animClass = '') {
  const stats = getStats();
  const word = state.currentWord;
  const msg = window.__msg || 'Başlayalım! İlk kelime seni bekliyor.';
  const feedbackInfo = !state.lastFeedback
    ? ''
    : state.lastFeedback.isCorrect
      ? `<div class="muted" style="margin-top:8px;">Sonuç: Doğru ✅</div>`
      : `<div class="muted" style="margin-top:8px; color:#b91c1c;"><strong>Yanlış:</strong> ${escapeHtml(state.lastFeedback.latin)} → <strong>Doğru cevap:</strong> ${escapeHtml(state.lastFeedback.correctAnswer)}</div>`;

  if (!word && state.phase !== 'completed') {
    ui.app.innerHTML = `
      <div class="container">
        <div class="card"><h2>Bu ünitede kelime bulunamadı.</h2></div>
      </div>`;
    return;
  }

  if (state.phase === 'completed') {
    ui.app.innerHTML = `
      <div class="container">
        <div class="card top">
          <div>
            <h1>Latince Öğrenme</h1>
            <p class="sub">${getUnitLabel(state.currentUnitKey)} tamamlandı</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <select class="btn" id="unitSelect">${getUnitOptionsHtml()}</select>
            <button class="btn" id="themeBtn">${state.darkMode ? '☀️ Aydınlık Mod' : '🌙 Karanlık Mod'}</button>
            <button class="btn" id="resetBtn">Üniteyi Sıfırla</button>
          </div>
        </div>
        <div class="card" style="margin-top:12px;text-align:center;">
          <h2>Tebrikler! 🎓</h2>
          <p>Seçili ünitedeki tüm kelimeleri bitirdin ve ünite sonu tekrarını tamamladın.</p>
          <p>Öğrenme yüzdesi: %${stats.percentage}</p>
          <button class="btn btn-primary" id="restartBtn">Aynı Üniteyi Yeniden Başlat</button>
        </div>
      </div>`;
    bindGlobalButtons();
    return;
  }

  ui.app.innerHTML = `
    <div class="container">
      <div class="card top">
        <div>
          <h1>Latince Öğrenme</h1>
          <p class="sub">${getUnitLabel(state.currentUnitKey)}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <select class="btn" id="unitSelect">${getUnitOptionsHtml()}</select>
          <button class="btn" id="themeBtn">${state.darkMode ? '☀️ Aydınlık Mod' : '🌙 Karanlık Mod'}</button>
          <button class="btn" id="resetBtn">Üniteyi Sıfırla</button>
        </div>
      </div>

      <div class="card progress">
        <div style="display:flex;justify-content:space-between;"><span>Öğrenme Durumu</span><strong>%${stats.percentage}</strong></div>
        <div class="track" style="margin-top:8px;"><div class="fill" style="width:${stats.percentage}%"></div></div>
      </div>

      <div class="row">
        <div>
          <div class="card ${animClass}">
            <span class="phase">${state.phase === 'review' ? 'Ünite Sonu Tekrarı' : 'Öğrenme Modu'}</span>
            <div class="word">${word.latin}</div>
            <div class="muted">Türkçesi nedir?</div>
            ${(word.score < 5) ? '<div class="muted" style="margin-top:6px;"><strong>Test modu aktif:</strong> Puan 5 altı kelimeler çoktan seçmeli gelir.</div>' : ''}
            <div style="margin-top:10px;">
              ${state.questionType === 'written'
                ? `<input class="input" id="answerInput" placeholder="Cevabını yaz..." />`
                : `<div class="options">${state.options.map(o => `<button class="opt" data-opt="${escapeHtml(o)}">${o}</button>`).join('')}</div>`}
            </div>
            <div class="footer">
              <div class="score">Puan: ${word.score}/10</div>
              <button class="btn btn-primary" id="submitBtn">Kontrol Et</button>
            </div>
            ${feedbackInfo}
          </div>
          <div class="card mot"><strong>Motivasyon:</strong> ${msg}</div>
        </div>

        <aside class="card">
          <h3 style="margin-top:0;">Dashboard</h3>
          <div class="grid">
            <div class="stat"><small>Toplam Kelime</small><strong>${stats.total}</strong></div>
            <div class="stat"><small>Öğrenilen</small><strong>${stats.learned}</strong></div>
            <div class="stat"><small>Öğrenme Yüzdesi</small><strong>%${stats.percentage}</strong></div>
            <div class="stat"><small>Tekrar Gereken</small><strong>${stats.repeatNeeded}</strong></div>
          </div>
          <div class="stat" style="margin-top:10px;"><small>Seri</small><strong>${state.streak}</strong><div class="muted">En iyi: ${state.bestStreak}</div></div>
          <h4>Zor Kelimeler</h4>
          <ul class="list">${stats.hardWords.length ? stats.hardWords.map(w => `<li><span>${w.latin}</span><strong>${w.score}/10</strong></li>`).join('') : '<li><span>Zor kelime yok</span><strong>✅</strong></li>'}</ul>
        </aside>
      </div>
    </div>`;

  bindGlobalButtons();
  bindQuestionButtons();
}

function bindGlobalButtons() {
  document.getElementById('themeBtn')?.addEventListener('click', toggleDark);
  document.getElementById('resetBtn')?.addEventListener('click', resetAll);
  document.getElementById('restartBtn')?.addEventListener('click', resetAll);
  document.getElementById('unitSelect')?.addEventListener('change', (event) => changeUnit(event.target.value));
}

function bindQuestionButtons() {
  let selected = '';
  const submitBtn = document.getElementById('submitBtn');

  document.querySelectorAll('.opt').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.opt').forEach(x => x.classList.remove('selected'));
      btn.classList.add('selected');
      selected = btn.dataset.opt;
    });
  });

  submitBtn?.addEventListener('click', () => {
    const val = state.questionType === 'written'
      ? document.getElementById('answerInput')?.value || ''
      : selected;
    if (!normalize(val)) return;
    submit(val);
  });

  document.getElementById('answerInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const val = e.target.value || '';
      if (!normalize(val)) return;
      submit(val);
    }
  });
}

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
