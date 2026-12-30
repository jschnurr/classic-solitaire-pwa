import { useEffect, useRef } from 'react';
import { getRankLabel, getSuitSymbol, SUITS } from '../engine/deck';
import type { Rank, Suit } from '../engine/types';

interface WinCelebrationProps {
  score: number;
  moves: number;
  elapsedSeconds: number;
  fourColorDeck: boolean;
  onPlayAgain: () => void;
}

interface BouncingCard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  suit: Suit;
  rank: Rank;
}

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function WinCelebration({
  score,
  moves,
  elapsedSeconds,
  fourColorDeck,
  onPlayAgain,
}: WinCelebrationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const cardW = Math.min(72, Math.max(52, window.innerWidth * 0.14));
    const cardH = cardW * 1.4;

    // Build queue of cards (Kings down to Aces)
    const queue: Array<{ suit: Suit; rank: Rank; startCol: number }> = [];
    for (let rank = 13; rank >= 1; rank--) {
      for (let s = 0; s < 4; s++) {
        queue.push({ suit: SUITS[s], rank: rank as Rank, startCol: s });
      }
    }

    const active: BouncingCard[] = [];
    let frame = 0;

    const getSuitColor = (suit: Suit) => {
      if (fourColorDeck) {
        if (suit === 'hearts') return '#cc1414';
        if (suit === 'diamonds') return '#1558c0';
        if (suit === 'clubs') return '#127a34';
        return '#14171c';
      }
      return suit === 'hearts' || suit === 'diamonds' ? '#cc1414' : '#14171c';
    };

    const drawCard = (c: BouncingCard) => {
      ctx.save();
      ctx.fillStyle = '#fffdf8';
      ctx.strokeStyle = '#9e9585';
      ctx.lineWidth = 1.5;

      const r = 6;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, cardW, cardH, r);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = getSuitColor(c.suit);
      ctx.font = `800 ${Math.round(cardW * 0.34)}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(getRankLabel(c.rank), c.x + 5, c.y + 4);

      ctx.font = `${Math.round(cardW * 0.34)}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText(getSuitSymbol(c.suit), c.x + cardW - 5, c.y + 4);

      ctx.font = `${Math.round(cardW * 0.56)}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(getSuitSymbol(c.suit), c.x + cardW / 2, c.y + cardH * 0.62);
      ctx.restore();
    };

    const tick = () => {
      frame++;
      // Spawn a new bouncing card every 14 frames
      if (frame % 14 === 1 && queue.length > 0) {
        const next = queue.shift()!;
        const startX = Math.min(window.innerWidth - cardW - 12, 16 + next.startCol * (cardW + 8));
        const dir = Math.random() > 0.35 ? 1 : -1;
        active.push({
          x: startX,
          y: 68,
          vx: dir * (2.6 + Math.random() * 3.8),
          vy: -(2 + Math.random() * 4.5),
          suit: next.suit,
          rank: next.rank,
        });
      }

      const w = window.innerWidth;
      const h = window.innerHeight;

      for (let i = active.length - 1; i >= 0; i--) {
        const c = active[i];
        c.vy += 0.42;
        c.x += c.vx;
        c.y += c.vy;

        if (c.y + cardH > h) {
          c.y = h - cardH;
          c.vy = -Math.abs(c.vy) * 0.78;
        }

        drawCard(c);

        if (c.x < -cardW * 2 || c.x > w + cardW * 2) {
          active.splice(i, 1);
        }
      }

      if (queue.length > 0 || active.length > 0) {
        animId = requestAnimationFrame(tick);
      }
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [fourColorDeck]);

  return (
    <div className="win-overlay" role="dialog" aria-labelledby="win-title">
      <canvas ref={canvasRef} className="win-canvas" aria-hidden="true" />
      <div className="win-card">
        <div className="win-card__trophy" aria-hidden="true">
          🏆
        </div>
        <h1 id="win-title" className="win-card__title">
          You Won!
        </h1>
        <div className="win-card__stats">
          <div className="win-stat">
            <span className="win-stat__label">Score</span>
            <strong className="win-stat__value">{score}</strong>
          </div>
          <div className="win-stat">
            <span className="win-stat__label">Time</span>
            <strong className="win-stat__value">{formatTime(elapsedSeconds)}</strong>
          </div>
          <div className="win-stat">
            <span className="win-stat__label">Moves</span>
            <strong className="win-stat__value">{moves}</strong>
          </div>
        </div>
        <button type="button" className="btn-primary btn-primary--large" onClick={onPlayAgain}>
          Play New Winning Deal
        </button>
      </div>
    </div>
  );
}
