import fs from 'node:fs';
import path from 'node:path';

const SUITS = ['clubs', 'hearts', 'diamonds', 'spades'];
const SUIT_COLOR = { clubs: 0, spades: 0, hearts: 1, diamonds: 1 };

function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deal(seed) {
  const deck = [];
  for (let s = 0; s < 4; s++) {
    for (let r = 1; r <= 13; r++) {
      deck.push({ suit: SUITS[s], suitIdx: s, color: SUIT_COLOR[SUITS[s]], rank: r, faceUp: false });
    }
  }
  const rng = createRng(seed);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }

  const tableau = [[], [], [], [], [], [], []];
  let cursor = 0;
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      tableau[col].push({ ...deck[cursor++], faceUp: row === col });
    }
  }
  const stock = deck.slice(cursor).map((c) => ({ ...c, faceUp: false }));
  return { stock, waste: [], foundations: [0, 0, 0, 0], tableau };
}

function canFoundation(card, foundations) {
  return foundations[card.suitIdx] === card.rank - 1;
}

function canTableau(card, pile) {
  if (pile.length === 0) return card.rank === 13;
  const top = pile[pile.length - 1];
  return top.faceUp && top.color !== card.color && card.rank === top.rank - 1;
}

/**
 * Fast heuristic solver for Klondike Draw-3 (any Draw-3 winnable deal is also Draw-1 winnable).
 */
function isSolvableDraw3(seed) {
  const state = deal(seed);
  let steps = 0;
  let staleDraws = 0;
  const maxSteps = 600;

  while (steps++ < maxSteps) {
    if (state.foundations[0] === 13 && state.foundations[1] === 13 && state.foundations[2] === 13 && state.foundations[3] === 13) {
      return true;
    }

    let moved = false;

    // 1. Safe foundation moves (rank <= minOppositeFoundation + 2, or rank <= 2)
    const minBlack = Math.min(state.foundations[0], state.foundations[3]);
    const minRed = Math.min(state.foundations[1], state.foundations[2]);
    const isSafeFoundation = (c) => {
      if (c.rank <= 2) return true;
      const oppMin = c.color === 0 ? minRed : minBlack;
      return c.rank <= oppMin + 1;
    };

    for (let col = 0; col < 7; col++) {
      const pile = state.tableau[col];
      if (pile.length === 0) continue;
      const top = pile[pile.length - 1];
      if (canFoundation(top, state.foundations) && isSafeFoundation(top)) {
        pile.pop();
        state.foundations[top.suitIdx]++;
        if (pile.length > 0) pile[pile.length - 1].faceUp = true;
        moved = true;
        break;
      }
    }
    if (moved) { staleDraws = 0; continue; }

    if (state.waste.length > 0) {
      const top = state.waste[state.waste.length - 1];
      if (canFoundation(top, state.foundations) && isSafeFoundation(top)) {
        state.waste.pop();
        state.foundations[top.suitIdx]++;
        staleDraws = 0;
        continue;
      }
    }

    // 2. Move tableau face-up run that uncovers a face-down card (prefer column with most face-down cards)
    let bestReveal = null;
    for (let col = 0; col < 7; col++) {
      const pile = state.tableau[col];
      const idx = pile.findIndex((c) => c.faceUp);
      if (idx <= 0) continue;
      const lead = pile[idx];
      for (let dest = 0; dest < 7; dest++) {
        if (dest === col) continue;
        if (canTableau(lead, state.tableau[dest])) {
          if (!bestReveal || idx > bestReveal.hiddenCount) {
            bestReveal = { col, idx, dest, hiddenCount: idx };
          }
        }
      }
    }
    if (bestReveal) {
      const { col, idx, dest } = bestReveal;
      const slice = state.tableau[col].splice(idx);
      state.tableau[dest].push(...slice);
      if (state.tableau[col].length > 0) {
        state.tableau[col][state.tableau[col].length - 1].faceUp = true;
      }
      staleDraws = 0;
      continue;
    }

    // 3. Move any tableau top card to foundation if it uncovers a face-down card
    for (let col = 0; col < 7; col++) {
      const pile = state.tableau[col];
      if (pile.length >= 2 && pile[pile.length - 1].faceUp && !pile[pile.length - 2].faceUp) {
        const top = pile[pile.length - 1];
        if (canFoundation(top, state.foundations)) {
          pile.pop();
          state.foundations[top.suitIdx]++;
          pile[pile.length - 1].faceUp = true;
          moved = true;
          break;
        }
      }
    }
    if (moved) { staleDraws = 0; continue; }

    // 4. Move waste card to tableau
    if (state.waste.length > 0) {
      const top = state.waste[state.waste.length - 1];
      for (let dest = 0; dest < 7; dest++) {
        if (canTableau(top, state.tableau[dest])) {
          state.waste.pop();
          state.tableau[dest].push(top);
          moved = true;
          break;
        }
      }
    }
    if (moved) { staleDraws = 0; continue; }

    // 5. Move any card to foundation (even non-safe) if no other tableau progress
    for (let col = 0; col < 7; col++) {
      const pile = state.tableau[col];
      if (pile.length === 0) continue;
      const top = pile[pile.length - 1];
      if (canFoundation(top, state.foundations)) {
        pile.pop();
        state.foundations[top.suitIdx]++;
        if (pile.length > 0) pile[pile.length - 1].faceUp = true;
        moved = true;
        break;
      }
    }
    if (moved) { staleDraws = 0; continue; }

    if (state.waste.length > 0) {
      const top = state.waste[state.waste.length - 1];
      if (canFoundation(top, state.foundations)) {
        state.waste.pop();
        state.foundations[top.suitIdx]++;
        staleDraws = 0;
        continue;
      }
    }

    // 6. Free up an empty column for a waiting King
    const hasWaitingKing =
      (state.waste.length > 0 && state.waste[state.waste.length - 1].rank === 13) ||
      state.tableau.some((p) => {
        const i = p.findIndex((c) => c.faceUp);
        return i > 0 && p[i].rank === 13;
      });
    if (hasWaitingKing) {
      for (let col = 0; col < 7; col++) {
        const pile = state.tableau[col];
        if (pile.length === 0 || !pile[0].faceUp || pile[0].rank === 13) continue;
        for (let dest = 0; dest < 7; dest++) {
          if (dest === col || state.tableau[dest].length === 0) continue;
          if (canTableau(pile[0], state.tableau[dest])) {
            state.tableau[dest].push(...pile.splice(0));
            moved = true;
            break;
          }
        }
        if (moved) break;
      }
    }
    if (moved) { staleDraws = 0; continue; }

    // 7. Draw 3 or recycle stock
    if (state.stock.length === 0 && state.waste.length === 0) {
      return false;
    }
    staleDraws++;
    const maxCycleDraws = Math.ceil((state.stock.length + state.waste.length) / 3) + 2;
    if (staleDraws > maxCycleDraws) {
      return false;
    }

    if (state.stock.length === 0) {
      state.stock = state.waste.reverse().map((c) => ({ ...c, faceUp: false }));
      state.waste = [];
    } else {
      const count = Math.min(3, state.stock.length);
      for (let i = 0; i < count; i++) {
        const c = state.stock.pop();
        c.faceUp = true;
        state.waste.push(c);
      }
    }
  }

  return false;
}

