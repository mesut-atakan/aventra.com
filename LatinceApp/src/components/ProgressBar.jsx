function ProgressBar({ value, label }) {
  return (
    <div className="progress-wrapper">
      <div className="progress-label-row">
        <span>{label}</span>
        <span>%{value}</span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export default ProgressBar;
