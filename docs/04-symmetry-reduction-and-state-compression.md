# Lesson 4: Symmetry Reduction and State Compression

## Overview

In raw math, there are $3^9 = 19,683$ ways to fill a 3×3 Tic-Tac-Toe board. However, placing an `X` in the top-left corner is mathematically identical to placing it in the top-right, bottom-left, or bottom-right corner—the board is simply **rotated** or **reflected**.

- **Dihedral Symmetry ($D_4$)**: A square board has **8 symmetries** (4 rotations × 2 reflections). By mapping every board state and move sequence to a single **canonical** representative, the DAG shrinks the state space by up to **8×**.
- **Problem-Solving Application**: Symmetry reduction teaches **abstraction**—stripping away superficial differences (orientation, surface details) to recognize when two seemingly different problems share the exact same underlying structure.

---

## Lesson Plan

### Learning Objectives
By the end of this lesson, learners will be able to:
1. Count the 8 geometric symmetries of a square grid (identity, 90°/180°/270° rotations, and horizontal/vertical/diagonal reflections).
2. Explain how **canonicalization** compresses the DAG state space and speeds up learning.
3. Apply structural abstraction to recognize equivalent problems outside of games.

### Interactive Lab in This App
1. Open the app on **3×3** and reset the NPC brain (or note the current **Unique Games** count).
2. Play a game in **Human vs NPC** (or **2 Humans**) starting in the **top-left corner (`#1`)** and winning along the top row.
3. Start a new game and play the **mirrored** sequence starting in the **top-right corner (`#3`)** and winning along the top row.
4. Open **Stats & Unique Games**: notice that **Games Learned** increased by 2, while **Unique Games** increased by only **1** with `Played 2×`—because both games are the exact same canonical game!

### Discussion Questions
- Why does canonicalizing board states let the AI learn roughly 8× faster than storing raw coordinates?
- Which squares on a 3×3 board belong to the same symmetry group (corners, edges, center)? How many distinct symmetry groups exist on a **4×4** or **6×6** board?
- Where else in computer science (e.g., graph isomorphism, caching, image recognition) do we normalize inputs into a canonical form?
