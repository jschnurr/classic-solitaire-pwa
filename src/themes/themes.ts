import type { CardBackThemeId, FeltThemeId } from '../engine/types';

export interface FeltTheme {
  id: FeltThemeId;
  name: string;
  bgCenter: string;
  bgEdge: string;
  barBg: string;
  slotBorder: string;
  slotFill: string;
  swatch: string;
}

export interface CardBackTheme {
  id: CardBackThemeId;
  name: string;
  primary: string;
  accent: string;
  pattern: 'plaid' | 'lattice' | 'pine' | 'gold' | 'minimal';
}

export const FELT_THEMES: readonly FeltTheme[] = [
  {
    id: 'classic-green',
    name: 'Classic Green',
    bgCenter: '#2f963d',
    bgEdge: '#1a6b28',
    barBg: '#123e1a',
    slotBorder: 'rgba(255, 255, 255, 0.42)',
    slotFill: 'rgba(0, 0, 0, 0.14)',
    swatch: '#2a8a38',
  },
  {
    id: 'deep-forest',
    name: 'Deep Forest',
    bgCenter: '#1f6448',
    bgEdge: '#103c2a',
    barBg: '#0b291d',
    slotBorder: 'rgba(255, 255, 255, 0.36)',
    slotFill: 'rgba(0, 0, 0, 0.18)',
    swatch: '#1c5a40',
  },
  {
    id: 'navy-blue',
    name: 'Classic Navy',
    bgCenter: '#234c7d',
    bgEdge: '#132d4f',
    barBg: '#0c1f38',
    slotBorder: 'rgba(255, 255, 255, 0.38)',
    slotFill: 'rgba(0, 0, 0, 0.18)',
    swatch: '#1e426e',
  },
  {
    id: 'burgundy',
    name: 'Royal Burgundy',
    bgCenter: '#7d2436',
    bgEdge: '#4d121f',
    barBg: '#360b14',
    slotBorder: 'rgba(255, 255, 255, 0.36)',
    slotFill: 'rgba(0, 0, 0, 0.18)',
    swatch: '#6e1e2e',
  },
  {
    id: 'warm-slate',
    name: 'Warm Slate',
    bgCenter: '#3e4c59',
    bgEdge: '#242f38',
    barBg: '#182027',
    slotBorder: 'rgba(255, 255, 255, 0.38)',
    slotFill: 'rgba(0, 0, 0, 0.2)',
    swatch: '#36434f',
  },
];

export const CARD_BACK_THEMES: readonly CardBackTheme[] = [
  {
    id: 'blue-plaid',
    name: 'Classic Blue',
    primary: '#1d4f91',
    accent: '#90bcf5',
    pattern: 'plaid',
  },
  {
    id: 'crimson-lattice',
    name: 'Crimson',
    primary: '#9c1c28',
    accent: '#f5b8bd',
    pattern: 'lattice',
  },
  {
    id: 'forest-pine',
    name: 'Forest Pine',
    primary: '#1d5e3a',
    accent: '#9be0b9',
    pattern: 'pine',
  },
  {
    id: 'royal-gold',
    name: 'Royal Gold',
    primary: '#7c5617',
    accent: '#f5d98e',
    pattern: 'gold',
  },
  {
    id: 'minimal-navy',
    name: 'Simple Navy',
    primary: '#1c2b45',
    accent: '#b4c6e0',
    pattern: 'minimal',
  },
];

export function getFeltTheme(id: FeltThemeId): FeltTheme {
  return FELT_THEMES.find((t) => t.id === id) ?? FELT_THEMES[0];
}

export function getCardBackTheme(id: CardBackThemeId): CardBackTheme {
  return CARD_BACK_THEMES.find((t) => t.id === id) ?? CARD_BACK_THEMES[0];
}
