import { LEADERS } from './data/leaders';
import { BOARD_COLS, BOARD_ROWS, GAME_VERSION } from './rules';
import { BoardCell, GameSettings, GameState, MetaProgress } from './types';

const SAVE_KEY = 'nine_realms_save_v1';
const META_KEY = 'nine_realms_meta_v1';
const META_TS_KEY = 'nine_realms_meta_ts_v1';
const SETTINGS_KEY = 'nine_realms_settings_v1';

export const BACKUP_FORMAT = 'nine_realms_backup_v1';

export interface CloudGameState {
  version: number;
  phase: GameState['phase'];
  round: number;
  act: GameState['act'];
  isEndless: boolean;
  difficulty: GameState['difficulty'];
  leaderId: string;
  cityHp: number;
  cityMaxHp: number;
  resources: GameState['resources'];
  resourceCaps: GameState['resourceCaps'];
  boardCells: BoardCell[];
  unlockedCardsCount: number;
  draftHand: (string | null)[];
  draftResolved: boolean;
  skippedThisRound: boolean;
  activeEnemy: GameState['activeEnemy'];
  nextEnemyDebuffAtk: number;
  nextEnemyDebuffHp: number;
  shieldBonus: number;
  blessings: GameState['blessings'];
  unlockedFactionPools: GameState['unlockedFactionPools'];
  ownedCardIds: string[];
  usedOneShotIds: string[];
  activeRules: string[];
  pendingEvent: GameState['pendingEvent'];
  pendingRewards: GameState['pendingRewards'];
  lastBattle: GameState['lastBattle'];
  lastEventResult: string | null;
  stats: GameState['stats'];
  roundBonusUsed: boolean;
  instanceCounter: number;
  seed: number;
  lastSavedAt: string;
  pendingUnlocks: GameState['pendingUnlocks'];
}

export interface SaveBundle {
  format: typeof BACKUP_FORMAT;
  exportedAt: string;
  gameState: GameState | null;
  meta: MetaProgress;
  settings: GameSettings;
}

export function getDefaultMeta(): MetaProgress {
  return {
    unlockedLeaderIds: LEADERS.filter((l) => l.unlockedByDefault).map((l) => l.id),
    unlockedEndless: false,
    totalRunsWon: 0,
    totalRunsPlayed: 0,
    bestRound: 0,
    defeatedBossIds: [],
    discoveredCardIds: [],
  };
}

export function getDefaultSettings(): GameSettings {
  return {
    soundEnabled: true,
    battleSpeed: 'normal',
  };
}

export function isValidGameState(raw: unknown): raw is GameState {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as Partial<GameState>;
  if (s.version !== GAME_VERSION) return false;
  if (!Array.isArray(s.board) || s.board.length !== BOARD_ROWS) return false;
  if (s.board.some((row) => !Array.isArray(row) || row.length !== BOARD_COLS)) return false;
  if (!s.resources || typeof s.resources.gold !== 'number') return false;
  if (typeof s.round !== 'number' || s.round < 1) return false;
  if (typeof s.cityHp !== 'number' || typeof s.cityMaxHp !== 'number') return false;
  if (!s.leaderId || !s.activeEnemy) return false;
  return true;
}

function sanitizeMeta(raw: unknown): MetaProgress {
  const defaults = getDefaultMeta();
  if (!raw || typeof raw !== 'object') return defaults;
  const parsed = raw as Partial<MetaProgress>;
  return {
    unlockedLeaderIds: Array.isArray(parsed.unlockedLeaderIds)
      ? Array.from(
          new Set([
            ...defaults.unlockedLeaderIds,
            ...parsed.unlockedLeaderIds.filter((id): id is string => typeof id === 'string'),
          ])
        ).slice(0, 32)
      : defaults.unlockedLeaderIds,
    unlockedEndless: Boolean(parsed.unlockedEndless),
    totalRunsWon:
      typeof parsed.totalRunsWon === 'number' && Number.isFinite(parsed.totalRunsWon)
        ? Math.max(0, Math.min(100000, Math.floor(parsed.totalRunsWon)))
        : 0,
    totalRunsPlayed:
      typeof parsed.totalRunsPlayed === 'number' && Number.isFinite(parsed.totalRunsPlayed)
        ? Math.max(0, Math.min(100000, Math.floor(parsed.totalRunsPlayed)))
        : 0,
    bestRound:
      typeof parsed.bestRound === 'number' && Number.isFinite(parsed.bestRound)
        ? Math.max(0, Math.min(10000, Math.floor(parsed.bestRound)))
        : 0,
    defeatedBossIds: Array.isArray(parsed.defeatedBossIds)
      ? parsed.defeatedBossIds.filter((id): id is string => typeof id === 'string').slice(0, 64)
      : [],
    discoveredCardIds: Array.isArray(parsed.discoveredCardIds)
      ? parsed.discoveredCardIds.filter((id): id is string => typeof id === 'string').slice(0, 200)
      : [],
  };
}

