import type { DrawMode, PileLocation } from './types';

export function calculateMoveScoreDelta(
  from: PileLocation,
  to: PileLocation,
  revealedTableauCard: boolean,
): number {
  let delta = 0;

  if (to.type === 'foundation' && from.type !== 'foundation') {
    delta += 10;
  } else if (from.type === 'waste' && to.type === 'tableau') {
    delta += 5;
  } else if (from.type === 'foundation' && to.type === 'tableau') {
    delta -= 15;
  }

  if (revealedTableauCard) {
    delta += 5;
  }

  return delta;
}

export function calculateRecycleScoreDelta(drawMode: DrawMode, newRecycleCount: number): number {
  if (drawMode === 1) {
    return newRecycleCount >= 1 ? -100 : 0;
  }
  // Draw-3: free for first 3 recycles, -20 thereafter
  return newRecycleCount > 3 ? -20 : 0;
}

export function applyScoreDelta(currentScore: number, delta: number): number {
  return Math.max(0, currentScore + delta);
}
