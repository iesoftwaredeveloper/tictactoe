import { createInitialStats } from '../engine/badges';
import { DagBrain } from '../engine/dagBrain';
import type {
  DailyChallengeState,
  GridSize,
  MarkStyleId,
  PlayerStats,
  SerializedDagBrain,
  ThemeId,
  UnlockedBadge,
} from '../engine/types';

export interface PersistedAppState {
  brain?: SerializedDagBrain;
  brains?: Partial<Record<GridSize, SerializedDagBrain>>;
  stats: PlayerStats;
  badges: UnlockedBadge[];
  xp?: number;
  dailyChallenge?: DailyChallengeState;
  settings: {
    theme: ThemeId;
    soundEnabled: boolean;
    gridSize?: GridSize;
    markStyle?: MarkStyleId;
  };
}

const DB_NAME = 'tictactoe-dag-db';
const STORE_NAME = 'app-state';
const STATE_KEY = 'singleton';
const LOCAL_STORAGE_KEY = 'tictactoe-dag-state-v1';

export function createDefaultPersistedState(): PersistedAppState {
  return {
    brains: {
      3: new DagBrain(3).serialize(),
      4: new DagBrain(4).serialize(),
      5: new DagBrain(5).serialize(),
      6: new DagBrain(6).serialize(),
    },
    stats: createInitialStats(),
    badges: [],
    xp: 0,
    dailyChallenge: {
      lastCompletedDate: null,
      streak: 0,
    },
    settings: {
      theme: 'dark',
      soundEnabled: true,
      gridSize: 3,
      markStyle: 'classic',
    },
  };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
  });
}

export async function loadPersistedState(): Promise<PersistedAppState> {
  try {
    const db = await openDatabase();
    const result = await new Promise<PersistedAppState | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as PersistedAppState | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (result) return result;
  } catch {
    // Fallback to localStorage below
  }

  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedAppState;
    }
  } catch {
    // Ignore parse/storage errors
  }

  return createDefaultPersistedState();
}

export async function savePersistedState(state: PersistedAppState): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(state, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
    return;
  } catch {
    // Fallback to localStorage
  }

  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}
