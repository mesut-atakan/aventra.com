import { useEffect, useMemo, useState } from 'react';
import { wordDataset } from '../data/words';
import {
  createMultipleChoiceOptions,
  getLearningStats,
  getMotivationMessage,
  getRandomCooldown,
  isWrittenAnswerCorrect,
  pickAdaptiveWord,
  shuffleAllWords,
  updateWordScore,
} from '../services/learningEngine';
import {
  clearWordProgress,
  loadPreferences,
  loadWordProgress,
  savePreferences,
  saveWordProgress,
} from '../services/storageService';

function pickQuestionType() {
  return Math.random() < 0.5 ? 'written' : 'multiple';
}

function setQuestionForWord(word, allWords, setQuestionType, setOptions) {
  const type = pickQuestionType();
  setQuestionType(type);
  if (type === 'multiple') {
    setOptions(createMultipleChoiceOptions(word, allWords));
  } else {
    setOptions([]);
  }
}

export function useLearningSession() {
  const [words, setWords] = useState(() => loadWordProgress(wordDataset));
  const [phase, setPhase] = useState('initial');
  const [turn, setTurn] = useState(0);
  const [currentWord, setCurrentWord] = useState(() => wordDataset[0]);
  const [currentQuestionType, setCurrentQuestionType] = useState('written');
  const [currentOptions, setCurrentOptions] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [motivationMessage, setMotivationMessage] = useState('Başlayalım! İlk kelime seni bekliyor.');
  const [streak, setStreak] = useState(0);
  const [initialIndex, setInitialIndex] = useState(0);
  const [reviewQueue, setReviewQueue] = useState([]);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [preferences, setPreferences] = useState(() => loadPreferences());

  useEffect(() => {
    setQuestionForWord(currentWord, words, setCurrentQuestionType, setCurrentOptions);
  }, [currentWord, words]);

  useEffect(() => {
    saveWordProgress(words);
  }, [words]);

  useEffect(() => {
    savePreferences(preferences);
  }, [preferences]);

  const stats = useMemo(() => getLearningStats(words), [words]);

  const selectNextWord = (updatedWords, nextTurn, nextPhase, nextInitialIndex, nextReviewIndex, nextReviewQueue) => {
    if (nextPhase === 'initial') {
      const nextWord = updatedWords[nextInitialIndex];
      if (nextWord) {
        setCurrentWord(nextWord);
        return;
      }

      const hasPending = updatedWords.some((item) => item.score < 10);
      if (!hasPending) {
        const queue = shuffleAllWords(updatedWords);
        setPhase('review');
        setReviewQueue(queue);
        setReviewIndex(0);
        setCurrentWord(queue[0]);
        return;
      }

      setPhase('adaptive');
      const adaptiveWord = pickAdaptiveWord(updatedWords, nextTurn);
      setCurrentWord(adaptiveWord ?? updatedWords[0]);
      return;
    }

    if (nextPhase === 'adaptive') {
      const hasPending = updatedWords.some((item) => item.score < 10);
      if (!hasPending) {
        const queue = shuffleAllWords(updatedWords);
        setPhase('review');
        setReviewQueue(queue);
        setReviewIndex(0);
        setCurrentWord(queue[0]);
        return;
      }

      const adaptiveWord = pickAdaptiveWord(updatedWords, nextTurn);
      setCurrentWord(adaptiveWord ?? updatedWords[0]);
      return;
    }

    if (nextPhase === 'review') {
      const queueWord = nextReviewQueue[nextReviewIndex];
      if (queueWord) {
        setCurrentWord(queueWord);
        return;
      }
      setPhase('completed');
      return;
    }
  };

  const submitAnswer = (answer) => {
    if (!currentWord || phase === 'completed') return;

    const isCorrect = isWrittenAnswerCorrect(answer, currentWord.turkish);
    const nextTurn = turn + 1;
    setTurn(nextTurn);
    setFeedback(isCorrect ? 'correct' : 'wrong');
    setTimeout(() => setFeedback(null), 700);

    setStreak((prev) => {
      const next = isCorrect ? prev + 1 : 0;
      if (next > preferences.bestStreak) {
        setPreferences((old) => ({ ...old, bestStreak: next }));
      }
      return next;
    });

    let updatedWords = words;
    let nextPhase = phase;
    let nextInitialIndex = initialIndex;
    let nextReviewIndex = reviewIndex;
    let nextReviewQueue = reviewQueue;
    let visibleScore = currentWord.score;

    if (phase !== 'review') {
      // Ana öğrenme döngüsünde puan güncellenir.
      updatedWords = words.map((item) => {
        if (item.latin !== currentWord.latin) return item;

        const updated = updateWordScore(item, isCorrect);
        visibleScore = updated.score;
        return {
          ...updated,
          nextEligibleTurn: nextTurn + getRandomCooldown(),
        };
      });
      setWords(updatedWords);
    }

    if (phase === 'initial') {
      nextInitialIndex = initialIndex + 1;
      setInitialIndex(nextInitialIndex);
    }

    if (phase === 'review') {
      // Ünite sonu tekrarında puanlar değişmez, yalnızca pekiştirme yapılır.
      nextReviewIndex = reviewIndex + 1;
      setReviewIndex(nextReviewIndex);
      visibleScore = currentWord.score;
    }

    setMotivationMessage(getMotivationMessage(visibleScore, isCorrect, phase));
    selectNextWord(updatedWords, nextTurn, nextPhase, nextInitialIndex, nextReviewIndex, nextReviewQueue);
  };

  const toggleDarkMode = () => {
    setPreferences((old) => ({ ...old, darkMode: !old.darkMode }));
  };

  const resetAllProgress = () => {
    clearWordProgress();
    setWords(wordDataset);
    setPhase('initial');
    setTurn(0);
    setCurrentWord(wordDataset[0]);
    setCurrentQuestionType('written');
    setCurrentOptions([]);
    setFeedback(null);
    setMotivationMessage('Sıfırdan başlıyorsun, harika bir karar! ✨');
    setStreak(0);
    setInitialIndex(0);
    setReviewQueue([]);
    setReviewIndex(0);
  };

  return {
    words,
    phase,
    currentWord,
    currentQuestionType,
    currentOptions,
    feedback,
    motivationMessage,
    streak,
    bestStreak: preferences.bestStreak,
    darkMode: preferences.darkMode,
    stats,
    submitAnswer,
    toggleDarkMode,
    resetAllProgress,
  };
}