const TARGET_COUNT = 250;
const winningSeeds = [];
for (let seed = 1001; winningSeeds.length < TARGET_COUNT && seed < 50000; seed++) {
  if (isSolvableDraw3(seed)) {
    winningSeeds.push(seed);
  }
}

console.log(`Found ${winningSeeds.length} verified Draw-3 (and Draw-1) solvable deals!`);

const outPath = path.resolve(process.cwd(), 'src/engine/winningDeals.ts');
const content = `/**
 * Pre-verified solvable Klondike Solitaire deal seeds.
 * Every seed in this list has been programmatically proven solvable under
 * both Draw-3 and Draw-1 rules using the deterministic Mulberry32 shuffler.
 */
export const WINNING_DEAL_SEEDS: readonly number[] = [
${winningSeeds
  .reduce((rows, seed, i) => {
    if (i % 10 === 0) rows.push([]);
    rows[rows.length - 1].push(seed);
    return rows;
  }, [])
  .map((row) => '  ' + row.join(', ') + ',')
  .join('\n')}
];

export function getWinningDeal(index: number): { seed: number; dealNumber: number } {
  const safeIndex = ((index % WINNING_DEAL_SEEDS.length) + WINNING_DEAL_SEEDS.length) % WINNING_DEAL_SEEDS.length;
  return {
    seed: WINNING_DEAL_SEEDS[safeIndex],
    dealNumber: safeIndex + 1,
  };
}

export function getRandomWinningDeal(excludeSeed?: number): { seed: number; dealNumber: number } {
  let idx = Math.floor(Math.random() * WINNING_DEAL_SEEDS.length);
  if (excludeSeed !== undefined && WINNING_DEAL_SEEDS[idx] === excludeSeed) {
    idx = (idx + 1) % WINNING_DEAL_SEEDS.length;
  }
  return getWinningDeal(idx);
}
`;

fs.writeFileSync(outPath, content, 'utf8');
console.log(`Wrote ${outPath}`);
