import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { BottomBar } from './components/BottomBar';
import { CardView } from './components/CardView';
import { InstallBanner, IosInstallModal } from './components/InstallPrompt';
import { PlayModal, SettingsModal, ThemesModal } from './components/Modals';
import { TopBar } from './components/TopBar';
import { WinCelebration } from './components/WinCelebration';
import { useInstallPrompt } from './hooks/useInstallPrompt';
import { dealKlondike } from './engine/deck';
import { gameReducer } from './engine/gameReducer';
import { findBestHint } from './engine/hint';
import {
  canAutoComplete,
  findBestAutoMove,
  getCardsToMove,
  getNextAutoCompleteMove,
  isLegalMove,
} from './engine/rules';
import type {
  Card,
  GameState,
  GameStats,
  HintMove,
  PileLocation,
  Preferences,
} from './engine/types';
import { getRandomWinningDeal } from './engine/winningDeals';
import {
  DEFAULT_STATS,
  loadPreferences,
  loadSavedGame,
  loadStats,
  saveGame,
  savePreferences,
  saveStats,
} from './storage/persistence';
import { getFeltTheme } from './themes/themes';

interface DragState {
  from: PileLocation;
  cardIndex?: number;
  cards: Card[];
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  offsetX: number;
  offsetY: number;
  cardWidth: number;
  cardHeight: number;
  active: boolean;
  hoverTarget: PileLocation | null;
}

function createInitialGame(prefs: Preferences): GameState {
  const saved = loadSavedGame();
  if (saved && saved.status !== 'won') {
    return saved;
  }
  const deal = getRandomWinningDeal();
  return dealKlondike(deal.seed, prefs.drawMode, 'winning', deal.dealNumber);
}

function isSamePile(a: PileLocation | null | undefined, b: PileLocation | null | undefined): boolean {
  if (!a || !b || a.type !== b.type) return false;
  if ('index' in a && 'index' in b) return a.index === b.index;
  return true;
}

