interface BottomBarProps {
  canUndo: boolean;
  onOpenSettings: () => void;
  onOpenThemes: () => void;
  onOpenPlay: () => void;
  onHint: () => void;
  onUndo: () => void;
}

export function BottomBar({
  canUndo,
  onOpenSettings,
  onOpenThemes,
  onOpenPlay,
  onHint,
  onUndo,
}: BottomBarProps) {
  return (
    <nav className="bottom-bar" aria-label="Game controls">
      <button
        type="button"
        id="btn-settings"
        className="bottom-bar__btn"
        onClick={onOpenSettings}
      >
        <svg viewBox="0 0 24 24" className="bottom-bar__icon icon--settings" aria-hidden="true">
          <path
            fill="currentColor"
            d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.1 7.1 0 0 0-1.63-.94l-.36-2.54a.5.5 0 0 0-.49-.42h-3.84a.5.5 0 0 0-.49.42l-.36 2.54a7.1 7.1 0 0 0-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .6.22l2.39-.96c.5.39 1.05.71 1.63.94l.36 2.54c.04.24.25.42.49.42h3.84c.24 0 .45-.18.49-.42l.36-2.54c.58-.23 1.13-.55 1.63-.94l2.39.96c.22.09.48 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2Z"
          />
        </svg>
        <span className="bottom-bar__label">Settings</span>
      </button>

      <button type="button" id="btn-themes" className="bottom-bar__btn" onClick={onOpenThemes}>
        <svg viewBox="0 0 24 24" className="bottom-bar__icon icon--themes" aria-hidden="true">
          <path
            fill="#4aa8ff"
            d="M12 3a9 9 0 0 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-.95-.5-1.3-.3-.35-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.35A4.65 4.65 0 0 0 22 9.75C22 6 17.5 3 12 3Z"
          />
          <circle cx="7.5" cy="11.5" r="1.5" fill="#ff5a5f" />
          <circle cx="10.5" cy="7.5" r="1.5" fill="#ffd166" />
          <circle cx="15" cy="7.5" r="1.5" fill="#5ce67e" />
          <circle cx="17.5" cy="11" r="1.4" fill="#ffffff" />
        </svg>
        <span className="bottom-bar__label">Themes</span>
      </button>

      <button type="button" id="btn-play" className="bottom-bar__btn" onClick={onOpenPlay}>
        <svg viewBox="0 0 24 24" className="bottom-bar__icon icon--play" aria-hidden="true">
          <path
            fill="currentColor"
            d="M19 10.5h-5.5V5a1.5 1.5 0 0 0-3 0v5.5H5a1.5 1.5 0 0 0 0 3h5.5V19a1.5 1.5 0 0 0 3 0v-5.5H19a1.5 1.5 0 0 0 0-3Z"
          />
        </svg>
        <span className="bottom-bar__label">Play</span>
      </button>

      <button type="button" id="btn-hint" className="bottom-bar__btn" onClick={onHint}>
        <svg viewBox="0 0 24 24" className="bottom-bar__icon icon--hint" aria-hidden="true">
          <path
            fill="#ffd43b"
            d="M12 2a7 7 0 0 0-4 12.74V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.26A7 7 0 0 0 12 2Z"
          />
          <rect x="9" y="19" width="6" height="2" rx="1" fill="#d0d7de" />
          <path
            fill="#7a4b00"
            d="M12 6.5a2.3 2.3 0 0 0-2.3 2.1.8.8 0 0 0 1.6.15.7.7 0 0 1 1.4.05c0 .45-.25.72-.78 1.07-.64.42-1.02.95-1.02 1.83v.2a.8.8 0 1 0 1.6 0v-.15c0-.4.18-.62.66-.94.72-.48 1.24-1.08 1.24-2.06A2.35 2.35 0 0 0 12 6.5Zm0 6.7a.95.95 0 1 0 0 1.9.95.95 0 0 0 0-1.9Z"
          />
        </svg>
        <span className="bottom-bar__label">Hint</span>
      </button>

      <button
        type="button"
        id="btn-undo"
        className="bottom-bar__btn"
        onClick={onUndo}
        disabled={!canUndo}
      >
        <svg viewBox="0 0 24 24" className="bottom-bar__icon icon--undo" aria-hidden="true">
          <path
            fill="currentColor"
            d="M10.5 7.5V4.2a.7.7 0 0 0-1.17-.52L2.8 9.63a.75.75 0 0 0 0 1.12l6.53 5.95a.7.7 0 0 0 1.17-.52v-3.3c4.45 0 7.45 1.3 9.28 4.42.3.52 1.08.28 1.02-.32-.65-6.1-4.3-9.48-10.3-9.48Z"
          />
        </svg>
        <span className="bottom-bar__label">Undo</span>
      </button>
    </nav>
  );
}
