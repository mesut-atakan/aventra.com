import { useEffect, useState } from 'react';

function QuestionCard({ word, phase, questionType, options, onSubmit, feedback }) {
  const [inputValue, setInputValue] = useState('');
  const [selectedOption, setSelectedOption] = useState('');

  useEffect(() => {
    setInputValue('');
    setSelectedOption('');
  }, [word?.latin, questionType]);

  if (!word) {
    return <section className="question-card">Yüklüyor...</section>;
  }

  const isReview = phase === 'review';
  const canSubmit = questionType === 'written' ? inputValue.trim().length > 0 : !!selectedOption;

  const submit = () => {
    const answer = questionType === 'written' ? inputValue : selectedOption;
    onSubmit(answer);
  };

  return (
    <section className={`question-card ${feedback === 'correct' ? 'correct-pop' : ''} ${feedback === 'wrong' ? 'wrong-shake' : ''}`}>
      <div className="phase-chip">{isReview ? 'Ünite Sonu Tekrarı' : 'Öğrenme Modu'}</div>

      <h1>{word.latin}</h1>
      <p>Türkçesi nedir?</p>

      {questionType === 'written' ? (
        <div className="answer-box">
          <input
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            placeholder="Cevabını yaz..."
            autoFocus
          />
        </div>
      ) : (
        <div className="options-grid">
          {options.map((option) => (
            <button
              key={option}
              type="button"
              className={`option-btn ${selectedOption === option ? 'selected' : ''}`}
              onClick={() => setSelectedOption(option)}
            >
              {option}
            </button>
          ))}
        </div>
      )}

      <div className="question-footer">
        <div className="score-tag">Puan: {word.score}/10</div>
        <button type="button" onClick={submit} disabled={!canSubmit} className="submit-btn">
          Kontrol Et
        </button>
      </div>
    </section>
  );
}

export default QuestionCard;