export default function App() {
  const [preferences, setPreferences] = useState<Preferences>(() => loadPreferences());
  const [stats, setStats] = useState<GameStats>(() => loadStats());
  const [state, dispatch] = useReducer(gameReducer, preferences, createInitialGame);

  const [activeModal, setActiveModal] = useState<'play' | 'themes' | 'settings' | 'ios-install' | null>(null);
  const install = useInstallPrompt();
  const [hint, setHint] = useState<HintMove | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [shakingCardId, setShakingCardId] = useState<string | null>(null);
  const [isAutoCompleting, setIsAutoCompleting] = useState(false);
  const [drag, setDrag] = useState<DragState | null>(null);

  const countedCurrentGameRef = useRef<boolean>(state.moves > 0);
  const countedWinRef = useRef<boolean>(state.status === 'won');
  const dropZoneRefs = useRef<Map<string, HTMLElement>>(new Map());
  const toastTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);

  const felt = useMemo(() => getFeltTheme(preferences.feltTheme), [preferences.feltTheme]);

  // Sync sound engine & persist preferences
  useEffect(() => {
    soundEngine.setEnabled(preferences.soundEnabled);
    savePreferences(preferences);
  }, [preferences]);

  // Update theme-color meta tag to match felt bar
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', felt.barBg);
  }, [felt.barBg]);

  // Persist game state
  useEffect(() => {
    saveGame(state);
  }, [state]);

  // Persist stats
  useEffect(() => {
    saveStats(stats);
  }, [stats]);

  // Count game played on first move of a hand
  useEffect(() => {
    if (state.moves > 0 && !countedCurrentGameRef.current) {
      countedCurrentGameRef.current = true;
      setStats((prev) => ({ ...prev, gamesPlayed: prev.gamesPlayed + 1 }));
    }
  }, [state.moves]);

  // Count win and play victory fanfare
  useEffect(() => {
    if (state.status === 'won' && !countedWinRef.current) {
      countedWinRef.current = true;
      setIsAutoCompleting(false);
      soundEngine.playWinFanfare();
      setStats((prev) => ({
        gamesPlayed: countedCurrentGameRef.current ? prev.gamesPlayed : prev.gamesPlayed + 1,
        gamesWon: prev.gamesWon + 1,
        bestScore: Math.max(prev.bestScore, state.score),
        bestTimeSeconds:
          prev.bestTimeSeconds === null
            ? state.elapsedSeconds
            : Math.min(prev.bestTimeSeconds, state.elapsedSeconds),
      }));
    }
  }, [state.status, state.score, state.elapsedSeconds]);

  // Game timer (pauses when modal open or tab hidden)
  useEffect(() => {
    if (state.status !== 'playing' || activeModal !== null) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        dispatch({ type: 'TICK_TIMER' });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.status, activeModal]);

  const showToast = useCallback((message: string, duration = 2600) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), duration);
  }, []);

  const clearHint = useCallback(() => {
    setHint(null);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
  }, []);

  const triggerShake = useCallback((cardId: string) => {
    setShakingCardId(cardId);
    window.setTimeout(() => {
      setShakingCardId((prev) => (prev === cardId ? null : prev));
    }, 340);
  }, []);

  // Auto-complete loop
  const autoCompleteReady = useMemo(() => canAutoComplete(state), [state]);

  useEffect(() => {
    if (!isAutoCompleting) return;
    if (state.status === 'won') {
      setIsAutoCompleting(false);
      return;
    }

    const next = getNextAutoCompleteMove(state);
    if (!next) {
      setIsAutoCompleting(false);
      return;
    }

    const timer = window.setTimeout(() => {
      const moving = getCardsToMove(state, next.from);
      if (moving && moving[0]) {
        soundEngine.playFoundation(moving[0].rank);
      }
      dispatch({ type: 'MOVE_CARDS', from: next.from, to: next.to });
    }, 105);

    return () => window.clearTimeout(timer);
  }, [isAutoCompleting, state]);

  // Actions
  const handleNewWinningDeal = useCallback(() => {
    clearHint();
    setIsAutoCompleting(false);
    countedCurrentGameRef.current = false;
    countedWinRef.current = false;
    const deal = getRandomWinningDeal(state.seed);
    soundEngine.playCardFlip();
    dispatch({
      type: 'NEW_GAME',
      seed: deal.seed,
      drawMode: preferences.drawMode,
      dealType: 'winning',
      dealNumber: deal.dealNumber,
    });
  }, [clearHint, preferences.drawMode, state.seed]);

  const handleNewRandomDeal = useCallback(() => {
    clearHint();
    setIsAutoCompleting(false);
    countedCurrentGameRef.current = false;
    countedWinRef.current = false;
    const randomSeed = Math.floor(Math.random() * 2_000_000_000) + 1;
    soundEngine.playCardFlip();
    dispatch({
      type: 'NEW_GAME',
      seed: randomSeed,
      drawMode: preferences.drawMode,
      dealType: 'random',
      dealNumber: null,
    });
  }, [clearHint, preferences.drawMode]);

  const handleReplayDeal = useCallback(() => {
    clearHint();
    setIsAutoCompleting(false);
    countedCurrentGameRef.current = false;
    countedWinRef.current = false;
    soundEngine.playCardFlip();
    dispatch({ type: 'REPLAY_GAME' });
  }, [clearHint]);

  const handleChangePreferences = useCallback((patch: Partial<Preferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      if (patch.drawMode && patch.drawMode !== prev.drawMode) {
        dispatch({ type: 'SET_DRAW_MODE', drawMode: patch.drawMode });
      }
      return next;
    });
  }, []);

  const handleStockClick = useCallback(() => {
    if (isAutoCompleting || state.status === 'won') return;
    if (state.stock.length === 0 && state.waste.length === 0) return;
    clearHint();
    soundEngine.playCardFlip();
    dispatch({ type: 'DRAW_STOCK' });
  }, [clearHint, isAutoCompleting, state.status, state.stock.length, state.waste.length]);

  const handleUndo = useCallback(() => {
    if (state.history.length === 0 || isAutoCompleting) return;
    clearHint();
    soundEngine.playUndo();
    dispatch({ type: 'UNDO' });
  }, [clearHint, isAutoCompleting, state.history.length]);

  const handleHint = useCallback(() => {
    if (isAutoCompleting || state.status === 'won') return;
    const found = findBestHint(state);
    if (!found) {
      clearHint();
      showToast('No moves available — try Undo or a New Deal');
      return;
    }
    setHint(found);
    showToast(found.description, 2800);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHint(null), 2800);
  }, [clearHint, isAutoCompleting, showToast, state]);

  const registerDropZone = useCallback((key: string, el: HTMLElement | null) => {
    if (el) {
      dropZoneRefs.current.set(key, el);
    } else {
      dropZoneRefs.current.delete(key);
    }
  }, []);

  const findBestDropTarget = useCallback(
    (dragState: DragState, clientX: number, clientY: number): PileLocation | null => {
      const dragLeft = clientX - dragState.offsetX;
      const dragTop = clientY - dragState.offsetY;
      const dragRight = dragLeft + dragState.cardWidth;
      const dragBottom = dragTop + dragState.cardHeight;
      const dragCenterX = dragLeft + dragState.cardWidth / 2;
      const dragCenterY = dragTop + dragState.cardHeight / 2;

      let bestTarget: PileLocation | null = null;
      let bestScore = -Infinity;

      dropZoneRefs.current.forEach((el, key) => {
        const [type, idxStr] = key.split('-');
        const index = Number(idxStr);
        const candidate: PileLocation =
          type === 'foundation'
            ? { type: 'foundation', index }
            : { type: 'tableau', index };

        if (!isLegalMove(state, dragState.from, candidate, dragState.cardIndex)) {
          return;
        }

        const rect = el.getBoundingClientRect();
        // Generous forgiving hit box (+14px margin, full vertical column for tableau)
        const pad = 14;
        const effectiveBottom =
          type === 'tableau' ? Math.max(rect.bottom, window.innerHeight - 80) : rect.bottom;
        const overlapX = Math.max(0, Math.min(dragRight, rect.right + pad) - Math.max(dragLeft, rect.left - pad));
        const overlapY = Math.max(0, Math.min(dragBottom, effectiveBottom + pad) - Math.max(dragTop, rect.top - pad));
        const overlapArea = overlapX * overlapY;

        if (overlapArea > 0) {
          const targetCenterX = rect.left + rect.width / 2;
          const targetCenterY = rect.top + Math.min(rect.height, dragState.cardHeight) / 2;
          const dist = Math.hypot(dragCenterX - targetCenterX, dragCenterY - targetCenterY);
          const score = overlapArea - dist * 2;
          if (score > bestScore) {
            bestScore = score;
            bestTarget = candidate;
          }
        }
      });

      return bestTarget;
    },
    [state],
  );

  const performAutoMove = useCallback(
    (from: PileLocation, cardIndex?: number, fallbackCardId?: string) => {
      if (isAutoCompleting || state.status === 'won') return;
      clearHint();
      const dest = findBestAutoMove(state, from, cardIndex);
      if (!dest) {
        if (fallbackCardId) triggerShake(fallbackCardId);
        return;
      }
      const moving = getCardsToMove(state, from, cardIndex);
      if (dest.type === 'foundation' && moving && moving[0]) {
        soundEngine.playFoundation(moving[0].rank);
      } else {
        soundEngine.playCardSlide();
      }
      dispatch({ type: 'MOVE_CARDS', from, to: dest, cardIndex });
    },
    [clearHint, isAutoCompleting, state, triggerShake],
  );

  const handleCardPointerDown = useCallback(
    (
      e: React.PointerEvent<HTMLDivElement>,
      from: PileLocation,
      cardIndex?: number,
    ) => {
      if (e.button !== 0 || isAutoCompleting || state.status === 'won') return;
      const cards = getCardsToMove(state, from, cardIndex);
      if (!cards || cards.length === 0) return;

      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.setPointerCapture(e.pointerId);

      setDrag({
        from,
        cardIndex,
        cards,
        startX: e.clientX,
        startY: e.clientY,
        currentX: e.clientX,
        currentY: e.clientY,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
        cardWidth: rect.width,
        cardHeight: rect.height,
        active: false,
        hoverTarget: null,
      });
    },
    [isAutoCompleting, state],
  );

  useEffect(() => {
    if (!drag) return;

    const handlePointerMove = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      const active = drag.active || dist >= 8;
      const hoverTarget = active ? findBestDropTarget(drag, e.clientX, e.clientY) : null;
      setDrag((prev) =>
        prev
          ? {
              ...prev,
              currentX: e.clientX,
              currentY: e.clientY,
              active,
              hoverTarget,
            }
          : null,
      );
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!drag.active) {
        // Treat as a single tap -> smart auto-move!
        performAutoMove(drag.from, drag.cardIndex, drag.cards[0]?.id);
      } else {
        const target = findBestDropTarget(drag, e.clientX, e.clientY);
        if (target) {
          clearHint();
          if (target.type === 'foundation' && drag.cards[0]) {
            soundEngine.playFoundation(drag.cards[0].rank);
          } else {
            soundEngine.playCardSlide();
          }
          dispatch({
            type: 'MOVE_CARDS',
            from: drag.from,
            to: target,
            cardIndex: drag.cardIndex,
          });
        }
      }
      setDrag(null);
    };

    const handlePointerCancel = () => {
      setDrag(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [clearHint, drag, findBestDropTarget, performAutoMove]);

  // Visible waste cards (up to 3 in Draw-3, 1 in Draw-1)
  const visibleWasteCount = state.drawMode === 3 ? Math.min(3, state.waste.length) : Math.min(1, state.waste.length);
  const visibleWasteCards = state.waste.slice(state.waste.length - visibleWasteCount);

  const isCardHiddenByDrag = (from: PileLocation, idx?: number) => {
    if (!drag || !drag.active) return false;
    if (!isSamePile(drag.from, from)) return false;
    if (from.type === 'tableau') {
      return idx !== undefined && drag.cardIndex !== undefined && idx >= drag.cardIndex;
    }
    return true;
  };

  const stockSection = (
    <div className="pile-slot">
      <button
        type="button"
        id="stock-pile"
        className={[
          'stock-btn',
          hint && hint.from.type === 'stock' ? 'pile-slot--hint' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onClick={handleStockClick}
        aria-label={
          state.stock.length > 0
            ? `Draw from stock (${state.stock.length} cards remaining)`
            : state.waste.length > 0
              ? 'Recycle waste cards back into stock'
              : 'Stock pile empty'
        }
      >
        {state.stock.length > 0 ? (
          <CardView
            card={state.stock[state.stock.length - 1]}
            fourColorDeck={preferences.fourColorDeck}
            cardBackTheme={preferences.cardBackTheme}
          />
        ) : (
          <div className="empty-slot empty-slot--stock">
            {state.waste.length > 0 ? (
              <svg viewBox="0 0 24 24" className="recycle-icon" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.75 10h-2.1A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35Z"
                />
              </svg>
            ) : (
              <span className="empty-slot__glyph" aria-hidden="true">
                ○
              </span>
            )}
          </div>
        )}
      </button>
    </div>
  );

  const wasteSection = (
    <div className={`pile-slot pile-slot--waste ${preferences.leftHanded ? 'waste--left' : 'waste--right'}`}>
      {visibleWasteCards.map((card, i) => {
        const isTop = i === visibleWasteCards.length - 1;
        const hidden = isTop && isCardHiddenByDrag({ type: 'waste' });
        const fanOffset =
          state.drawMode === 3
            ? preferences.leftHanded
              ? i * 24
              : (i - (visibleWasteCards.length - 1)) * 24
            : 0;
        const isHintSource = Boolean(isTop && hint && hint.from.type === 'waste');

        return (
          <div
            key={card.id}
            className="waste-card-wrap"
            style={{
              transform: `translateX(${fanOffset}%)`,
              zIndex: i + 1,
              visibility: hidden ? 'hidden' : 'visible',
            }}
          >
            <CardView
              card={card}
              fourColorDeck={preferences.fourColorDeck}
              cardBackTheme={preferences.cardBackTheme}
              interactive={isTop}
              isHintSource={isHintSource}
              isShaking={shakingCardId === card.id}
              onPointerDown={isTop ? (e) => handleCardPointerDown(e, { type: 'waste' }) : undefined}
              onKeyDown={
                isTop
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        performAutoMove({ type: 'waste' }, undefined, card.id);
                      }
                    }
                  : undefined
              }
            />
          </div>
        );
      })}
    </div>
  );

  const foundationSections = state.foundations.map((pile, fIndex) => {
    const loc: PileLocation = { type: 'foundation', index: fIndex };
    const isDropHighlight = Boolean(drag?.active && isSamePile(drag.hoverTarget, loc));
    const isHintTarget = Boolean(hint && isSamePile(hint.to, loc));
    const topCard = pile.length > 0 ? pile[pile.length - 1] : null;
    const prevCard = pile.length > 1 ? pile[pile.length - 2] : null;
    const hideTop = topCard ? isCardHiddenByDrag(loc) : false;

    return (
      <div
        key={`foundation-${fIndex}`}
        ref={(el) => registerDropZone(`foundation-${fIndex}`, el)}
        className={[
          'pile-slot',
          isDropHighlight ? 'pile-slot--drop-target' : '',
          isHintTarget ? 'pile-slot--hint' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-label={`Foundation pile ${fIndex + 1}`}
      >
        <div className="empty-slot empty-slot--foundation">
          <span className="empty-slot__glyph" aria-hidden="true">
            A
          </span>
        </div>
        {hideTop && prevCard && (
          <div className="foundation-card-wrap">
            <CardView
              card={prevCard}
              fourColorDeck={preferences.fourColorDeck}
              cardBackTheme={preferences.cardBackTheme}
            />
          </div>
        )}
        {topCard && !hideTop && (
          <div className="foundation-card-wrap">
            <CardView
              card={topCard}
              fourColorDeck={preferences.fourColorDeck}
              cardBackTheme={preferences.cardBackTheme}
              interactive
              isShaking={shakingCardId === topCard.id}
              onPointerDown={(e) => handleCardPointerDown(e, loc)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  performAutoMove(loc, undefined, topCard.id);
                }
              }}
            />
          </div>
        )}
      </div>
    );
  });

  return (
    <div
      className="app-shell"
      style={{
        ['--felt-center' as string]: felt.bgCenter,
        ['--felt-edge' as string]: felt.bgEdge,
        ['--bar-bg' as string]: felt.barBg,
        ['--slot-border' as string]: felt.slotBorder,
        ['--slot-fill' as string]: felt.slotFill,
      }}
    >
      <div className="playfield">
        <TopBar score={state.score} elapsedSeconds={state.elapsedSeconds} moves={state.moves} />

        <main className="board" aria-label="Senior Solitaire board">
          <div className="felt-watermark" aria-hidden="true">
            <span className="felt-watermark__suits">♠ ♥ ♦ ♣</span>
            <span className="felt-watermark__title">Senior Solitaire</span>
          </div>

          {/* Top Row: Foundations + Spacer + Waste + Stock (flipped if Left-Handed) */}
          <div className="top-row">
            {preferences.leftHanded ? (
              <>
                {stockSection}
                {wasteSection}
                <div className="pile-spacer" aria-hidden="true" />
                {foundationSections}
              </>
            ) : (
              <>
                {foundationSections}
                <div className="pile-spacer" aria-hidden="true" />
                {wasteSection}
                {stockSection}
              </>
            )}
          </div>

          {/* Tableau: 7 Columns */}
          <div className="tableau-row">
            {state.tableau.map((col, colIndex) => {
              const loc: PileLocation = { type: 'tableau', index: colIndex };
              const isDropHighlight = Boolean(drag?.active && isSamePile(drag.hoverTarget, loc));
              const isHintTarget = Boolean(hint && isSamePile(hint.to, loc));

              // Dynamic vertical spacing so tall columns always stay visible above bottom toolbar
              const faceDownCount = col.filter((c) => !c.faceUp).length;
              const faceUpCount = col.length - faceDownCount;
              const faceDownStep = col.length > 11 ? 10 : 14;
              const faceUpStep =
                faceUpCount > 9 ? 24 : faceUpCount > 6 ? 30 : 35;

              let cumulativePercent = 0;

              return (
                <div
                  key={`tableau-${colIndex}`}
                  ref={(el) => registerDropZone(`tableau-${colIndex}`, el)}
                  className={[
                    'tableau-col',
                    isDropHighlight ? 'tableau-col--drop-target' : '',
                    isHintTarget ? 'tableau-col--hint' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-label={`Tableau column ${colIndex + 1}`}
                >
                  <div className="empty-slot empty-slot--tableau" />

                  {col.map((card, cardIdx) => {
                    const topPercent = cumulativePercent;
                    cumulativePercent += card.faceUp ? faceUpStep : faceDownStep;

                    const hidden = isCardHiddenByDrag(loc, cardIdx);
                    const isHintSource = Boolean(
                      hint &&
                        hint.from.type === 'tableau' &&
                        hint.from.index === colIndex &&
                        hint.cardIndex !== undefined &&
                        cardIdx >= hint.cardIndex,
                    );

                    return (
                      <div
                        key={card.id}
                        className="tableau-card-wrap"
                        style={{
                          top: `${topPercent}%`,
                          zIndex: cardIdx + 1,
                          visibility: hidden ? 'hidden' : 'visible',
                        }}
                      >
                        <CardView
                          card={card}
                          fourColorDeck={preferences.fourColorDeck}
                          cardBackTheme={preferences.cardBackTheme}
                          interactive={card.faceUp}
                          isHintSource={isHintSource}
                          isShaking={shakingCardId === card.id}
                          onPointerDown={
                            card.faceUp ? (e) => handleCardPointerDown(e, loc, cardIdx) : undefined
                          }
                          onKeyDown={
                            card.faceUp
                              ? (e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    performAutoMove(loc, cardIdx, card.id);
                                  }
                                }
                              : undefined
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </main>

        {/* Auto-Complete Banner */}
        {autoCompleteReady && !isAutoCompleting && (
          <div className="autocomplete-wrap">
            <button
              type="button"
              id="btn-autocomplete"
              className="autocomplete-btn"
              onClick={() => setIsAutoCompleting(true)}
            >
              Auto-Complete Game
            </button>
          </div>
        )}

        {/* Install App Banner (Android native prompt or iOS Safari guide) */}
        {install.showBanner && !autoCompleteReady && !toast && state.status !== 'won' && (
          <InstallBanner
            canInstallNative={install.canInstallNative}
            onInstallClick={() => {
              if (install.canInstallNative) {
                install.promptNativeInstall();
              } else {
                setActiveModal('ios-install');
              }
            }}
            onDismiss={install.dismissBanner}
          />
        )}

        {/* Friendly Toast Banner */}
        {toast && (
          <div className="toast-banner" role="status" aria-live="polite">
            {toast}
          </div>
        )}

        <BottomBar
          canUndo={state.history.length > 0 && !isAutoCompleting}
          onOpenSettings={() => setActiveModal('settings')}
          onOpenThemes={() => setActiveModal('themes')}
          onOpenPlay={() => setActiveModal('play')}
          onHint={handleHint}
          onUndo={handleUndo}
        />
      </div>

      {/* Live Drag Overlay */}
      {drag && drag.active && (
        <div
          className="drag-layer"
          style={{
            width: `${drag.cardWidth}px`,
            height: `${drag.cardHeight}px`,
            transform: `translate3d(${drag.currentX - drag.offsetX}px, ${drag.currentY - drag.offsetY}px, 0) scale(1.04)`,
          }}
          aria-hidden="true"
        >
          {drag.cards.map((card, i) => (
            <div
              key={card.id}
              className="drag-layer__card"
              style={{
                top: `${i * 33}%`,
                zIndex: i + 1,
              }}
            >
              <CardView
                card={card}
                fourColorDeck={preferences.fourColorDeck}
                cardBackTheme={preferences.cardBackTheme}
                isDragging
              />
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      <PlayModal
        open={activeModal === 'play'}
        dealType={state.dealType}
        dealNumber={state.dealNumber}
        drawMode={preferences.drawMode}
        onClose={() => setActiveModal(null)}
        onNewWinningDeal={handleNewWinningDeal}
        onReplayDeal={handleReplayDeal}
        onNewRandomDeal={handleNewRandomDeal}
      />

      <ThemesModal
        open={activeModal === 'themes'}
        preferences={preferences}
        onClose={() => setActiveModal(null)}
        onChangePreferences={handleChangePreferences}
      />

      <SettingsModal
        open={activeModal === 'settings'}
        preferences={preferences}
        stats={stats}
        canShowInstall={!install.isStandalone && (install.canInstallNative || install.isIos)}
        onInstallClick={() => {
          if (install.canInstallNative) {
            install.promptNativeInstall();
          } else {
            setActiveModal('ios-install');
          }
        }}
        onClose={() => setActiveModal(null)}
        onChangePreferences={handleChangePreferences}
        onResetStats={() => setStats(DEFAULT_STATS)}
      />

      <IosInstallModal
        open={activeModal === 'ios-install'}
        isIosNonSafari={install.isIosNonSafari}
        onClose={() => setActiveModal(null)}
      />

      {/* Win Celebration */}
      {state.status === 'won' && (
        <WinCelebration
          score={state.score}
          moves={state.moves}
          elapsedSeconds={state.elapsedSeconds}
          fourColorDeck={preferences.fourColorDeck}
          onPlayAgain={handleNewWinningDeal}
        />
      )}
    </div>
  );
}
