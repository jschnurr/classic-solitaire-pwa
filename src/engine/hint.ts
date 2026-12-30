import { getCardAccessibleName } from './deck';
import { canMoveToFoundation, canMoveToTableau } from './rules';
import type { GameState, HintMove } from './types';

/**
 * Finds the most productive legal move for the user, avoiding loops and
 * pointless partial-run splits.
 */
export function findBestHint(state: GameState): HintMove | null {
  // Priority 1: Move Ace or 2 to foundation immediately
  for (let col = 0; col < 7; col++) {
    const pile = state.tableau[col];
    if (pile.length === 0) continue;
    const top = pile[pile.length - 1];
    if (top.rank <= 2) {
      for (let f = 0; f < 4; f++) {
        if (canMoveToFoundation(top, state.foundations[f])) {
          return {
            from: { type: 'tableau', index: col },
            cardIndex: pile.length - 1,
            to: { type: 'foundation', index: f },
            description: `Move ${getCardAccessibleName(top)} to Foundation`,
          };
        }
      }
    }
  }

  if (state.waste.length > 0) {
    const top = state.waste[state.waste.length - 1];
    if (top.rank <= 2) {
      for (let f = 0; f < 4; f++) {
        if (canMoveToFoundation(top, state.foundations[f])) {
          return {
            from: { type: 'waste' },
            to: { type: 'foundation', index: f },
            description: `Move ${getCardAccessibleName(top)} to Foundation`,
          };
        }
      }
    }
  }

  // Priority 2: Move a tableau stack that exposes a face-down card (or frees an empty column usefully)
  for (let col = 0; col < 7; col++) {
    const pile = state.tableau[col];
    const firstFaceUpIdx = pile.findIndex((c) => c.faceUp);
    if (firstFaceUpIdx === -1) continue;

    const exposesFaceDown = firstFaceUpIdx > 0;
    const leadCard = pile[firstFaceUpIdx];

    // Check moving top card to foundation if it's the only face-up card and exposes a face-down card
    if (exposesFaceDown && firstFaceUpIdx === pile.length - 1) {
      for (let f = 0; f < 4; f++) {
        if (canMoveToFoundation(leadCard, state.foundations[f])) {
          return {
            from: { type: 'tableau', index: col },
            cardIndex: firstFaceUpIdx,
            to: { type: 'foundation', index: f },
            description: `Move ${getCardAccessibleName(leadCard)} to Foundation`,
          };
        }
      }
    }

    if (exposesFaceDown) {
      for (let dest = 0; dest < 7; dest++) {
        if (dest === col) continue;
        if (canMoveToTableau(leadCard, state.tableau[dest])) {
          return {
            from: { type: 'tableau', index: col },
            cardIndex: firstFaceUpIdx,
            to: { type: 'tableau', index: dest },
            description: `Move ${getCardAccessibleName(leadCard)} to Column ${dest + 1}`,
          };
        }
      }
    }
  }

  // Priority 3: Any card to foundation (tableau or waste)
  for (let col = 0; col < 7; col++) {
    const pile = state.tableau[col];
    if (pile.length === 0) continue;
    const top = pile[pile.length - 1];
    for (let f = 0; f < 4; f++) {
      if (canMoveToFoundation(top, state.foundations[f])) {
        return {
          from: { type: 'tableau', index: col },
          cardIndex: pile.length - 1,
          to: { type: 'foundation', index: f },
          description: `Move ${getCardAccessibleName(top)} to Foundation`,
        };
      }
    }
  }

  if (state.waste.length > 0) {
    const top = state.waste[state.waste.length - 1];
    for (let f = 0; f < 4; f++) {
      if (canMoveToFoundation(top, state.foundations[f])) {
        return {
          from: { type: 'waste' },
          to: { type: 'foundation', index: f },
          description: `Move ${getCardAccessibleName(top)} to Foundation`,
        };
      }
    }
  }

  // Priority 4: Waste to tableau
  if (state.waste.length > 0) {
    const top = state.waste[state.waste.length - 1];
    for (let dest = 0; dest < 7; dest++) {
      if (canMoveToTableau(top, state.tableau[dest])) {
        return {
          from: { type: 'waste' },
          to: { type: 'tableau', index: dest },
          description: `Move ${getCardAccessibleName(top)} to Column ${dest + 1}`,
        };
      }
    }
  }

  // Priority 5: Combine full face-up run onto another non-empty column if it clears a column for a waiting King
  const hasWaitingKing =
    (state.waste.length > 0 && state.waste[state.waste.length - 1].rank === 13) ||
    state.tableau.some((p) => {
      const idx = p.findIndex((c) => c.faceUp);
      return idx > 0 && p[idx].rank === 13;
    });

  if (hasWaitingKing) {
    for (let col = 0; col < 7; col++) {
      const pile = state.tableau[col];
      if (pile.length === 0 || !pile[0].faceUp) continue;
      const leadCard = pile[0];
      if (leadCard.rank === 13) continue; // Moving a base King to empty column is pointless
      for (let dest = 0; dest < 7; dest++) {
        if (dest === col || state.tableau[dest].length === 0) continue;
        if (canMoveToTableau(leadCard, state.tableau[dest])) {
          return {
            from: { type: 'tableau', index: col },
            cardIndex: 0,
            to: { type: 'tableau', index: dest },
            description: `Move ${getCardAccessibleName(leadCard)} to Column ${dest + 1}`,
          };
        }
      }
    }
  }

  // Priority 6: Draw or recycle stock
  if (state.stock.length > 0) {
    return {
      from: { type: 'stock' },
      to: { type: 'waste' },
      description: 'Draw from Stock pile',
    };
  }

  if (state.waste.length > 0) {
    return {
      from: { type: 'stock' },
      to: { type: 'stock' },
      description: 'Reset Stock pile',
    };
  }

  return null;
}
