import { getSuitColor } from './deck';
import type { Card, GameState, PileLocation } from './types';

export function canMoveToFoundation(card: Card, foundationPile: readonly Card[]): boolean {
  if (!card.faceUp) return false;
  if (foundationPile.length === 0) {
    return card.rank === 1;
  }
  const top = foundationPile[foundationPile.length - 1];
  return top.suit === card.suit && card.rank === top.rank + 1;
}

export function canMoveToTableau(card: Card, tableauPile: readonly Card[]): boolean {
  if (!card.faceUp) return false;
  if (tableauPile.length === 0) {
    return card.rank === 13;
  }
  const top = tableauPile[tableauPile.length - 1];
  if (!top.faceUp) return false;
  return getSuitColor(card.suit) !== getSuitColor(top.suit) && card.rank === top.rank - 1;
}

export function isValidTableauRun(cards: readonly Card[]): boolean {
  if (cards.length === 0) return false;
  for (let i = 0; i < cards.length; i++) {
    if (!cards[i].faceUp) return false;
    if (i > 0) {
      const prev = cards[i - 1];
      const curr = cards[i];
      if (getSuitColor(prev.suit) === getSuitColor(curr.suit)) return false;
      if (curr.rank !== prev.rank - 1) return false;
    }
  }
  return true;
}

export function getCardsToMove(
  state: GameState,
  from: PileLocation,
  cardIndex?: number,
): Card[] | null {
  if (from.type === 'waste') {
    if (state.waste.length === 0) return null;
    return [state.waste[state.waste.length - 1]];
  }
  if (from.type === 'foundation') {
    const pile = state.foundations[from.index];
    if (!pile || pile.length === 0) return null;
    return [pile[pile.length - 1]];
  }
  if (from.type === 'tableau') {
    const pile = state.tableau[from.index];
    if (!pile || pile.length === 0) return null;
    const idx = cardIndex ?? pile.length - 1;
    if (idx < 0 || idx >= pile.length) return null;
    const slice = pile.slice(idx);
    if (!isValidTableauRun(slice)) return null;
    return slice;
  }
  return null;
}

export function isLegalMove(
  state: GameState,
  from: PileLocation,
  to: PileLocation,
  cardIndex?: number,
): boolean {
  if (from.type === 'stock' || to.type === 'stock' || to.type === 'waste') return false;
  if (from.type === to.type && 'index' in from && 'index' in to && from.index === to.index) {
    return false;
  }

  const cards = getCardsToMove(state, from, cardIndex);
  if (!cards || cards.length === 0) return false;

  if (to.type === 'foundation') {
    if (cards.length !== 1) return false;
    return canMoveToFoundation(cards[0], state.foundations[to.index]);
  }

  if (to.type === 'tableau') {
    return canMoveToTableau(cards[0], state.tableau[to.index]);
  }

  return false;
}

/**
 * Finds the best automatic destination for a single-tap move.
 * Priority:
 * 1. Foundation (if single top card, and not already on a foundation)
 * 2. Non-empty tableau column
 * 3. Empty tableau column (for Kings; avoids shuffling a bottom King between empty columns unless no other choice)
 */
export function findBestAutoMove(
  state: GameState,
  from: PileLocation,
  cardIndex?: number,
): PileLocation | null {
  const cards = getCardsToMove(state, from, cardIndex);
  if (!cards || cards.length === 0) return null;

  const leadCard = cards[0];

  // 1. Foundation first if single card and not coming from foundation
  if (cards.length === 1 && from.type !== 'foundation') {
    for (let i = 0; i < 4; i++) {
      if (canMoveToFoundation(leadCard, state.foundations[i])) {
        return { type: 'foundation', index: i };
      }
    }
  }

  // 2. Non-empty tableau columns
  for (let i = 0; i < 7; i++) {
    if (from.type === 'tableau' && from.index === i) continue;
    if (state.tableau[i].length > 0 && canMoveToTableau(leadCard, state.tableau[i])) {
      return { type: 'tableau', index: i };
    }
  }

  // 3. Empty tableau column (only for Kings)
  if (leadCard.rank === 13) {
    // Avoid pointless move of a King that is already at index 0 of a tableau column
    const isAlreadyBaseKing = from.type === 'tableau' && (cardIndex ?? state.tableau[from.index].length - 1) === 0;
    if (!isAlreadyBaseKing) {
      for (let i = 0; i < 7; i++) {
        if (from.type === 'tableau' && from.index === i) continue;
        if (state.tableau[i].length === 0) {
          return { type: 'tableau', index: i };
        }
      }
    }
  }

  return null;
}

export function isGameWon(state: GameState): boolean {
  return state.foundations.every((pile) => pile.length === 13);
}

/**
 * Returns true when all remaining cards can be sent directly to foundations
 * without any possibility of getting stuck.
 */
export function canAutoComplete(state: GameState): boolean {
  if (isGameWon(state)) return false;
  if (state.stock.length > 0) return false;
  if (state.waste.length > 1) return false;
  return state.tableau.every((col) => col.every((card) => card.faceUp));
}

/**
 * Returns the next single-card move to a foundation for Auto-Complete,
 * always preferring the lowest rank available.
 */
export function getNextAutoCompleteMove(
  state: GameState,
): { from: PileLocation; to: PileLocation } | null {
  const candidates: Array<{ card: Card; from: PileLocation; to: PileLocation }> = [];

  if (state.waste.length > 0) {
    const card = state.waste[state.waste.length - 1];
    for (let f = 0; f < 4; f++) {
      if (canMoveToFoundation(card, state.foundations[f])) {
        candidates.push({ card, from: { type: 'waste' }, to: { type: 'foundation', index: f } });
        break;
      }
    }
  }

  for (let col = 0; col < 7; col++) {
    const pile = state.tableau[col];
    if (pile.length === 0) continue;
    const card = pile[pile.length - 1];
    for (let f = 0; f < 4; f++) {
      if (canMoveToFoundation(card, state.foundations[f])) {
        candidates.push({
          card,
          from: { type: 'tableau', index: col },
          to: { type: 'foundation', index: f },
        });
        break;
      }
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.card.rank - b.card.rank);
  return { from: candidates[0].from, to: candidates[0].to };
}
