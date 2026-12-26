# Lesson 1: Look-Ahead and Tree Search (Minimax)

## Overview

When an AI calculates future moves, it builds a **game tree**—a branching map of every possible move and counter-move from the current board.

- **Depth vs. Horizon**: Look-ahead depth determines how far into the future an agent can see.
  - A **1-move** look-ahead (*Apprentice*) spots immediate wins and basic blocks.
  - A **2- to 4-move** look-ahead (*Tactician* / *Master*) sees multi-step traps and **forks** (creating two simultaneous winning threats that the opponent cannot both block).
  - A **0-move** agent (*Rookie*) reacts only to the present without planning ahead.
- **Backward Induction**: A full-vision AI (*Grandmaster*) evaluates terminal win (`+1`), draw (`0`), and loss (`-1`) states at the leaves of the tree and propagates those values backward to choose the safest or strongest branch now.

---

## Lesson Plan

### Learning Objectives
By the end of this lesson, learners will be able to:
1. Explain what a game tree is and how branching factor grows with empty squares.
2. Contrast shallow look-ahead (reactive blocking) with deeper look-ahead (fork creation and trap avoidance).
3. Trace how **backward induction** assigns values from terminal board states back to the current move.

### Interactive Lab in This App
1. Open the app and select **2 NPCs** mode on a **3×3** grid.
2. Set **NPC X** to **Apprentice** (1-move vision) and **NPC O** to **Rookie** (0-move vision).
3. Run **3–5 games** at *Normal* speed and observe how *Apprentice* wins by spotting immediate 3-in-a-row opportunities and blocking threats.
4. Now set **NPC X** to **Master** (4-move vision) and **NPC O** to **Apprentice** (1-move vision), and run **5 games**. Watch how *Master* sets up forks that *Apprentice* cannot see until it is too late.
5. Finally, set both **NPC X** and **NPC O** to **Grandmaster** (full-game vision) and observe the **NPC Brain Inspector** Q-values as backward induction stabilizes.

### Discussion Questions
- Why does a 1-move look-ahead fail against a fork even though it blocks every immediate 2-in-a-row threat?
- How does **alpha-beta pruning** let *Grandmaster* skip branches that cannot beat an already-found move?
- What happens to the game tree when you switch to **Misère** mode (where 3-in-a-row loses)?
