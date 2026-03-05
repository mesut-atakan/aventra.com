const WORD_PROGRESS_KEY = 'latinWordsProgressV1';
const APP_PREFS_KEY = 'latinAppPreferencesV1';

export function loadWordProgress(baseWords) {
  const raw = localStorage.getItem(WORD_PROGRESS_KEY);
  if (!raw) return baseWords;

  try {
    const saved = JSON.parse(raw);
    const map = new Map(saved.map((item) => [item.latin, item]));

    return baseWords.map((word) => {
      const persisted = map.get(word.latin);
      if (!persisted) return word;

      return {
        ...word,
        score: persisted.score ?? 0,
        lastAsked: persisted.lastAsked ?? null,
        correctCount: persisted.correctCount ?? 0,
        wrongCount: persisted.wrongCount ?? 0,
        nextEligibleTurn: persisted.nextEligibleTurn ?? 0,
      };
    });
  } catch {
    return baseWords;
  }
}

export function saveWordProgress(words) {
  localStorage.setItem(WORD_PROGRESS_KEY, JSON.stringify(words));
}

export function clearWordProgress() {
  localStorage.removeItem(WORD_PROGRESS_KEY);
}

export function loadPreferences() {
  const raw = localStorage.getItem(APP_PREFS_KEY);
  if (!raw) {
    return { darkMode: false, bestStreak: 0 };
  }

  try {
    return { darkMode: false, bestStreak: 0, ...JSON.parse(raw) };
  } catch {
    return { darkMode: false, bestStreak: 0 };
  }
}

export function savePreferences(prefs) {
  localStorage.setItem(APP_PREFS_KEY, JSON.stringify(prefs));
}
