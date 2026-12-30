# Classic Solitaire PWA

An ad-free, senior-friendly Classic Klondike Solitaire Progressive Web App designed for effortless readability, calm aesthetics, and 100% offline play.

## Features

- **Classic Klondike Solitaire**: 7-column tableau, 4 foundations, stock/waste, and Standard scoring.
- **Senior-Friendly Jumbo Cards**: Large high-contrast ranks and custom crisp SVG suit pips that stay easy to read even when stacked.
- **Winning Deals (Default) + Random Deals**: Includes 250 programmatically solver-verified winnable deals that work 100% offline with instant load, plus classic random shuffles and Replay Current Deal.
- **Forgiving Controls**: Single-tap smart auto-move, smooth drag-and-drop with generous hit targets, unlimited Undo, smart Hints, and one-tap Auto-Complete.
- **Comfort & Customization**:
  - Draw 1 (default) or Draw 3
  - 4-Color Deck option (Black Spades, Red Hearts, Blue Diamonds, Green Clubs)
  - Left-Handed Layout toggle
  - 5 calm felt themes & 5 classic card backs
  - Gentle synthesized Web Audio card sounds (offline, toggleable)
  - Classic cascading bouncing-card win celebration
  - Auto-saves progress and simple statistics locally in `localStorage`

## Installing on a Phone

1. Open the live GitHub Pages URL in Safari (iOS) or Chrome (Android).
2. **iOS Safari**: Tap the **Share** button → **Add to Home Screen**.
3. **Android Chrome**: Tap the menu (`⋮`) → **Install app** (or **Add to Home screen**).

## Local Development

```bash
npm install
npm run dev
npm run build
npx vitest run
```
