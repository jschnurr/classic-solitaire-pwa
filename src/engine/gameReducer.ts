import { dealKlondike } from './deck';
import { findBestAutoMove, getCardsToMove, isGameWon, isLegalMove } from './rules';
import { applyScoreDelta, calculateMoveScoreDelta, calculateRecycleScoreDelta } from './scoring';
import type { Card, DealType, DrawMode, GameSnapshot, GameState, PileLocation } from './types';

export type GameAction =
  | { type: 'NEW_GAME'; seed: number; drawMode: DrawMode; dealType: DealType; dealNumber: number | null }
  | { type: 'REPLAY_GAME' }
  | { type: 'DRAW_STOCK' }
  | { type: 'MOVE_CARDS'; from: PileLocation; to: PileLocation; cardIndex?: number }
  | { type: 'AUTO_MOVE_CARD'; from: PileLocation; cardIndex?: number }
  | { type: 'UNDO' }
  | { type: 'TICK_TIMER' }
  | { type: 'SET_DRAW_MODE'; drawMode: DrawMode }
  | { type: 'LOAD_STATE'; state: GameState };

function cloneCards(cards: readonly Card[]): Card[] {
  return cards.map((c) => ({ ...c }));
}

function takeSnapshot(state: GameState): GameSnapshot {
  return {
    stock: cloneCards(state.stock),
    waste: cloneCards(state.waste),
    foundations: [
      cloneCards(state.foundations[0]),
      cloneCards(state.foundations[1]),
      cloneCards(state.foundations[2]),
      cloneCards(state.foundations[3]),
    ],
    tableau: [
      cloneCards(state.tableau[0]),
      cloneCards(state.tableau[1]),
      cloneCards(state.tableau[2]),
      cloneCards(state.tableau[3]),
      cloneCards(state.tableau[4]),
      cloneCards(state.tableau[5]),
      cloneCards(state.tableau[6]),
    ],
    score: state.score,
    moves: state.moves,
    recycleCount: state.recycleCount,
  };
}

function applyMove(
  state: GameState,
  from: PileLocation,
  to: PileLocation,
  cardIndex?: number,
): GameState {
  if (!isLegalMove(state, from, to, cardIndex)) {
    return state;
  }

  const movingCards = getCardsToMove(state, from, cardIndex);
  if (!movingCards) return state;

  const snapshot = takeSnapshot(state);
  const nextWaste = cloneCards(state.waste);
  const nextFoundations: [Card[], Card[], Card[], Card[]] = [
    cloneCards(state.foundations[0]),
    cloneCards(state.foundations[1]),
    cloneCards(state.foundations[2]),
    cloneCards(state.foundations[3]),
  ];
  const nextTableau: [Card[], Card[], Card[], Card[], Card[], Card[], Card[]] = [
    cloneCards(state.tableau[0]),
    cloneCards(state.tableau[1]),
    cloneCards(state.tableau[2]),
    cloneCards(state.tableau[3]),
    cloneCards(state.tableau[4]),
    cloneCards(state.tableau[5]),
    cloneCards(state.tableau[6]),
  ];

  let revealedTableauCard = false;

  // Remove from source
  if (from.type === 'waste') {
    nextWaste.pop();
  } else if (from.type === 'foundation') {
    nextFoundations[from.index].pop();
  } else if (from.type === 'tableau') {
    const pile = nextTableau[from.index];
    const startIdx = cardIndex ?? pile.length - 1;
    pile.splice(startIdx);
    if (pile.length > 0 && !pile[pile.length - 1].faceUp) {
      pile[pile.length - 1] = { ...pile[pile.length - 1], faceUp: true };
      revealedTableauCard = true;
    }
  }

  // Add to destination
  const pushedCards = movingCards.map((c) => ({ ...c, faceUp: true }));
  if (to.type === 'foundation') {
    nextFoundations[to.index].push(...pushedCards);
  } else if (to.type === 'tableau') {
    nextTableau[to.index].push(...pushedCards);
  }

  const delta = calculateMoveScoreDelta(from, to, revealedTableauCard);
  const nextState: GameState = {
    ...state,
    waste: nextWaste,
    foundations: nextFoundations,
    tableau: nextTableau,
    score: applyScoreDelta(state.score, delta),
    moves: state.moves + 1,
    status: 'playing',
    history: [...state.history, snapshot],
  };

  if (isGameWon(nextState)) {
    return { ...nextState, status: 'won' };
  }

  return nextState;
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'NEW_GAME':
      return dealKlondike(action.seed, action.drawMode, action.dealType, action.dealNumber);

    case 'REPLAY_GAME':
      return dealKlondike(state.seed, state.drawMode, state.dealType, state.dealNumber);

    case 'SET_DRAW_MODE':
      return { ...state, drawMode: action.drawMode };

    case 'LOAD_STATE':
      return action.state;

    case 'TICK_TIMER':
      if (state.status !== 'playing') return state;
      return { ...state, elapsedSeconds: state.elapsedSeconds + 1 };

    case 'DRAW_STOCK': {
      if (state.status === 'won') return state;
      if (state.stock.length === 0 && state.waste.length === 0) return state;

      const snapshot = takeSnapshot(state);

      if (state.stock.length === 0) {
        // Recycle waste back into stock (reversed so original draw order is preserved)
        const recycledStock = cloneCards(state.waste)
          .reverse()
          .map((c) => ({ ...c, faceUp: false }));
        const nextRecycleCount = state.recycleCount + 1;
        const penalty = calculateRecycleScoreDelta(state.drawMode, nextRecycleCount);

        return {
          ...state,
          stock: recycledStock,
          waste: [],
          recycleCount: nextRecycleCount,
          score: applyScoreDelta(state.score, penalty),
          moves: state.moves + 1,
          status: 'playing',
          history: [...state.history, snapshot],
        };
      }

      const drawCount = Math.min(state.drawMode, state.stock.length);
      const nextStock = cloneCards(state.stock);
      const nextWaste = cloneCards(state.waste);

      for (let i = 0; i < drawCount; i++) {
        const drawn = nextStock.pop()!;
        nextWaste.push({ ...drawn, faceUp: true });
      }

      return {
        ...state,
        stock: nextStock,
        waste: nextWaste,
        moves: state.moves + 1,
        status: 'playing',
        history: [...state.history, snapshot],
      };
    }

    case 'MOVE_CARDS': {
      if (state.status === 'won') return state;
      return applyMove(state, action.from, action.to, action.cardIndex);
    }

    case 'AUTO_MOVE_CARD': {
      if (state.status === 'won') return state;
      const dest = findBestAutoMove(state, action.from, action.cardIndex);
      if (!dest) return state;
      return applyMove(state, action.from, dest, action.cardIndex);
    }

    case 'UNDO': {
      if (state.history.length === 0) return state;
      const prev = state.history[state.history.length - 1];
      return {
        ...state,
        stock: prev.stock,
        waste: prev.waste,
        foundations: prev.foundations,
        tableau: prev.tableau,
        score: prev.score,
        moves: prev.moves,
        recycleCount: prev.recycleCount,
        status: prev.moves === 0 ? 'idle' : 'playing',
        history: state.history.slice(0, -1),
      };
    }

    default:
      return state;
  }
}
