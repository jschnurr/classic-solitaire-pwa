export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
export type CardColor = 'red' | 'black';
export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  faceUp: boolean;
}

export type PileLocation =
  | { type: 'stock' }
  | { type: 'waste' }
  | { type: 'foundation'; index: number }
  | { type: 'tableau'; index: number };

export type DrawMode = 1 | 3;
export type DealType = 'winning' | 'random';
export type GameStatus = 'idle' | 'playing' | 'won';

export interface GameSnapshot {
  stock: Card[];
  waste: Card[];
  foundations: [Card[], Card[], Card[], Card[]];
  tableau: [Card[], Card[], Card[], Card[], Card[], Card[], Card[]];
  score: number;
  moves: number;
  recycleCount: number;
}

export interface GameState extends GameSnapshot {
  seed: number;
  dealType: DealType;
  dealNumber: number | null;
  drawMode: DrawMode;
  elapsedSeconds: number;
  status: GameStatus;
  history: GameSnapshot[];
}

export interface HintMove {
  from: PileLocation;
  cardIndex?: number;
  to: PileLocation;
  description: string;
}

export type FeltThemeId = 'classic-green' | 'deep-forest' | 'navy-blue' | 'burgundy' | 'warm-slate';
export type CardBackThemeId = 'blue-plaid' | 'crimson-lattice' | 'forest-pine' | 'royal-gold' | 'minimal-navy';

export interface Preferences {
  drawMode: DrawMode;
  fourColorDeck: boolean;
  leftHanded: boolean;
  soundEnabled: boolean;
  feltTheme: FeltThemeId;
  cardBackTheme: CardBackThemeId;
}

export interface GameStats {
  gamesPlayed: number;
  gamesWon: number;
  bestScore: number;
  bestTimeSeconds: number | null;
}
