const SCORE_STEP = 2;
const SCORE_MIN = 0;
const SCORE_MAX = 10;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function normalizeAnswer(value) {
  return value
    .toLocaleLowerCase('tr-TR')
    .trim()
    .replace(/\s+/g, ' ');
}

export function isWrittenAnswerCorrect(input, expected) {
  return normalizeAnswer(input) === normalizeAnswer(expected);
}

export function updateWordScore(word, isCorrect) {
  const nextScore = isCorrect
    ? clamp(word.score + SCORE_STEP, SCORE_MIN, SCORE_MAX)
    : clamp(word.score - SCORE_STEP, SCORE_MIN, SCORE_MAX);

  return {
    ...word,
    score: nextScore,
    lastAsked: Date.now(),
    correctCount: isCorrect ? word.correctCount + 1 : word.correctCount,
    wrongCount: isCorrect ? word.wrongCount : word.wrongCount + 1,
  };
}

export function createMultipleChoiceOptions(currentWord, allWords) {
  const otherOptions = allWords
    .filter((item) => item.latin !== currentWord.latin)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3)
    .map((item) => item.turkish);

  const options = [currentWord.turkish, ...otherOptions].sort(() => Math.random() - 0.5);
  return options;
}

export function getLearningStats(words) {
  const total = words.length;
  const learnedWords = words.filter((item) => item.score >= SCORE_MAX);
  const repeatNeeded = words.filter((item) => item.score < SCORE_MAX);
  const hardWords = [...words]
    .filter((item) => item.wrongCount > item.correctCount || item.score <= 4)
    .sort((a, b) => a.score - b.score || b.wrongCount - a.wrongCount)
    .slice(0, 5);

  const learnedCount = learnedWords.length;
  const percentage = total === 0 ? 0 : Math.round((learnedCount / total) * 100);

  return {
    total,
    learnedCount,
    percentage,
    hardWords,
    repeatNeeded,
  };
}

export function getMotivationMessage(score, isCorrect, phase) {
  if (phase === 'review') {
    return isCorrect ? 'Süper tekrar! Bilgi pekişiyor. 🔁' : 'Tekrarda hata normal, devam et! 💪';
  }

  if (isCorrect && score >= 10) return 'Mükemmel! Bu kelime tamamen öğrenildi. 🏆';
  if (isCorrect && score >= 8) return 'Harika! Bu kelimeyi öğrenmeye çok yaklaştın. 🎉';
  if (isCorrect) return 'Güzel gidiyorsun, ivmeyi koru! 🚀';

  if (score <= 2) return 'Bu kelimeyi birlikte güçlendirelim. Tekrar geliyor. 📌';
  return 'Yanlış yapmak öğrenmenin parçası. Bir sonraki soru sende! 🌱';
}

export function getRandomCooldown() {
  return Math.floor(Math.random() * 3) + 1;
}

export function pickAdaptiveWord(words, currentTurn) {
  const pending = words.filter((item) => item.score < SCORE_MAX);
  if (pending.length === 0) return null;

  const dueWords = pending.filter((item) => (item.nextEligibleTurn ?? 0) <= currentTurn);
  const pool = dueWords.length > 0 ? dueWords : pending;

  const sorted = [...pool].sort((a, b) => {
    if (a.score !== b.score) return a.score - b.score;
    const aMistakeGap = a.wrongCount - a.correctCount;
    const bMistakeGap = b.wrongCount - b.correctCount;
    return bMistakeGap - aMistakeGap;
  });

  const hardestSlice = sorted.slice(0, Math.min(5, sorted.length));
  return hardestSlice[Math.floor(Math.random() * hardestSlice.length)];
}

export function shuffleAllWords(words) {
  return [...words].sort(() => Math.random() - 0.5);
}