function sanitizeSettings(raw: unknown): GameSettings {
  if (!raw || typeof raw !== 'object') return getDefaultSettings();
  const parsed = raw as Partial<GameSettings>;
  return {
    soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
    battleSpeed: parsed.battleSpeed === 'fast' ? 'fast' : 'normal',
  };
}

/** Recursively strips undefined object properties because Firestore rejects undefined values */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined ? null : stripUndefined(item))) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

/** Flattens 5x5 board matrix into a 25-item native array for Firestore compatibility */
export function flattenBoardForCloud(state: GameState): CloudGameState {
  const boardCells: BoardCell[] = [];
  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const cell = state.board[r]?.[c];
      if (cell) {
        boardCells.push(cell);
      }
    }
  }

  const lastBattleCompact =
    state.phase === 'battle' && state.lastBattle ? state.lastBattle : null;

  const cloudState: CloudGameState = {
    version: state.version,
    phase: state.phase,
    round: Math.max(1, Math.min(10000, Math.floor(state.round))),
    act: state.act,
    isEndless: Boolean(state.isEndless),
    difficulty: state.difficulty,
    leaderId: state.leaderId.slice(0, 64),
    cityHp: Math.max(0, Math.min(100000, state.cityHp)),
    cityMaxHp: Math.max(1, Math.min(100000, state.cityMaxHp)),
    resources: {
      gold: Math.max(0, Math.min(1000000, state.resources.gold)),
      food: Math.max(0, Math.min(1000000, state.resources.food)),
      mana: Math.max(0, Math.min(1000000, state.resources.mana)),
    },
    resourceCaps: {
      gold: Math.max(0, Math.min(1000000, state.resourceCaps.gold)),
      food: Math.max(0, Math.min(1000000, state.resourceCaps.food)),
      mana: Math.max(0, Math.min(1000000, state.resourceCaps.mana)),
    },
    boardCells,
    unlockedCardsCount: Math.max(0, Math.min(25, state.unlockedCardsCount)),
    draftHand: state.draftHand.slice(0, 10).map((id) => id ?? null),
    draftResolved: Boolean(state.draftResolved),
    skippedThisRound: Boolean(state.skippedThisRound),
    activeEnemy: state.activeEnemy,
    nextEnemyDebuffAtk: state.nextEnemyDebuffAtk ?? 0,
    nextEnemyDebuffHp: state.nextEnemyDebuffHp ?? 0,
    shieldBonus: state.shieldBonus ?? 0,
    blessings: (state.blessings ?? []).slice(0, 50),
    unlockedFactionPools: (state.unlockedFactionPools ?? []).slice(0, 20),
    ownedCardIds: (state.ownedCardIds ?? []).slice(0, 200),
    usedOneShotIds: (state.usedOneShotIds ?? []).slice(0, 100),
    activeRules: (state.activeRules ?? []).slice(0, 100),
    pendingEvent: state.pendingEvent ?? null,
    pendingRewards: (state.pendingRewards ?? []).slice(0, 10),
    lastBattle: lastBattleCompact,
    lastEventResult: state.lastEventResult ? state.lastEventResult.slice(0, 500) : null,
    stats: state.stats,
    roundBonusUsed: Boolean(state.roundBonusUsed),
    instanceCounter: state.instanceCounter ?? 0,
    seed: state.seed ?? 0,
    lastSavedAt: (state.lastSavedAt || new Date().toISOString()).slice(0, 64),
    pendingUnlocks: (state.pendingUnlocks ?? []).slice(0, 32),
  };

  return stripUndefined(cloudState);
}

/** Reconstructs GameState with 5x5 board matrix from a Firestore CloudGameState */
export function hydrateGameStateFromCloud(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const cs = raw as Partial<CloudGameState>;
  if (!Array.isArray(cs.boardCells) || cs.boardCells.length !== BOARD_ROWS * BOARD_COLS) {
    return null;
  }

  const board: (BoardCell | null)[][] = Array.from({ length: BOARD_ROWS }, () =>
    Array.from({ length: BOARD_COLS }, () => null)
  );

  for (const cell of cs.boardCells) {
    if (
      !cell ||
      typeof cell.row !== 'number' ||
      typeof cell.col !== 'number' ||
      cell.row < 0 ||
      cell.row >= BOARD_ROWS ||
      cell.col < 0 ||
      cell.col >= BOARD_COLS
    ) {
      return null;
    }
    board[cell.row][cell.col] = cell;
  }

  if (board.some((row) => row.some((c) => c === null))) {
    return null;
  }

  const { boardCells: _removed, ...rest } = cs as CloudGameState;
  const hydrated = {
    ...rest,
    board: board as BoardCell[][],
  } as GameState;

  return isValidGameState(hydrated) ? hydrated : null;
}

