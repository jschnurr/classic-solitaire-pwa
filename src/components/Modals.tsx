import type { DealType, DrawMode, GameStats, Preferences } from '../engine/types';
import { CARD_BACK_THEMES, FELT_THEMES } from '../themes/themes';
import { ModalDialog } from './ModalDialog';

function formatBestTime(seconds: number | null): string {
  if (seconds === null) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface PlayModalProps {
  open: boolean;
  dealType: DealType;
  dealNumber: number | null;
  drawMode: DrawMode;
  onClose: () => void;
  onNewWinningDeal: () => void;
  onReplayDeal: () => void;
  onNewRandomDeal: () => void;
}

export function PlayModal({
  open,
  dealType,
  dealNumber,
  drawMode,
  onClose,
  onNewWinningDeal,
  onReplayDeal,
  onNewRandomDeal,
}: PlayModalProps) {
  return (
    <ModalDialog open={open} title="New Game" onClose={onClose}>
      <p className="modal-subtitle">
        Current:{' '}
        <strong>
          {dealType === 'winning' && dealNumber ? `Winning Deal #${dealNumber}` : 'Random Deal'}
        </strong>{' '}
        • Draw {drawMode}
      </p>

      <div className="modal-actions">
        <button
          type="button"
          className="btn-primary btn-primary--large"
          onClick={() => {
            onNewWinningDeal();
            onClose();
          }}
        >
          New Winning Deal
          <span className="btn-subtext">Guaranteed solvable shuffle</span>
        </button>

        <button
          type="button"
          className="btn-secondary btn-secondary--large"
          onClick={() => {
            onReplayDeal();
            onClose();
          }}
        >
          Replay Current Deal
          <span className="btn-subtext">Start this exact hand from the beginning</span>
        </button>

        <button
          type="button"
          className="btn-secondary btn-secondary--large"
          onClick={() => {
            onNewRandomDeal();
            onClose();
          }}
        >
          New Random Deal
          <span className="btn-subtext">Classic pure random shuffle</span>
        </button>
      </div>
    </ModalDialog>
  );
}

interface ThemesModalProps {
  open: boolean;
  preferences: Preferences;
  onClose: () => void;
  onChangePreferences: (patch: Partial<Preferences>) => void;
}

export function ThemesModal({
  open,
  preferences,
  onClose,
  onChangePreferences,
}: ThemesModalProps) {
  return (
    <ModalDialog open={open} title="Themes" onClose={onClose}>
      <section className="theme-section">
        <h2 className="section-heading">Table Felt</h2>
        <div className="theme-grid">
          {FELT_THEMES.map((theme) => {
            const active = preferences.feltTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                className={`theme-swatch ${active ? 'theme-swatch--active' : ''}`}
                onClick={() => onChangePreferences({ feltTheme: theme.id })}
                aria-pressed={active}
              >
                <span
                  className="theme-swatch__circle"
                  style={{
                    background: `radial-gradient(circle at 35% 30%, ${theme.bgCenter}, ${theme.bgEdge})`,
                  }}
                />
                <span className="theme-swatch__name">{theme.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="theme-section">
        <h2 className="section-heading">Card Back</h2>
        <div className="theme-grid">
          {CARD_BACK_THEMES.map((back) => {
            const active = preferences.cardBackTheme === back.id;
            return (
              <button
                key={back.id}
                type="button"
                className={`theme-swatch ${active ? 'theme-swatch--active' : ''}`}
                onClick={() => onChangePreferences({ cardBackTheme: back.id })}
                aria-pressed={active}
              >
                <span
                  className={`theme-swatch__card card-back--${back.pattern}`}
                  style={{
                    ['--back-primary' as string]: back.primary,
                    ['--back-accent' as string]: back.accent,
                  }}
                />
                <span className="theme-swatch__name">{back.name}</span>
              </button>
            );
          })}
        </div>
      </section>
    </ModalDialog>
  );
}

interface SettingsModalProps {
  open: boolean;
  preferences: Preferences;
  stats: GameStats;
  canShowInstall: boolean;
  onInstallClick: () => void;
  onClose: () => void;
  onChangePreferences: (patch: Partial<Preferences>) => void;
  onResetStats: () => void;
}

export function SettingsModal({
  open,
  preferences,
  stats,
  canShowInstall,
  onInstallClick,
  onClose,
  onChangePreferences,
  onResetStats,
}: SettingsModalProps) {
  const winRate =
    stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;

  return (
    <ModalDialog open={open} title="Settings" onClose={onClose}>
      {canShowInstall && (
        <button
          type="button"
          className="btn-primary install-settings-btn"
          onClick={() => {
            onClose();
            onInstallClick();
          }}
        >
          Install App on Home Screen
          <span className="btn-subtext">Play full-screen &amp; offline with one tap</span>
        </button>
      )}
      <div className="settings-list">
        <div className="setting-row">
          <div className="setting-row__info">
            <span className="setting-row__title">Draw Mode</span>
            <span className="setting-row__desc">Cards turned from the stock pile</span>
          </div>
          <div className="segmented-control" role="group" aria-label="Draw Mode">
            <button
              type="button"
              className={`segmented-control__btn ${preferences.drawMode === 1 ? 'segmented-control__btn--active' : ''}`}
              aria-pressed={preferences.drawMode === 1}
              onClick={() => onChangePreferences({ drawMode: 1 })}
            >
              Draw 1
            </button>
            <button
              type="button"
              className={`segmented-control__btn ${preferences.drawMode === 3 ? 'segmented-control__btn--active' : ''}`}
              aria-pressed={preferences.drawMode === 3}
              onClick={() => onChangePreferences({ drawMode: 3 })}
            >
              Draw 3
            </button>
          </div>
        </div>

        <label className="setting-row setting-row--toggle">
          <div className="setting-row__info">
            <span className="setting-row__title">4-Color Deck</span>
            <span className="setting-row__desc">Blue Diamonds &amp; Green Clubs for easier reading</span>
          </div>
          <input
            type="checkbox"
            className="toggle-switch"
            checked={preferences.fourColorDeck}
            onChange={(e) => onChangePreferences({ fourColorDeck: e.target.checked })}
          />
        </label>

        <label className="setting-row setting-row--toggle">
          <div className="setting-row__info">
            <span className="setting-row__title">Left-Handed Layout</span>
            <span className="setting-row__desc">Places the draw pile on the left side</span>
          </div>
          <input
            type="checkbox"
            className="toggle-switch"
            checked={preferences.leftHanded}
            onChange={(e) => onChangePreferences({ leftHanded: e.target.checked })}
          />
        </label>

        <label className="setting-row setting-row--toggle">
          <div className="setting-row__info">
            <span className="setting-row__title">Sound Effects</span>
            <span className="setting-row__desc">Gentle card flip and win sounds</span>
          </div>
          <input
            type="checkbox"
            className="toggle-switch"
            checked={preferences.soundEnabled}
            onChange={(e) => onChangePreferences({ soundEnabled: e.target.checked })}
          />
        </label>
      </div>

      <section className="stats-box" aria-label="Game Statistics">
        <div className="stats-box__header">
          <h2 className="section-heading">Your Statistics</h2>
          {stats.gamesPlayed > 0 && (
            <button type="button" className="btn-text-danger" onClick={onResetStats}>
              Reset
            </button>
          )}
        </div>
        <div className="stats-grid">
          <div className="stat-item">
            <span className="stat-item__label">Played</span>
            <strong className="stat-item__value">{stats.gamesPlayed}</strong>
          </div>
          <div className="stat-item">
            <span className="stat-item__label">Won</span>
            <strong className="stat-item__value">{stats.gamesWon}</strong>
          </div>
          <div className="stat-item">
            <span className="stat-item__label">Win Rate</span>
            <strong className="stat-item__value">{winRate}%</strong>
          </div>
          <div className="stat-item">
            <span className="stat-item__label">Best Score</span>
            <strong className="stat-item__value">{stats.bestScore}</strong>
          </div>
          <div className="stat-item">
            <span className="stat-item__label">Best Time</span>
            <strong className="stat-item__value">{formatBestTime(stats.bestTimeSeconds)}</strong>
          </div>
        </div>
      </section>
    </ModalDialog>
  );
}
