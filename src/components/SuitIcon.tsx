import type { Suit } from '../engine/types';

interface SuitIconProps {
  suit: Suit;
  className?: string;
}

export function SuitIcon({ suit, className }: SuitIconProps) {
  switch (suit) {
    case 'hearts':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <path
            fill="currentColor"
            d="M50 90 C47 87 10 58 10 33 C10 17 22 8 34 8 C42 8 47 13 50 19 C53 13 58 8 66 8 C78 8 90 17 90 33 C90 58 53 87 50 90 Z"
          />
        </svg>
      );
    case 'diamonds':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <path fill="currentColor" d="M50 5 L88 50 L50 95 L12 50 Z" />
        </svg>
      );
    case 'spades':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <path
            fill="currentColor"
            d="M50 6 C46 12 10 42 10 62 C10 75 20 83 31 83 C39 83 45 78 48 73 C47 82 43 89 35 94 L65 94 C57 89 53 82 52 73 C55 78 61 83 69 83 C80 83 90 75 90 62 C90 42 54 12 50 6 Z"
          />
        </svg>
      );
    case 'clubs':
      return (
        <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
          <circle fill="currentColor" cx="50" cy="27" r="20" />
          <circle fill="currentColor" cx="28" cy="56" r="20" />
          <circle fill="currentColor" cx="72" cy="56" r="20" />
          <path fill="currentColor" d="M46 52 L54 52 L65 94 L35 94 Z" />
        </svg>
      );
  }
}
