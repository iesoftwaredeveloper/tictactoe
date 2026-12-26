# Contributing to Tic-Tac-Toe AI

Thank you for your interest in contributing! Whether you are fixing a bug, improving the DAG learning engine, adding tests, or expanding the educational lessons in `docs/`, your help is welcome.

---

## Getting Started

1. Fork the repository and clone your fork locally.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

---

## Project Structure

- `src/engine/` — Pure TypeScript game logic, $D_4$ symmetry canonicalization, `DagBrain`, NPC personalities, progression/XP, daily challenges, badges, and cosmetics.
- `src/engine/__tests__/` — Vitest unit tests.
- `src/components/` — React UI components (`Board`, `GameControls`, `BrainInspector`, `StatsAndBadges`, `DailyChallengeCard`).
- `src/storage/` — `IndexedDB` / `localStorage` persistence.
- `docs/` — Computer science and game theory lesson plans.
- `electron/` & `capacitor.config.ts` — Desktop (Windows/macOS) and mobile (Android/iOS) wrappers.

---

## Verification Before Submitting

Please ensure all checks pass before opening a pull request:

```bash
npm run typecheck
npm test
npm run build
```

---

## Pull Request Guidelines

- Keep changes focused and well-scoped.
- Add or update unit tests in `src/engine/__tests__/` for any engine or rule changes.
- Preserve cross-platform compatibility (web, Electron, and Capacitor).
- Do not commit local session tracking files (such as `diary.md`) or build artifacts (`dist/`).
