# Tic-Tac-Toe AI — DAG Learning & Game Theory Lab

A cross-platform **Tic-Tac-Toe** game and interactive AI laboratory built with **React, TypeScript, Vite, Electron, and Capacitor** (targeting **Windows, macOS, Android, and iOS** from a single codebase).

Starting from **zero learned games**, the NPC builds a **Directed Acyclic Graph (DAG)** of board states and unique move sequences over time, using reinforcement-learning backpropagation and forward lookahead to improve with every match—and saving its learned brain locally between sessions.

---

## Features

- **3 Game Modes**:
  - **2 Humans** (local pass-and-play)
  - **Human vs NPC** (play as **X** or **O**)
  - **2 NPCs** (watch two AIs play and learn at *Slow*, *Normal*, *Fast*, *Lightning*, or *Speed of Light* pace, with configurable batch counts and a continue/stop prompt)
- **5 NPC Personalities**: *Rookie*, *Apprentice*, *Tactician*, *Master*, and *Grandmaster*—spanning 0-move impulse play up to full-game forward vision.
- **Configurable Grid Sizes**: **3×3**, **4×4**, **5×5**, and **6×6** ($N$ in a row), each with its own persisted DAG brain.
- **Rule Variants**: **Standard**, **Misère** (completing $N$ in a row loses), and **Blocked** (impassable starting squares).
- **NPC Brain Inspector**: Live DAG state/edge counts, SVG learning curve chart, and per-square Q-value & W/D/L evaluations for the current board.
- **Gamification & Player Experience**: XP, Levels & Mastery Ranks, 14 human-earned Badges, Daily Challenges with streaks, Unique-Game Discovery bonuses, Timed Blitz shot clock (`Off` / `5s` / `10s`), unlockable mark cosmetics, Light/Dark/Neon themes, Web Audio sound effects, and move-by-move Game Replay.
- **Full Input Support**: Mouse click, touch tap, and keyboard navigation (`Arrow` keys / `WASD` + `Enter`/`Space`, `1`–`9` direct square keys, `R` for New Game).

---

## Computer Science & Game Theory Lessons

Watching two AI agents play Tic-Tac-Toe serves as a miniature laboratory for computer science, game theory, and strategic thinking. Because the 3×3 board is small enough to visualize completely, you can observe complex algorithms in action without getting lost in overwhelming data.

Each core lesson has a detailed guide and hands-on lab plan in [`docs/`](docs/):

1. **[Look-Ahead and Tree Search (Minimax)](docs/01-look-ahead-and-tree-search.md)** — How look-ahead depth changes behavior from basic blocks to setting up forks, and how backward induction traces terminal outcomes back to the current board.
2. **[Game Theory and Nash Equilibrium](docs/02-game-theory-and-nash-equilibrium.md)** — Why two optimal bots repeatedly draw (Nash Equilibrium) and how going first grants tempo and initiative.
3. **[The Exploration vs. Exploitation Trade-Off](docs/03-exploration-vs-exploitation.md)** — Balancing safe known draws (exploitation) against testing unseen moves (exploration) to avoid getting trapped in local optima.
4. **[Symmetry Reduction and State Compression](docs/04-symmetry-reduction-and-state-compression.md)** — Using rotations and reflections ($D_4$ dihedral symmetry) to shrink the state space by ~8× and teach structural abstraction.
5. **[Heuristics vs. Brute Force](docs/05-heuristics-vs-brute-force.md)** — Why 3×3 allows full-tree search while 4×4–6×6 grids require positional heuristics and search budgets.

---

## Getting Started

```bash
npm install
npm run dev
```

### Run Tests & Build

```bash
npm run typecheck
npm test
npm run build
```

### Desktop & Mobile Packaging

- **Electron (Windows / macOS)**:
  ```bash
  npm run build && npm run electron:dev
  npm run electron:build
  ```
- **Capacitor (Android / iOS)**:
  ```bash
  npm run cap:sync
  ```
  Then open the generated `android/` or `ios/` project in Android Studio or Xcode on the target platform.
