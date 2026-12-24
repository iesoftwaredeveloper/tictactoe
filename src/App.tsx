import { Palette, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BoardGrid } from './components/Board';
import { BrainInspector } from './components/BrainInspector';
import { DailyChallengeCard } from './components/DailyChallengeCard';
import { GameControls } from './components/GameControls';
import { StatsAndBadges } from './components/StatsAndBadges';
import {
  BADGE_DEFINITIONS,
  createInitialStats,
  evaluateBadges,
} from './engine/badges';
import { DagBrain } from './engine/dagBrain';
import {
  getDailyChallenge,
  getTodayDateKey,
  isChallengeMatch,
} from './engine/dailyChallenge';
import {
  applyMove,
  checkWinner,
  createBlockedBoard,
  createEmptyBoard,
  getAvailableMoves,
  getTurnFromBoard,
} from './engine/gameLogic';
import { getNpcPersonality } from './engine/personalities';
import { calculateGameXp, getLevelProgress } from './engine/progression';
import type {
  BlitzSeconds,
  Board,
  DailyChallengeState,
  EveSpeed,
  GameMode,
  GridSize,
  MarkStyleId,
  NpcPersonalityId,
  Player,
  PlayerStats,
  RuleVariant,
  TerminalOutcome,
  ThemeId,
  UnlockedBadge,
} from './engine/types';
import {
  loadPersistedState,
  savePersistedState,
} from './storage/persistence';
import { soundFx } from './utils/sound';

const EVE_DELAY_MS: Record<EveSpeed, number> = {
  slow: 900,
  normal: 600,
  fast: 220,
  lightning: 110,
  light: 55,
};

