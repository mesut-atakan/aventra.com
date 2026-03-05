function FeedbackToast({ feedback }) {
  if (!feedback) return null;

  const isCorrect = feedback === 'correct';
  return (
    <div className={`feedback-toast ${isCorrect ? 'toast-correct' : 'toast-wrong'}`}>
      {isCorrect ? 'Doğru! ✅' : 'Yanlış! ❌'}
    </div>
  );
}

export default FeedbackToast;
