import React from 'react';
import { getCardAccessibleName, getRankLabel } from '../engine/deck';
import type { Card, CardBackThemeId } from '../engine/types';
import { getCardBackTheme } from '../themes/themes';
import { SuitIcon } from './SuitIcon';

interface CardViewProps {
  card: Card;
  fourColorDeck: boolean;
  cardBackTheme: CardBackThemeId;
  isHintSource?: boolean;
  isShaking?: boolean;
  isDragging?: boolean;
  style?: React.CSSProperties;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLDivElement>) => void;
  interactive?: boolean;
}

export function CardView({
  card,
  fourColorDeck,
  cardBackTheme,
  isHintSource = false,
  isShaking = false,
  isDragging = false,
  style,
  onPointerDown,
  onClick,
  onKeyDown,
  interactive = false,
}: CardViewProps) {
  if (!card.faceUp) {
    const back = getCardBackTheme(cardBackTheme);
    return (
      <div
        className={`playing-card playing-card--back card-back--${back.pattern}`}
        style={{
          ...style,
          ['--back-primary' as string]: back.primary,
          ['--back-accent' as string]: back.accent,
        }}
        aria-label="Face-down card"
      >
        <div className="playing-card__back-inner" />
      </div>
    );
  }

  const suitColorClass = fourColorDeck
    ? `suit--${card.suit}-4c`
    : card.suit === 'hearts' || card.suit === 'diamonds'
      ? 'suit--red'
      : 'suit--black';

  const rankLabel = getRankLabel(card.rank);
  const isTen = card.rank === 10;

  return (
    <div
      className={[
        'playing-card',
        'playing-card--face',
        suitColorClass,
        isHintSource ? 'playing-card--hint' : '',
        isShaking ? 'playing-card--shake' : '',
        isDragging ? 'playing-card--dragging' : '',
        interactive ? 'playing-card--interactive' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={getCardAccessibleName(card)}
      onPointerDown={onPointerDown}
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      <div className="playing-card__header">
        <span className={`playing-card__rank ${isTen ? 'playing-card__rank--ten' : ''}`}>
          {rankLabel}
        </span>
        <SuitIcon suit={card.suit} className="playing-card__corner-suit" />
      </div>
      <div className="playing-card__center">
        <SuitIcon suit={card.suit} className="playing-card__center-suit" />
      </div>
    </div>
  );
}
