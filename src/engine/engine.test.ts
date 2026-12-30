import { describe, expect, it } from 'vitest';
import { createDeck, dealKlondike, shuffleDeck } from './deck';
import { gameReducer } from './gameReducer';
import { findBestHint } from './hint';
import {
  canAutoComplete,
  canMoveToFoundation,
  canMoveToTableau,
  findBestAutoMove,
  getNextAutoCompleteMove,
  isGameWon,
  isValidTableauRun,
} from './rules';
import type { Card, GameState } from './types';
import { WINNING_DEAL_SEEDS } from './winningDeals';

function makeCard(suit: Card['suit'], rank: Card['rank'], faceUp = true): Card {
  return { id: `${suit}-${rank}`, suit, rank, faceUp };
}

describe('Klondike Deck & Deal', () => {
  it('creates a 52-card unique deck', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(52);
    const ids = new Set(deck.map((c) => c.id));
    expect(ids.size).toBe(52);
  });

  it('produces identical shuffles for the same seed', () => {
    const a = shuffleDeck(12345).map((c) => c.id);
    const b = shuffleDeck(12345).map((c) => c.id);
    expect(a).toEqual(b);
  });

  it('deals 28 tableau cards (1..7) and 24 stock cards', () => {
    const state = dealKlondike(1001, 1, 'winning', 1);
    expect(state.stock).toHaveLength(24);
    expect(state.waste).toHaveLength(0);
    expect(state.foundations.every((f) => f.length === 0)).toBe(true);
    state.tableau.forEach((col, i) => {
      expect(col).toHaveLength(i + 1);
      expect(col[col.length - 1].faceUp).toBe(true);
      for (let j = 0; j < col.length - 1; j++) {
        expect(col[j].faceUp).toBe(false);
      }
    });
  });

  it('bundles at least 200 verified winning deal seeds', () => {
    expect(WINNING_DEAL_SEEDS.length).toBeGreaterThanOrEqual(200);
  });
});

describe('Klondike Rules', () => {
  it('validates foundation stacking (Ace up by suit)', () => {
    expect(canMoveToFoundation(makeCard('hearts', 1), [])).toBe(true);
    expect(canMoveToFoundation(makeCard('hearts', 2), [])).toBe(false);
    expect(canMoveToFoundation(makeCard('hearts', 2), [makeCard('hearts', 1)])).toBe(true);
    expect(canMoveToFoundation(makeCard('diamonds', 2), [makeCard('hearts', 1)])).toBe(false);
  });

  it('validates tableau stacking (King on empty, alternating colors descending)', () => {
    expect(canMoveToTableau(makeCard('spades', 13), [])).toBe(true);
    expect(canMoveToTableau(makeCard('spades', 12), [])).toBe(false);
    expect(canMoveToTableau(makeCard('hearts', 12), [makeCard('spades', 13)])).toBe(true);
    expect(canMoveToTableau(makeCard('clubs', 12), [makeCard('spades', 13)])).toBe(false);
  });

  it('validates multi-card tableau runs', () => {
    expect(
      isValidTableauRun([makeCard('spades', 13), makeCard('hearts', 12), makeCard('clubs', 11)]),
    ).toBe(true);
    expect(
      isValidTableauRun([makeCard('spades', 13), makeCard('clubs', 12)]),
    ).toBe(false);
  });
});

describe('Game Reducer, Scoring, Undo & Auto-Complete', () => {
  it('draws 1 or 3 cards from stock and recycles waste in original order', () => {
    let state = dealKlondike(2025, 3, 'random', null);
    const topThreeIds = state.stock.slice(-3).reverse().map((c) => c.id);

    state = gameReducer(state, { type: 'DRAW_STOCK' });
    expect(state.stock).toHaveLength(21);
    expect(state.waste).toHaveLength(3);
    expect(state.waste.map((c) => c.id)).toEqual(topThreeIds);
    expect(state.moves).toBe(1);
    expect(state.status).toBe('playing');

    // Undo restores exact previous state
    state = gameReducer(state, { type: 'UNDO' });
    expect(state.stock).toHaveLength(24);
    expect(state.waste).toHaveLength(0);
    expect(state.moves).toBe(0);
    expect(state.status).toBe('idle');
  });

  it('supports smart auto-move, scoring, and auto-complete to win', () => {
    // Construct a near-won board with 4 Aces..Queens on foundations and 4 Kings on tableau
    const makeSuitUpTo = (suit: Card['suit'], maxRank: number): Card[] =>
      Array.from({ length: maxRank }, (_, i) => makeCard(suit, (i + 1) as Card['rank'], true));

    let state: GameState = {
      seed: 1,
      dealType: 'winning',
      dealNumber: 1,
      drawMode: 1,
      stock: [],
      waste: [],
      foundations: [
        makeSuitUpTo('clubs', 12),
        makeSuitUpTo('hearts', 12),
        makeSuitUpTo('diamonds', 12),
        makeSuitUpTo('spades', 12),
      ],
      tableau: [
        [makeCard('clubs', 13)],
        [makeCard('hearts', 13)],
        [makeCard('diamonds', 13)],
        [makeCard('spades', 13)],
        [],
        [],
        [],
      ],
      score: 100,
      moves: 50,
      recycleCount: 0,
      elapsedSeconds: 120,
      status: 'playing',
      history: [],
    };

    expect(canAutoComplete(state)).toBe(true);

    // Hint should suggest moving one of the Kings to foundation
    const hint = findBestHint(state);
    expect(hint).not.toBeNull();
    expect(hint?.to.type).toBe('foundation');

    // Auto-complete all 4 Kings
    for (let i = 0; i < 4; i++) {
      const next = getNextAutoCompleteMove(state);
      expect(next).not.toBeNull();
      state = gameReducer(state, { type: 'MOVE_CARDS', from: next!.from, to: next!.to });
    }

    expect(isGameWon(state)).toBe(true);
    expect(state.status).toBe('won');
    expect(state.score).toBe(140); // +10 per King to foundation
  });

  it('auto-move prefers foundation for single top card', () => {
    const state: GameState = {
      ...dealKlondike(1001, 1, 'winning', 1),
      stock: [],
      waste: [makeCard('hearts', 1)],
      foundations: [[], [], [], []],
      tableau: [[], [], [], [], [], [], []],
    };

    const dest = findBestAutoMove(state, { type: 'waste' });
    expect(dest).toEqual({ type: 'foundation', index: 0 });
  });
});
