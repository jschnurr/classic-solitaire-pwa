import type { GameState, GameStats, Preferences } from '../engine/types';

const KEYS = {
  GAME: 'classic-solitaire:game:v1',
  PREFS: 'classic-solitaire:prefs:v1',
  STATS: 'classic-solitaire:stats:v1',
} as const;

export const DEFAULT_PREFERENCES: Preferences = {
  drawMode: 1,
  fourColorDeck: false,
  leftHanded: false,
  soundEnabled: true,
  feltTheme: 'classic-green',
  cardBackTheme: 'blue-plaid',
};

export const DEFAULT_STATS: GameStats = {
  gamesPlayed: 0,
  gamesWon: 0,
  bestScore: 0,
  bestTimeSeconds: null,
};

export function loadPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(KEYS.PREFS);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<Preferences>;
    return { ...DEFAULT_PREFERENCES, ...parsed };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: Preferences): void {
  try {
    localStorage.setItem(KEYS.PREFS, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStats(): GameStats {
  try {
    const raw = localStorage.getItem(KEYS.STATS);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<GameStats>;
    return { ...DEFAULT_STATS, ...parsed };
  } catch {
    return DEFAULT_STATS;
  }
}

export function saveStats(stats: GameStats): void {
  try {
    localStorage.setItem(KEYS.STATS, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(KEYS.GAME);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (
      !parsed ||
      !Array.isArray(parsed.tableau) ||
      parsed.tableau.length !== 7 ||
      !Array.isArray(parsed.foundations) ||
      parsed.foundations.length !== 4
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(KEYS.GAME, JSON.stringify(state));
  } catch {
    // If history gets too large for quota, trim oldest history entries and retry
    try {
      const trimmed: GameState = { ...state, history: state.history.slice(-60) };
      localStorage.setItem(KEYS.GAME, JSON.stringify(trimmed));
    } catch {
      // Ignore
    }
  }
}