export function App() {
  const brainsRef = useRef<Record<GridSize, DagBrain>>({
    3: new DagBrain(3),
    4: new DagBrain(4),
    5: new DagBrain(5),
    6: new DagBrain(6),
  });
  const [hydrated, setHydrated] = useState(false);
  const [brainVersion, setBrainVersion] = useState(0);

  const [gridSize, setGridSize] = useState<GridSize>(3);
  const [variant, setVariant] = useState<RuleVariant>('standard');
  const [blitzSeconds, setBlitzSeconds] = useState<BlitzSeconds>(0);
  const [blitzRemainingMs, setBlitzRemainingMs] = useState<number>(0);
  const [markStyle, setMarkStyle] = useState<MarkStyleId>('classic');
  const [xp, setXp] = useState<number>(0);
  const [dailyState, setDailyState] = useState<DailyChallengeState>({
    lastCompletedDate: null,
    streak: 0,
  });

  const [mode, setMode] = useState<GameMode>('pve');
  const [humanSide, setHumanSide] = useState<Player>('X');
  const [pveNpcId, setPveNpcId] = useState<NpcPersonalityId>('grandmaster');
  const [eveNpcXId, setEveNpcXId] = useState<NpcPersonalityId>('grandmaster');
  const [eveNpcOId, setEveNpcOId] = useState<NpcPersonalityId>('grandmaster');
  const [board, setBoard] = useState<Board>(() => createEmptyBoard(3));
  const [moves, setMoves] = useState<number[]>([]);
  const [focusedCell, setFocusedCell] = useState<number | null>(null);

  const activeBrain = brainsRef.current[gridSize];
  const levelProgress = useMemo(() => getLevelProgress(xp), [xp]);
  const dailyChallenge = useMemo(() => getDailyChallenge(), []);
  const dailyCompletedToday =
    dailyState.lastCompletedDate === dailyChallenge.dateKey;

  const [stats, setStats] = useState<PlayerStats>(createInitialStats);
  const [unlockedBadges, setUnlockedBadges] = useState<UnlockedBadge[]>([]);
  const [theme, setTheme] = useState<ThemeId>('dark');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toasts, setToasts] = useState<string[]>([]);

  // 2-NPC mode state (watchable pace, default 1 game, prompt to continue)
  const [eveTargetGames, setEveTargetGames] = useState(1);
  const [eveGamesCompletedInBatch, setEveGamesCompletedInBatch] = useState(0);
  const [eveRunning, setEveRunning] = useState(false);
  const [eveAwaitingContinue, setEveAwaitingContinue] = useState(false);
  const [eveSpeed, setEveSpeed] = useState<EveSpeed>('normal');

  const { winner, line: winningLine } = useMemo(
    () => checkWinner(board, gridSize, variant),
    [board, gridSize, variant],
  );
  const currentTurn = useMemo(() => getTurnFromBoard(board), [board]);

  const isHumanTurn =
    winner === null &&
    (mode === 'pvp' || (mode === 'pve' && currentTurn === humanSide));

  // Apply theme to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Load persisted state on startup
  useEffect(() => {
    let active = true;
    loadPersistedState().then((saved) => {
      if (!active) return;
      const loaded3 = saved.brains?.[3] ?? saved.brain;
      brainsRef.current = {
        3: loaded3 ? DagBrain.deserialize(loaded3, 3) : new DagBrain(3),
        4: saved.brains?.[4]
          ? DagBrain.deserialize(saved.brains[4], 4)
          : new DagBrain(4),
        5: saved.brains?.[5]
          ? DagBrain.deserialize(saved.brains[5], 5)
          : new DagBrain(5),
        6: saved.brains?.[6]
          ? DagBrain.deserialize(saved.brains[6], 6)
          : new DagBrain(6),
      };
      const savedGridSize = saved.settings?.gridSize ?? 3;
      setGridSize(savedGridSize);
      setBoard(createEmptyBoard(savedGridSize));

      const baseStats = createInitialStats();
      setStats({
        ...baseStats,
        ...(saved.stats ?? {}),
        winsByNpc: {
          ...baseStats.winsByNpc,
          ...(saved.stats?.winsByNpc ?? {}),
        },
      });
      const validBadgeIds = new Set(BADGE_DEFINITIONS.map((b) => b.id));
      const dedupedBadges: UnlockedBadge[] = [];
      const seenBadgeIds = new Set<string>();
      for (const b of saved.badges ?? []) {
        if (validBadgeIds.has(b.id) && !seenBadgeIds.has(b.id)) {
          seenBadgeIds.add(b.id);
          dedupedBadges.push(b);
        }
      }
      setUnlockedBadges(dedupedBadges);
      setTheme(saved.settings?.theme ?? 'dark');
      setSoundEnabled(saved.settings?.soundEnabled ?? true);
      setMarkStyle(saved.settings?.markStyle ?? 'classic');
      setXp(saved.xp ?? 0);
      setDailyState(
        saved.dailyChallenge ?? { lastCompletedDate: null, streak: 0 },
      );
      setBrainVersion((v) => v + 1);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist state whenever relevant data changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    void savePersistedState({
      brains: {
        3: brainsRef.current[3].serialize(),
        4: brainsRef.current[4].serialize(),
        5: brainsRef.current[5].serialize(),
        6: brainsRef.current[6].serialize(),
      },
      stats,
      badges: unlockedBadges,
      xp,
      dailyChallenge: dailyState,
      settings: { theme, soundEnabled, gridSize, markStyle },
    });
  }, [
    hydrated,
    brainVersion,
    stats,
    unlockedBadges,
    xp,
    dailyState,
    theme,
    soundEnabled,
    gridSize,
    markStyle,
  ]);

  const pushToast = useCallback((msg: string) => {
    setToasts((prev) => [...prev, msg]);
    window.setTimeout(() => {
      setToasts((prev) => prev.slice(1));
    }, 3500);
  }, []);

  const finalizeGame = useCallback(
    (finalMoves: number[], outcome: TerminalOutcome, activeMode: GameMode) => {
      const brain = brainsRef.current[gridSize];
      const preGameNpcCount = brain.totalGames;
      let isNewUniqueGame = false;
      if (variant === 'standard') {
        const res = brain.recordGame(finalMoves, outcome, activeMode);
        isNewUniqueGame = res.isNewUniqueGame;
      }
      setBrainVersion((v) => v + 1);

      if (outcome === 'draw') soundFx.draw(soundEnabled);
      else soundFx.win(soundEnabled);

      // Badges, XP, and human stats are only accumulated when a human is playing
      if (activeMode === 'eve') return;

      if (isNewUniqueGame) {
        pushToast('New Unique Game Discovered! +25 XP');
      }

      const nextStats: PlayerStats = {
        ...stats,
        totalGames: stats.totalGames + 1,
      };

      let justBeatTrainedHighNpc = false;
      let humanOutcome: 'win' | 'draw' | 'loss' =
        outcome === 'draw' ? 'draw' : 'win';

      if (activeMode === 'pve') {
        nextStats.humanVsNpcGames += 1;
        if (outcome === humanSide) {
          humanOutcome = 'win';
          nextStats.humanWins += 1;
          nextStats.currentWinStreak += 1;
          nextStats.bestWinStreak = Math.max(
            nextStats.bestWinStreak,
            nextStats.currentWinStreak,
          );
          nextStats.winsByNpc = {
            ...nextStats.winsByNpc,
            [pveNpcId]: (nextStats.winsByNpc[pveNpcId] ?? 0) + 1,
          };
          justBeatTrainedHighNpc =
            preGameNpcCount >= 25 &&
            (pveNpcId === 'master' || pveNpcId === 'grandmaster');
        } else if (outcome === 'draw') {
          humanOutcome = 'draw';
          nextStats.humanDraws += 1;
          nextStats.currentWinStreak = 0;
          if (preGameNpcCount >= 25) {
            nextStats.npcTrainedDraws += 1;
          }
        } else {
          humanOutcome = 'loss';
          nextStats.humanLosses += 1;
          nextStats.currentWinStreak = 0;
        }
      }

      setStats(nextStats);

      const completedDailyNow =
        !dailyCompletedToday &&
        isChallengeMatch(dailyChallenge, {
          mode: activeMode,
          gridSize,
          humanSide,
          npcId: pveNpcId,
          variant,
          blitzSeconds,
          humanWon: activeMode === 'pve' && outcome === humanSide,
        });

      if (completedDailyNow) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayKey = getTodayDateKey(yesterday);
        setDailyState((prev) => ({
          lastCompletedDate: dailyChallenge.dateKey,
          streak: prev.lastCompletedDate === yesterdayKey ? prev.streak + 1 : 1,
        }));
        pushToast(`Daily Challenge Complete! +${dailyChallenge.xpReward} XP`);
      }

      const earnedXp = calculateGameXp({
        mode: activeMode,
        gridSize,
        outcome: humanOutcome,
        npcId: activeMode === 'pve' ? pveNpcId : undefined,
        isNewUniqueGame,
        blitzSeconds,
        variant,
        completedDaily: completedDailyNow,
      });

      if (earnedXp > 0) {
        setXp((prevXp) => {
          const prevLv = getLevelProgress(prevXp).level;
          const nextXp = prevXp + earnedXp;
          const nextLv = getLevelProgress(nextXp).level;
          if (nextLv > prevLv) {
            pushToast(`Level Up! Reached Level ${nextLv}`);
          }
          return nextXp;
        });
      }

      const newlyUnlocked = evaluateBadges(
        nextStats,
        preGameNpcCount,
        unlockedBadges,
        justBeatTrainedHighNpc,
      );
      if (newlyUnlocked.length > 0) {
        setUnlockedBadges((prev) => {
          const seen = new Set(prev.map((b) => b.id));
          const additions = newlyUnlocked.filter((b) => !seen.has(b.id));
          return additions.length > 0 ? [...prev, ...additions] : prev;
        });
        soundFx.badge(soundEnabled);
        for (const u of newlyUnlocked) {
          const def = BADGE_DEFINITIONS.find((d) => d.id === u.id);
          if (def) pushToast(`Badge Unlocked: ${def.icon} ${def.name}`);
        }
      }
    },
    [
      blitzSeconds,
      dailyChallenge,
      dailyCompletedToday,
      gridSize,
      humanSide,
      pushToast,
      pveNpcId,
      soundEnabled,
      stats,
      unlockedBadges,
      variant,
    ],
  );

  const makeMove = useCallback(
    (cell: number) => {
      if (winner !== null) return;
      if (board[cell] !== null) return;

      const nextBoard = applyMove(board, cell, currentTurn);
      const nextMoves = [...moves, cell];
      if (currentTurn === 'X') soundFx.moveX(soundEnabled);
      else soundFx.moveO(soundEnabled);

      setBoard(nextBoard);
      setMoves(nextMoves);

      const result = checkWinner(nextBoard, gridSize, variant);
      if (result.winner !== null) {
        finalizeGame(nextMoves, result.winner, mode);
      }
    },
    [
      board,
      currentTurn,
      finalizeGame,
      gridSize,
      mode,
      moves,
      soundEnabled,
      variant,
      winner,
    ],
  );

  const startNewGame = useCallback(
    (sizeOverride?: GridSize, variantOverride?: RuleVariant) => {
      const s = sizeOverride ?? gridSize;
      const v = variantOverride ?? variant;
      setBoard(
        v === 'blocked' ? createBlockedBoard(s) : createEmptyBoard(s),
      );
      setMoves([]);
      setFocusedCell(null);
    },
    [gridSize, variant],
  );

  // Blitz shot clock during human turns
  useEffect(() => {
    if (!isHumanTurn || blitzSeconds === 0) {
      setBlitzRemainingMs(0);
      return;
    }

    const totalMs = blitzSeconds * 1000;
    const start = Date.now();
    setBlitzRemainingMs(totalMs);

    const interval = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const left = Math.max(0, totalMs - elapsed);
      setBlitzRemainingMs(left);
      if (left <= 0) {
        window.clearInterval(interval);
        const open = getAvailableMoves(board);
        if (open.length > 0) {
          const randomCell = open[Math.floor(Math.random() * open.length)];
          makeMove(randomCell);
        }
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [blitzSeconds, board, isHumanTurn, makeMove]);

  // NPC turn in Human vs NPC mode
  useEffect(() => {
    if (!hydrated || mode !== 'pve' || winner !== null) return;
    if (currentTurn === humanSide) return;

    const npc = getNpcPersonality(pveNpcId);
    const timer = window.setTimeout(() => {
      const cell = brainsRef.current[gridSize].chooseMove(board, currentTurn, {
        exploreRate: 0.08,
        skillPercent: npc.skillPercent,
        lookaheadDepth: npc.lookaheadDepth,
        variant,
      });
      if (cell >= 0) makeMove(cell);
    }, 320);

    return () => window.clearTimeout(timer);
  }, [
    board,
    currentTurn,
    gridSize,
    humanSide,
    hydrated,
    makeMove,
    mode,
    pveNpcId,
    variant,
    winner,
  ]);

  // 2-NPC watchable game loop
  useEffect(() => {
    if (!hydrated || mode !== 'eve' || !eveRunning || eveAwaitingContinue) return;

    if (winner !== null) {
      const completed = eveGamesCompletedInBatch + 1;
      const pauseTimer = window.setTimeout(() => {
        setEveGamesCompletedInBatch(completed);
        if (completed >= eveTargetGames) {
          setEveRunning(false);
          setEveAwaitingContinue(true);
        } else {
          startNewGame();
        }
      }, EVE_DELAY_MS[eveSpeed]);

      return () => window.clearTimeout(pauseTimer);
    }

    const moveTimer = window.setTimeout(() => {
      const npcId = currentTurn === 'X' ? eveNpcXId : eveNpcOId;
      const npc = getNpcPersonality(npcId);
      const cell = brainsRef.current[gridSize].chooseMove(board, currentTurn, {
        exploreRate: 0.25,
        skillPercent: npc.skillPercent,
        lookaheadDepth: npc.lookaheadDepth,
        variant,
      });
      if (cell >= 0) makeMove(cell);
    }, EVE_DELAY_MS[eveSpeed]);

    return () => window.clearTimeout(moveTimer);
  }, [
    board,
    currentTurn,
    eveAwaitingContinue,
    eveGamesCompletedInBatch,
    eveNpcOId,
    eveNpcXId,
    eveRunning,
    eveSpeed,
    eveTargetGames,
    gridSize,
    hydrated,
    makeMove,
    mode,
    soundEnabled,
    startNewGame,
    unlockedBadges,
    variant,
    winner,
  ]);

  // Global keyboard controls (Arrows/WASD + Enter/Space, 1-9, R)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        if (mode !== 'eve') startNewGame();
        return;
      }

      if (!isHumanTurn) return;

      if (e.key >= '1' && e.key <= '9') {
        const idx = parseInt(e.key, 10) - 1;
        setFocusedCell(idx);
        makeMove(idx);
        return;
      }

      const totalCells = gridSize * gridSize;
      const cur = focusedCell ?? Math.floor(totalCells / 2);
      let next: number | null = null;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        next = cur % gridSize === gridSize - 1 ? cur - (gridSize - 1) : cur + 1;
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        next = cur % gridSize === 0 ? cur + (gridSize - 1) : cur - 1;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        next = (cur + gridSize) % totalCells;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        next = (cur + totalCells - gridSize) % totalCells;
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (focusedCell !== null) makeMove(focusedCell);
        return;
      }

      if (next !== null) {
        e.preventDefault();
        setFocusedCell(next);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusedCell, gridSize, isHumanTurn, makeMove, mode, startNewGame]);

  const handleModeChange = (nextMode: GameMode) => {
    setMode(nextMode);
    setEveRunning(false);
    setEveAwaitingContinue(false);
    setEveGamesCompletedInBatch(0);
    startNewGame();
  };

  const handleGridSizeChange = (nextSize: GridSize) => {
    setGridSize(nextSize);
    setEveRunning(false);
    setEveAwaitingContinue(false);
    setEveGamesCompletedInBatch(0);
    startNewGame(nextSize);
  };

  const handleVariantChange = (nextVariant: RuleVariant) => {
    setVariant(nextVariant);
    setEveRunning(false);
    setEveAwaitingContinue(false);
    setEveGamesCompletedInBatch(0);
    startNewGame(gridSize, nextVariant);
  };

  const handleStartDailyChallenge = () => {
    setMode('pve');
    setGridSize(dailyChallenge.gridSize);
    setHumanSide(dailyChallenge.humanSide);
    setPveNpcId(dailyChallenge.npcId);
    setVariant(dailyChallenge.variant);
    setBlitzSeconds(dailyChallenge.blitzSeconds);
    setEveRunning(false);
    setEveAwaitingContinue(false);
    startNewGame(dailyChallenge.gridSize, dailyChallenge.variant);
  };

  const handleHumanSideChange = (side: Player) => {
    setHumanSide(side);
    startNewGame();
  };

  const statusText = useMemo(() => {
    if (winner === 'draw') return "It's a Draw!";
    if (winner === 'X' || winner === 'O') {
      if (mode === 'pve') {
        const npc = getNpcPersonality(pveNpcId);
        return winner === humanSide ? 'You Win!' : `${npc.name} Wins!`;
      }
      return `Player ${winner} Wins!`;
    }
    if (mode === 'eve') {
      const activeNpc = getNpcPersonality(currentTurn === 'X' ? eveNpcXId : eveNpcOId);
      return eveRunning
        ? `${activeNpc.name} as ${currentTurn} thinking...`
        : eveAwaitingContinue
          ? '2-NPC batch complete'
          : '2-NPC Mode Ready';
    }
    if (mode === 'pve') {
      const npc = getNpcPersonality(pveNpcId);
      return currentTurn === humanSide
        ? `Your Turn (${humanSide})`
        : `${npc.name} Thinking (${currentTurn})...`;
    }
    return `Player ${currentTurn}'s Turn`;
  }, [
    currentTurn,
    eveAwaitingContinue,
    eveNpcOId,
    eveNpcXId,
    eveRunning,
    humanSide,
    mode,
    pveNpcId,
    winner,
  ]);

  const cycleTheme = () => {
    setTheme((t) => (t === 'dark' ? 'light' : t === 'light' ? 'neon' : 'dark'));
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <div>
            <h1>Tic-Tac-Toe AI</h1>
            <div className="brand-sub">
              Directed Acyclic Graph (DAG) Learning Engine ({gridSize}×{gridSize}) ·{' '}
              {activeBrain.totalGames} Games Learned
            </div>
          </div>
        </div>

        <div className="header-actions">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '4px 10px',
              borderRadius: '9px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              fontSize: '0.78rem',
            }}
            title={`${levelProgress.currentLevelXp} / ${levelProgress.nextLevelXp} XP to next level`}
          >
            <strong>
              Lv.{levelProgress.level} {levelProgress.rank}
            </strong>
            <div className="xp-bar-track">
              <div
                className="xp-bar-fill"
                style={{ width: `${levelProgress.progressPercent}%` }}
              />
            </div>
            <span style={{ color: 'var(--text-muted)' }}>
              {levelProgress.totalXp} XP
            </span>
          </div>

          <button type="button" className="btn" onClick={cycleTheme}>
            <Palette size={15} /> Theme: {theme.toUpperCase()}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setSoundEnabled((s) => !s)}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            {soundEnabled ? 'Sound On' : 'Muted'}
          </button>
        </div>
      </header>

      <DailyChallengeCard
        challenge={dailyChallenge}
        completedToday={dailyCompletedToday}
        streak={dailyState.streak}
        onStartChallenge={handleStartDailyChallenge}
      />

      <main className="main-layout">
        <section className="panel" aria-label="Game Board">
          <div className="status-banner">
            <span>{statusText}</span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {blitzSeconds > 0 && isHumanTurn
                ? `${(blitzRemainingMs / 1000).toFixed(1)}s · `
                : ''}
              Moves: {moves.length}/{gridSize * gridSize}
            </span>
          </div>

          {blitzSeconds > 0 && isHumanTurn && (
            <div className="blitz-bar-track" aria-label="Blitz Timer">
              <div
                className="blitz-bar-fill"
                style={{
                  width: `${Math.min(
                    100,
                    (blitzRemainingMs / (blitzSeconds * 1000)) * 100,
                  )}%`,
                }}
              />
            </div>
          )}

          <BoardGrid
            board={board}
            gridSize={gridSize}
            markStyle={markStyle}
            winningLine={winningLine}
            focusedCell={focusedCell}
            disabled={!isHumanTurn}
            onCellClick={makeMove}
          />

          <GameControls
            mode={mode}
            gridSize={gridSize}
            variant={variant}
            blitzSeconds={blitzSeconds}
            markStyle={markStyle}
            playerLevel={levelProgress.level}
            humanSide={humanSide}
            pveNpcId={pveNpcId}
            eveNpcXId={eveNpcXId}
            eveNpcOId={eveNpcOId}
            eveTargetGames={eveTargetGames}
            eveGamesCompletedInBatch={eveGamesCompletedInBatch}
            eveRunning={eveRunning}
            eveAwaitingContinue={eveAwaitingContinue}
            eveSpeed={eveSpeed}
            onModeChange={handleModeChange}
            onGridSizeChange={handleGridSizeChange}
            onVariantChange={handleVariantChange}
            onBlitzChange={setBlitzSeconds}
            onMarkStyleChange={setMarkStyle}
            onHumanSideChange={handleHumanSideChange}
            onPveNpcChange={(id) => {
              setPveNpcId(id);
              startNewGame();
            }}
            onEveNpcXChange={setEveNpcXId}
            onEveNpcOChange={setEveNpcOId}
            onEveTargetGamesChange={setEveTargetGames}
            onEveSpeedChange={setEveSpeed}
            onEveStartOrResume={() => {
              if (winner !== null) startNewGame();
              setEveAwaitingContinue(false);
              setEveRunning(true);
            }}
            onEvePause={() => setEveRunning(false)}
            onEveContinuePromptAnswer={(shouldContinue) => {
              setEveAwaitingContinue(false);
              setEveGamesCompletedInBatch(0);
              if (shouldContinue) {
                startNewGame();
                setEveRunning(true);
              }
            }}
            onNewGame={startNewGame}
          />
        </section>

        <div className="right-column">
          <StatsAndBadges
            stats={stats}
            unlockedBadges={unlockedBadges}
            uniqueGames={Array.from(activeBrain.uniqueGames.values())}
          />

          <BrainInspector
            brain={activeBrain}
            board={board}
            brainVersion={brainVersion}
            onResetBrain={() => {
              activeBrain.reset();
              setBrainVersion((v) => v + 1);
              startNewGame();
            }}
          />
        </div>
      </main>

      {toasts.length > 0 && (
        <div className="toast-container" aria-live="polite">
          {toasts.map((msg, idx) => (
            <div key={idx} className="toast">
              {msg}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;
