interface TopBarProps {
  score: number;
  elapsedSeconds: number;
  moves: number;
}

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function TopBar({ score, elapsedSeconds, moves }: TopBarProps) {
  return (
    <header className="top-bar" aria-label="Game status">
      <div className="top-bar__item top-bar__item--left">
        <span className="top-bar__label">Score</span>{' '}
        <span className="top-bar__value">{score}</span>
      </div>
      <div className="top-bar__item top-bar__item--center" aria-label="Elapsed time">
        <span className="top-bar__value">{formatTime(elapsedSeconds)}</span>
      </div>
      <div className="top-bar__item top-bar__item--right">
        <span className="top-bar__label">Moves</span>{' '}
        <span className="top-bar__value">{moves}</span>
      </div>
    </header>
  );
}
