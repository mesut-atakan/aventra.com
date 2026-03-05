import { useEffect } from 'react';
import Dashboard from '../components/Dashboard';
import FeedbackToast from '../components/FeedbackToast';
import ProgressBar from '../components/ProgressBar';
import QuestionCard from '../components/QuestionCard';
import ThemeToggle from '../components/ThemeToggle';
import { useLearningSession } from '../hooks/useLearningSession';
import { useSoundEffects } from '../hooks/useSoundEffects';

function LearningPage() {
  const {
    phase,
    currentWord,
    currentQuestionType,
    currentOptions,
    feedback,
    motivationMessage,
    streak,
    bestStreak,
    darkMode,
    stats,
    submitAnswer,
    toggleDarkMode,
    resetAllProgress,
  } = useLearningSession();

  const { playCorrect, playWrong } = useSoundEffects();

  useEffect(() => {
    document.body.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (feedback === 'correct') playCorrect();
    if (feedback === 'wrong') playWrong();
  }, [feedback, playCorrect, playWrong]);

  return (
    <main className="app-shell">
      <header className="top-bar">
        <div>
          <h1>Latince Öğrenme</h1>
          <p>Duolingo tarzı tekrar sistemi ile kelime ezberleme</p>
        </div>
        <div className="top-actions">
          <ThemeToggle darkMode={darkMode} onToggle={toggleDarkMode} />
          <button type="button" className="reset-btn" onClick={resetAllProgress}>
            İlerlemeyi Sıfırla
          </button>
        </div>
      </header>

      <ProgressBar value={stats.percentage} label="Öğrenme Durumu" />

      <section className="content-grid">
        <div>
          {phase === 'completed' ? (
            <section className="question-card completed-card">
              <h2>Tebrikler! 🎓</h2>
              <p>Tüm kelimeleri tamamladın ve ünite sonu tekrarını bitirdin.</p>
              <p>Öğrenme yüzdesi: %{stats.percentage}</p>
              <button type="button" className="submit-btn" onClick={resetAllProgress}>
                Yeniden Başlat
              </button>
            </section>
          ) : (
            <QuestionCard
              word={currentWord}
              phase={phase}
              questionType={currentQuestionType}
              options={currentOptions}
              onSubmit={submitAnswer}
              feedback={feedback}
            />
          )}

          <section className="motivation-card">
            <h3>Motivasyon</h3>
            <p>{motivationMessage}</p>
          </section>
        </div>

        <Dashboard stats={stats} streak={streak} bestStreak={bestStreak} />
      </section>

      <FeedbackToast feedback={feedback} />
    </main>
  );
}

export default LearningPage;
