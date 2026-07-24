interface StatsProps {
  total: number;
  done: number;
  visibleCount: number;
}

export function Stats({ total, done, visibleCount }: StatsProps) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div className="stats card">
      <div className="stat">
        <b>{done}</b>
        <span>Visited</span>
      </div>
      <div className="stat">
        <b>{total}</b>
        <span>Total sites</span>
      </div>
      <div className="stat">
        <b>{pct}%</b>
        <span>Complete</span>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${pct}% of sites visited`}
      >
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="stat">
        <b>{visibleCount}</b>
        <span>Shown</span>
      </div>
    </div>
  );
}