export function saveGameState(state: GameState): string {
  const savedAt = new Date().toISOString();
  try {
    const payload = { ...state, lastSavedAt: savedAt };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Storage quota or privacy mode fallback
  }
  return savedAt;
}

export function loadGameState(): { state: GameState | null; corrupted: boolean } {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { state: null, corrupted: false };
    const parsed = JSON.parse(raw);
    if (!isValidGameState(parsed)) {
      localStorage.removeItem(SAVE_KEY);
      return { state: null, corrupted: true };
    }
    return { state: parsed, corrupted: false };
  } catch {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    return { state: null, corrupted: true };
  }
}

export function clearGameSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

export function saveMetaProgress(meta: MetaProgress): void {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(sanitizeMeta(meta)));
    localStorage.setItem(META_TS_KEY, String(Date.now()));
  } catch {
    // ignore
  }
}

export function loadMetaProgress(): MetaProgress {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return getDefaultMeta();
    return sanitizeMeta(JSON.parse(raw));
  } catch {
    return getDefaultMeta();
  }
}

export function clearAllData(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(META_KEY);
    localStorage.removeItem(META_TS_KEY);
  } catch {
    // ignore
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(sanitizeSettings(settings)));
  } catch {
    // ignore
  }
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return getDefaultSettings();
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return getDefaultSettings();
  }
}

export function getLatestLocalTimestampMs(gameState: GameState | null): number {
  const gameTs = gameState?.lastSavedAt ? Date.parse(gameState.lastSavedAt) : 0;
  let metaTs = 0;
  try {
    const raw = localStorage.getItem(META_TS_KEY);
    metaTs = raw ? Number(raw) : 0;
  } catch {
    metaTs = 0;
  }
  const best = Math.max(Number.isFinite(gameTs) ? gameTs : 0, Number.isFinite(metaTs) ? metaTs : 0);
  return best;
}

export function exportSaveBundle(
  gameState: GameState | null,
  meta: MetaProgress,
  settings: GameSettings
): string {
  const bundle: SaveBundle = {
    format: BACKUP_FORMAT,
    exportedAt: new Date().toISOString(),
    gameState,
    meta: sanitizeMeta(meta),
    settings: sanitizeSettings(settings),
  };
  return JSON.stringify(bundle, null, 2);
}

export function parseSaveBundle(
  jsonText: string
):
  | { ok: true; gameState: GameState | null; meta: MetaProgress; settings: GameSettings }
  | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText) as Partial<SaveBundle>;
    if (!parsed || typeof parsed !== 'object' || parsed.format !== BACKUP_FORMAT) {
      return {
        ok: false,
        error: 'รูปแบบไฟล์ไม่ถูกต้อง กรุณาเลือกไฟล์สำรองจากเกมบัลลังก์เก้าอาณาจักรเท่านั้น',
      };
    }

    if (parsed.gameState !== null && parsed.gameState !== undefined) {
      if (!isValidGameState(parsed.gameState)) {
        return {
          ok: false,
          error: 'ข้อมูลรอบที่บันทึกในไฟล์เสียหายหรือไม่ตรงเวอร์ชันปัจจุบัน',
        };
      }
    }

    return {
      ok: true,
      gameState: parsed.gameState ?? null,
      meta: sanitizeMeta(parsed.meta),
      settings: sanitizeSettings(parsed.settings),
    };
  } catch {
    return {
      ok: false,
      error: 'ไม่สามารถอ่านไฟล์ได้ กรุณาตรวจสอบว่าเป็นไฟล์ .json ที่สมบูรณ์',
    };
  }
}

export function formatSavedTimeThai(isoOrMs?: string | number | null): string {
  if (!isoOrMs) return 'ยังไม่มีบันทึก';
  const ms = typeof isoOrMs === 'number' ? isoOrMs : Date.parse(isoOrMs);
  if (!Number.isFinite(ms) || ms <= 0) return 'ยังไม่มีบันทึก';

  const diffSec = Math.floor((Date.now() - ms) / 1000);
  if (diffSec < 30) return 'เมื่อสักครู่';
  if (diffSec < 3600) return `${Math.max(1, Math.floor(diffSec / 60))} นาทีที่แล้ว`;

  const date = new Date(ms);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const timeStr = date.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return `วันนี้ ${timeStr}`;

  const dateStr = date.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
  return `${dateStr} ${timeStr}`;
}

export function sanitizeCloudMeta(raw: unknown): MetaProgress {
  return sanitizeMeta(raw);
}

export function sanitizeCloudSettings(raw: unknown): GameSettings {
  return sanitizeSettings(raw);
}
