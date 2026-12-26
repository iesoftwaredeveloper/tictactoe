# Lesson 5: Heuristics vs. Brute Force

## Overview

Because a 3×3 board has at most 9 moves, a computer can use **brute-force** tree search to check every possible future to the end of the game. As soon as the board grows to **4×4 (16 squares)**, **5×5 (25 squares)**, or **6×6 (36 squares)**, exhaustive search explodes combinatorially and becomes impossible in real time.

- **Positional Heuristics**: Instead of searching all the way to the end, an AI uses **rules of thumb** (heuristics) to evaluate unfinished boards:
  - On 3×3, **center control** participates in 4 winning lines vs. 3 for a corner and 2 for an edge.
  - On 4×4–6×6, the AI scores **open, unblocked lines** (lines with more of its own marks and zero opponent marks) to prune weak options immediately.
- **Real-World Scaling**: Complex domains like chess, Go, and logistics rely on heuristics + bounded search budgets to make strong decisions in milliseconds.

---

## Lesson Plan

### Learning Objectives
By the end of this lesson, learners will be able to:
1. Explain why brute-force search works on 3×3 ($9! = 362,880$ sequences) but fails on 6×6 ($36!$).
2. Describe how a **positional heuristic** estimates board strength without reaching a terminal win/loss/draw.
3. Observe how combining bounded look-ahead with heuristics keeps AI responses instantaneous on larger boards.

### Interactive Lab in This App
1. Switch the **Grid Size** from **3×3** to **4×4**, **5×5**, and **6×6**.
2. Notice in **2 NPCs** mode with **Grandmaster** at *Speed of Light* that moves remain instantaneous even on **6×6** (36 squares).
3. Play a **Human vs NPC** match on **5×5** or **6×6** against **Grandmaster** vs. **Rookie** and observe how **Grandmaster** prioritizes intersecting open lines (like central diagonals and rows) rather than isolated corners.

### Discussion Questions
- How many possible move sequences exist on a 3×3 board vs. a 4×4 board?
- What makes a heuristic "good" (fast to compute and correlated with winning)?
- How can a bad heuristic mislead an AI (or a human) into missing a tactical trap?
