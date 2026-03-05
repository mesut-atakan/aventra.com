function Dashboard({ stats, streak, bestStreak }) {
  return (
    <aside className="dashboard-card">
      <h2>Dashboard</h2>

      <div className="stats-grid">
        <div className="stat-item">
          <span>Toplam Kelime</span>
          <strong>{stats.total}</strong>
        </div>
        <div className="stat-item">
          <span>Öğrenilen</span>
          <strong>{stats.learnedCount}</strong>
        </div>
        <div className="stat-item">
          <span>Öğrenme Yüzdesi</span>
          <strong>%{stats.percentage}</strong>
        </div>
        <div className="stat-item">
          <span>Tekrar Gereken</span>
          <strong>{stats.repeatNeeded.length}</strong>
        </div>
      </div>

      <div className="streak-box">
        <span>Seri</span>
        <strong>{streak}</strong>
        <small>En iyi: {bestStreak}</small>
      </div>

      <div className="list-box">
        <h3>Zor Kelimeler</h3>
        {stats.hardWords.length === 0 ? (
          <p>Şu an zor kelime yok.</p>
        ) : (
          <ul>
            {stats.hardWords.map((word) => (
              <li key={word.latin}>
                <span>{word.latin}</span>
                <strong>{word.score}/10</strong>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

export default Dashboard;
