import { CARD_MAP, CARDS } from './data/cards';
import { ENEMY_MAP, ENEMIES } from './data/enemies';
import { BLESSINGS, BLESSING_EVENTS, PREBOSS_EVENTS, RANDOM_EVENTS } from './data/events';
import { DIFFICULTIES, RARITY_META, TERRAIN_META } from './data/factions';
import { LEADER_MAP, LEADERS } from './data/leaders';
import {
  ActiveEnemy,
  BattleStep,
  BattleSummary,
  BoardCell,
  CardCategory,
  CardDef,
  CardRarity,
  ComputedCardStats,
  DifficultyId,
  EventChoice,
  FactionId,
  GameEventDef,
  GameState,
  KingdomSnapshot,
  MetaProgress,
  PlacedCard,
  ResourceCaps,
  Resources,
  RewardOption,
  TerrainType,
  UnlockNotification,
} from './types';

export const BOARD_ROWS = 5;
export const BOARD_COLS = 5;
export const CAMPAIGN_ROUNDS = 24;
export const GAME_VERSION = 1;
export const HAND_BATTLE_LIMIT = 2;
export const MAX_HAND_SIZE = 7;
export const MAX_BUILDING_LEVEL = 4;

export function getCardCategory(card: CardDef): CardCategory {
  if (card.type === 'building' || card.type === 'defense') return 'building';
  if (card.type === 'melee' || card.type === 'ranged') return 'troop';
  if (card.type === 'spell') return 'spell';
  return 'relic';
}

export function getCardSellValue(card: CardDef): number {
  switch (card.rarity) {
    case 'mythic':
      return 12;
    case 'rare':
      return 8;
    case 'uncommon':
      return 5;
    default:
      return 3;
  }
}

export function getBuildingUpgradeCost(card: CardDef, currentLevel: number): Resources {
  const rarityAdd =
    card.rarity === 'mythic' ? 10 : card.rarity === 'rare' ? 6 : card.rarity === 'uncommon' ? 3 : 0;
  const gold = Math.round((8 + rarityAdd) * currentLevel);
  const food = card.effects.atk || card.effects.foodIncome ? Math.round(2 * currentLevel) : 0;
  const mana = card.effects.manaIncome || card.effects.auraGlobalAtk || card.effects.auraAdjAtk ? Math.round(2 * currentLevel) : 0;
  return { gold, food, mana };
}

export function canUpgradePlacedCard(
  state: GameState,
  row: number,
  col: number
): { ok: boolean; cost: Resources; reason?: string } {
  const cell = state.board[row]?.[col];
  if (!cell || !cell.card) {
    return { ok: false, cost: { gold: 0, food: 0, mana: 0 }, reason: 'ไม่พบการ์ดบนช่องนี้' };
  }
  const def = CARD_MAP[cell.card.cardId];
  if (!def) {
    return { ok: false, cost: { gold: 0, food: 0, mana: 0 }, reason: 'ไม่พบข้อมูลการ์ด' };
  }
  if (getCardCategory(def) !== 'building') {
    return { ok: false, cost: { gold: 0, food: 0, mana: 0 }, reason: 'อัปเกรดได้เฉพาะการ์ดสิ่งก่อสร้างเท่านั้น' };
  }
  if (cell.card.level >= MAX_BUILDING_LEVEL) {
    return {
      ok: false,
      cost: { gold: 0, food: 0, mana: 0 },
      reason: `สิ่งก่อสร้างอยู่ที่ระดับสูงสุด (Lv.${MAX_BUILDING_LEVEL}) แล้ว`,
    };
  }
  const cost = getBuildingUpgradeCost(def, cell.card.level);
  if (
    state.resources.gold < cost.gold ||
    state.resources.food < cost.food ||
    state.resources.mana < cost.mana
  ) {
    return { ok: false, cost, reason: 'ทรัพยากรไม่เพียงพอสำหรับอัปเกรด' };
  }
  return { ok: true, cost };
}

export function upgradePlacedCard(
  state: GameState,
  row: number,
  col: number
): { state: GameState; error?: string; message?: string } {
  if (state.phase !== 'playing') {
    return { state, error: 'อัปเกรดได้เฉพาะช่วงเตรียมทัพเท่านั้น' };
  }
  const check = canUpgradePlacedCard(state, row, col);
  if (!check.ok) {
    return { state, error: check.reason };
  }
  const nextBoard = state.board.map((r) => r.map((c) => ({ ...c })));
  const target = nextBoard[row][col].card!;
  const def = CARD_MAP[target.cardId];
  nextBoard[row][col].card = { ...target, level: target.level + 1 };

  let nextGold = state.resources.gold - check.cost.gold;
  let nextFood = state.resources.food - check.cost.food;
  let nextMana = state.resources.mana - check.cost.mana;
  let nextShieldBonus = state.shieldBonus;
  let surgeNote = '';

  // Special Effect #4: upgrade_surge (gain shield + mana when upgrading any building)
  const upgradeSurgeCount = getPlacedCards(nextBoard).filter(
    (p) => p.def.effects.specialEffect === 'upgrade_surge'
  ).length;
  if (upgradeSurgeCount > 0) {
    nextShieldBonus += 3 * upgradeSurgeCount;
    nextMana += 2 * upgradeSurgeCount;
    surgeNote = ` · พลังช่างหลวง (+โล่ ${3 * upgradeSurgeCount}, +มานา ${2 * upgradeSurgeCount})`;
  }

  const updated: GameState = {
    ...state,
    board: nextBoard,
    shieldBonus: nextShieldBonus,
    resources: clampResources(
      { gold: nextGold, food: nextFood, mana: nextMana },
      state.resourceCaps
    ),
    lastSavedAt: new Date().toISOString(),
  };
  updated.activeRules = collectActiveRules(updated);
  return {
    state: updated,
    message: `อัปเกรด ${def?.name ?? 'สิ่งก่อสร้าง'} เป็นระดับ ${target.level + 1} สำเร็จ${surgeNote}`,
  };
}

export function getActiveHandCount(state: Pick<GameState, 'draftHand'>): number {
  return state.draftHand.filter((id): id is string => Boolean(id)).length;
}

export function canStartBattle(state: Pick<GameState, 'phase' | 'draftHand'>): {
  ok: boolean;
  handCount: number;
  cardsOver: number;
  reason?: string;
} {
  const handCount = getActiveHandCount(state);
  const cardsOver = Math.max(0, handCount - HAND_BATTLE_LIMIT);
  if (state.phase !== 'playing') {
    return { ok: false, handCount, cardsOver, reason: 'ยังไม่สามารถเริ่มต่อสู้ได้ในขณะนี้' };
  }
  if (cardsOver > 0) {
    return {
      ok: false,
      handCount,
      cardsOver,
      reason: `ต้องใช้หรือขายการ์ดบนมืออีก ${cardsOver} ใบ (เหลือไม่เกิน ${HAND_BATTLE_LIMIT} ใบ)`,
    };
  }
  return { ok: true, handCount, cardsOver: 0 };
}

export function sellCardFromHand(
  state: GameState,
  draftIndex: number
): { state: GameState; goldEarned: number; error?: string; message?: string } {
  if (state.phase !== 'playing') {
    return { state, goldEarned: 0, error: 'ขายการ์ดได้เฉพาะช่วงเตรียมทัพเท่านั้น' };
  }
  const cardId = state.draftHand[draftIndex];
  if (!cardId) {
    return { state, goldEarned: 0, error: 'ไม่พบการ์ดใบนี้บนมือ' };
  }
  const card = CARD_MAP[cardId];
  if (!card) {
    return { state, goldEarned: 0, error: 'ข้อมูลการ์ดไม่ถูกต้อง' };
  }
  const baseGold = getCardSellValue(card);
  // Special Effect #3: echo_on_sell (bonus gold + mana when selling cards from hand)
  const echoCount = getPlacedCards(state.board).filter(
    (p) => p.def.effects.specialEffect === 'echo_on_sell'
  ).length;
  const bonusGold = echoCount * 4;
  const bonusMana = echoCount * 2;
  const goldEarned = baseGold + bonusGold;

  const nextHand = state.draftHand.filter((_, i) => i !== draftIndex).filter(Boolean) as string[];
  const nextResources = clampResources(
    {
      gold: state.resources.gold + goldEarned,
      food: state.resources.food,
      mana: state.resources.mana + bonusMana,
    },
    state.resourceCaps
  );

  return {
    state: {
      ...state,
      draftHand: nextHand,
      draftResolved: nextHand.length <= HAND_BATTLE_LIMIT,
      resources: nextResources,
      stats: {
        ...state.stats,
        totalGoldEarned: state.stats.totalGoldEarned + goldEarned,
      },
      lastSavedAt: new Date().toISOString(),
    },
    goldEarned,
    message:
      echoCount > 0
        ? `ขาย ${card.name} รับ +${goldEarned} เหรียญ / +${bonusMana} มานา (สะท้อนเมื่อขาย!)`
        : `ขาย ${card.name} รับ +${goldEarned} เหรียญ`,
  };
}

export function nextRand(seed: number): { value: number; seed: number } {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, seed: (seed + 1) | 0 };
}

// Resources have NO upper cap (only non-negative clamping)
export function clampResources(res: Resources, _caps: ResourceCaps): Resources {
  return {
    gold: Math.max(0, Math.round(res.gold)),
    food: Math.max(0, Math.round(res.food)),
    mana: Math.max(0, Math.round(res.mana)),
  };
}

export function createInitialBoard(seed: number): { board: BoardCell[][]; seed: number } {
  let s = seed;
  const board: BoardCell[][] = [];
  const terrainPool: TerrainType[] = [
    'plain',
    'plain',
    'plain',
    'forest',
    'forest',
    'hill',
    'hill',
    'river',
    'ruin',
  ];

  for (let r = 0; r < BOARD_ROWS; r++) {
    const row: BoardCell[] = [];
    for (let c = 0; c < BOARD_COLS; c++) {
      // 3x3 unlocked center inside 5x5 grid
      const unlocked = r >= 1 && r <= 3 && c >= 1 && c <= 3;
      const rnd = nextRand(s);
      s = rnd.seed;
      let terrain: TerrainType = terrainPool[Math.floor(rnd.value * terrainPool.length)];
      // Center cell is always a clean plain for starter building
      if (r === 2 && c === 2) terrain = 'plain';
      // Guarantee rich variety inside initial 3x3
      if (r === 1 && c === 1) terrain = 'forest';
      if (r === 1 && c === 3) terrain = 'hill';
      if (r === 3 && c === 1) terrain = 'river';
      if (r === 3 && c === 3) terrain = 'ruin';

      row.push({
        row: r,
        col: c,
        terrain,
        unlocked,
        card: null,
      });
    }
    board.push(row);
  }
  return { board, seed: s };
}

export function expandBoardTiles(board: BoardCell[][], count: number): { board: BoardCell[][]; expanded: number } {
  const next = board.map((row) => row.map((cell) => ({ ...cell })));
  let expanded = 0;

  for (let k = 0; k < count; k++) {
    // Prefer locked cells adjacent orthogonally to unlocked cells, closer to center
    const candidates: { r: number; c: number; score: number }[] = [];
    for (let r = 0; r < BOARD_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        if (next[r][c].unlocked) continue;
        const dirs = [
          [r - 1, c],
          [r + 1, c],
          [r, c - 1],
          [r, c + 1],
        ];
        const touchesUnlocked = dirs.some(
          ([nr, nc]) => nr >= 0 && nr < BOARD_ROWS && nc >= 0 && nc < BOARD_COLS && next[nr][nc].unlocked
        );
        if (touchesUnlocked) {
          const dist = Math.abs(r - 2) + Math.abs(c - 2);
          candidates.push({ r, c, score: dist });
        }
      }
    }
    if (candidates.length === 0) break;
    candidates.sort((a, b) => a.score - b.score || a.r - b.r || a.c - b.c);
    const pick = candidates[0];
    next[pick.r][pick.c].unlocked = true;
    expanded++;
  }
  return { board: next, expanded };
}

export function getActForRound(round: number): 1 | 2 | 3 {
  if (round <= 8) return 1;
  if (round <= 16) return 2;
  return 3;
}

export function getPlacedCards(board: BoardCell[][]): { cell: BoardCell; placed: PlacedCard; def: CardDef }[] {
  const result: { cell: BoardCell; placed: PlacedCard; def: CardDef }[] = [];
  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const cell = board[r][c];
      if (cell.card) {
        const def = CARD_MAP[cell.card.cardId];
        if (def) result.push({ cell, placed: cell.card, def });
      }
    }
  }
  return result;
}

export function collectActiveRules(state: Pick<GameState, 'leaderId' | 'board' | 'blessings'>): string[] {
  const rules = new Set<string>();
  const leader = LEADER_MAP[state.leaderId];
  if (leader?.passive.kind === 'rule_forest_building_ok') {
    rules.add('forest_allows_all');
  }
  if (leader?.passive.kind === 'rule_sacrifice_hp_atk') {
    rules.add('blood_pact_power');
  }
  if (leader?.passive.kind === 'mana_to_power') {
    rules.add('mana_to_power');
  }
  if (state.blessings.includes('ancient_expansion')) {
    rules.add('forest_allows_all');
  }
  if (state.blessings.includes('arcane_tide')) {
    rules.add('convert_mana_shield');
  }
  for (const { def } of getPlacedCards(state.board)) {
    if (def.effects.ruleModifier) {
      rules.add(def.effects.ruleModifier);
    }
  }
  return Array.from(rules);
}

export function getEffectiveResourceCaps(state: Pick<GameState, 'board' | 'blessings' | 'resourceCaps'>): ResourceCaps {
  let bonus = 0;
  for (const { def } of getPlacedCards(state.board)) {
    if (def.effects.ruleModifier === 'extra_cap_all') bonus += 35;
  }
  if (state.blessings.includes('golden_charter')) bonus += 25;
  return {
    gold: state.resourceCaps.gold + bonus,
    food: state.resourceCaps.food + bonus,
    mana: state.resourceCaps.mana + bonus,
  };
}

export function getEffectiveCardCost(
  state: Pick<GameState, 'leaderId' | 'board' | 'blessings'>,
  card: CardDef
): Resources {
  const leader = LEADER_MAP[state.leaderId];
  const rules = collectActiveRules(state);
  let gold = card.cost.gold ?? 0;
  let food = card.cost.food ?? 0;
  let mana = card.cost.mana ?? 0;

  // Emperor drawback: mythic cards receive no discounts
  const noDiscount = leader?.id === 'emperor_valen' && card.rarity === 'mythic';

  if (!noDiscount) {
    if (leader?.passive.kind === 'merchant_discount' && card.type === 'building' && gold > 0) {
      gold = Math.max(1, gold - leader.passive.value);
    }
    if (leader?.passive.kind === 'spell_cost_discount' && card.type === 'spell' && mana > 0) {
      mana = Math.max(1, mana - leader.passive.value);
    }
    if (rules.includes('cheaper_buildings') && card.type === 'building' && gold > 0) {
      gold = Math.max(1, gold - 2);
    }
    if (
      rules.includes('cheaper_troops') &&
      (card.type === 'melee' || card.type === 'ranged' || card.type === 'special') &&
      food > 0
    ) {
      food = Math.max(1, food - 3);
    }
  }
  return { gold, food, mana };
}

export function isMilitaryCard(card: CardDef): boolean {
  return card.type === 'melee' || card.type === 'ranged' || card.type === 'special';
}

export function isAdjacentToEdgeOfUnlocked(board: BoardCell[][], r: number, c: number): boolean {
  const dirs = [
    [r - 1, c],
    [r + 1, c],
    [r, c - 1],
    [r, c + 1],
  ];
  return dirs.some(([nr, nc]) => {
    if (nr < 0 || nr >= BOARD_ROWS || nc < 0 || nc >= BOARD_COLS) return true;
    return !board[nr][nc].unlocked;
  });
}

export function getOrthogonalNeighbors(board: BoardCell[][], r: number, c: number): BoardCell[] {
  const dirs = [
    [r - 1, c],
    [r + 1, c],
    [r, c - 1],
    [r, c + 1],
  ];
  const res: BoardCell[] = [];
  for (const [nr, nc] of dirs) {
    if (nr >= 0 && nr < BOARD_ROWS && nc >= 0 && nc < BOARD_COLS) {
      res.push(board[nr][nc]);
    }
  }
  return res;
}

export interface PlacementCheck {
  ok: boolean;
  reason?: string;
  suggestion?: string;
  cost: Resources;
  hpCost: number;
}

export function canAffordCard(
  state: Pick<GameState, 'leaderId' | 'board' | 'blessings' | 'resources' | 'cityHp'>,
  card: CardDef
): { ok: boolean; reason?: string; suggestion?: string; cost: Resources; hpCost: number } {
  const cost = getEffectiveCardCost(state, card);
  const hpCost = card.effects.hpCost ?? 0;

  if (state.resources.gold < cost.gold) {
    return {
      ok: false,
      cost,
      hpCost,
      reason: `เหรียญไม่พอ (ต้องใช้ ${cost.gold} มี ${state.resources.gold})`,
      suggestion: 'ลองข้ามการ์ดเพื่อรับทรัพยากร +6 เหรียญ หรือเลือกการ์ดที่ใช้เสบียง/มานาแทน',
    };
  }
  if (state.resources.food < cost.food) {
    return {
      ok: false,
      cost,
      hpCost,
      reason: `เสบียงไม่พอ (ต้องใช้ ${cost.food} มี ${state.resources.food})`,
      suggestion: 'ลองสร้างสิ่งปลูกสร้างเสบียง หรือเลือกข้ามเพื่อรับเสบียง +6',
    };
  }
  if (state.resources.mana < cost.mana) {
    return {
      ok: false,
      cost,
      hpCost,
      reason: `มานาไม่พอ (ต้องใช้ ${cost.mana} มี ${state.resources.mana})`,
      suggestion: 'ลองข้ามการ์ดเพื่อรับมานา หรือวางเสาดารา/ซากโบราณเพิ่มรายได้มานา',
    };
  }
  if (hpCost > 0 && state.cityHp <= hpCost) {
    return {
      ok: false,
      cost,
      hpCost,
      reason: `พลังชีวิตเมืองไม่พอสังเวย (ต้องเสีย ${hpCost} HP แต่มี ${state.cityHp} HP)`,
      suggestion: 'ฟื้นฟูเมืองก่อนหรือเลือกการ์ดป้องกัน/รักษา',
    };
  }
  return { ok: true, cost, hpCost };
}

export function validatePlacement(
  state: GameState,
  cardId: string,
  row: number,
  col: number
): PlacementCheck {
  const card = CARD_MAP[cardId];
  if (!card) {
    return { ok: false, reason: 'ไม่พบข้อมูลการ์ด', cost: { gold: 0, food: 0, mana: 0 }, hpCost: 0 };
  }
  if (card.isOneShot && state.usedOneShotIds.includes(cardId)) {
    return {
      ok: false,
      reason: 'การ์ดใช้ครั้งเดียวนี้ถูกใช้ไปแล้วในแคมเปญนี้',
      cost: { gold: 0, food: 0, mana: 0 },
      hpCost: 0,
    };
  }
  const afford = canAffordCard(state, card);
  if (!afford.ok) {
    return afford;
  }

  // Spells don't occupy a board cell
  if (card.type === 'spell') {
    return { ok: true, cost: afford.cost, hpCost: afford.hpCost };
  }

  if (row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS) {
    return { ok: false, reason: 'ตำแหน่งอยู่นอกกระดาน', cost: afford.cost, hpCost: afford.hpCost };
  }
  const cell = state.board[row][col];
  if (!cell.unlocked) {
    return {
      ok: false,
      reason: 'ช่องนี้ยังไม่เปิดใช้งาน',
      suggestion: 'ขยายพื้นที่จากรางวัลหลังศึก เหตุการณ์ หรือการ์ดขยายพรมแดน',
      cost: afford.cost,
      hpCost: afford.hpCost,
    };
  }
  if (cell.card) {
    return {
      ok: false,
      reason: 'ช่องนี้มีการ์ดวางอยู่แล้ว',
      suggestion: 'เลือกช่องว่างที่เปิดใช้งานแล้วบนกระดาน',
      cost: afford.cost,
      hpCost: afford.hpCost,
    };
  }

  const rules = collectActiveRules(state);
  const forestAllowed = rules.includes('forest_allows_all');

  if (cell.terrain === 'forest' && card.type === 'building' && card.faction !== 'verdant' && !forestAllowed) {
    return {
      ok: false,
      reason: 'ช่องป่าไม่อนุญาตให้วางสิ่งปลูกสร้างทั่วไป',
      suggestion: 'วางบนที่ราบ/ลุ่มน้ำ/เนินสูง หรือหาการ์ด "สนธิสัญญาผืนป่า" เพื่อปลดล็อก',
      cost: afford.cost,
      hpCost: afford.hpCost,
    };
  }
  if (card.effects.restrictTerrains?.includes(cell.terrain)) {
    if (!(cell.terrain === 'forest' && forestAllowed)) {
      return {
        ok: false,
        reason: `${card.name} ไม่สามารถวางบน${TERRAIN_META[cell.terrain].label}ได้`,
        suggestion: 'เลือกช่องภูมิประเทศอื่นที่ว่างอยู่',
        cost: afford.cost,
        hpCost: afford.hpCost,
      };
    }
  }

  return { ok: true, cost: afford.cost, hpCost: afford.hpCost };
}

export function computeKingdomSnapshot(state: GameState): KingdomSnapshot {
  const leader = LEADER_MAP[state.leaderId];
  const rules = collectActiveRules(state);
  const placedList = getPlacedCards(state.board);
  const cardStats: Record<string, ComputedCardStats> = {};
  const activeCombos: { label: string; source: string; detail: string }[] = [];

  // Count factions and types for synergies
  const factionCounts: Record<string, number> = {};
  const typeCounts: Record<string, number> = {};
  const rowMilitaryCounts: Record<number, number> = {};
  const colBuildingCounts: Record<number, number> = {};

  for (const { cell, def } of placedList) {
    factionCounts[def.faction] = (factionCounts[def.faction] ?? 0) + 1;
    typeCounts[def.type] = (typeCounts[def.type] ?? 0) + 1;
    if (isMilitaryCard(def)) {
      rowMilitaryCounts[cell.row] = (rowMilitaryCounts[cell.row] ?? 0) + 1;
    }
    if (def.type === 'building') {
      colBuildingCounts[cell.col] = (colBuildingCounts[cell.col] ?? 0) + 1;
    }
  }

  // First pass: base stats + level scaling + terrain bonuses
  let globalAtk = 0;
  let globalDef = 0;
  let startShield = state.shieldBonus;
  let armorPierce = 0;
  let enemyAtkDebuff = state.nextEnemyDebuffAtk;
  let totalGold = 5; // Base kingdom tax
  let totalFood = 4; // Base farms
  let totalMana = 3; // Base leyline
  let totalHeal = 0;

  if (leader) {
    if (leader.passive.kind === 'merchant_discount') totalGold += 4;
    if (leader.passive.kind === 'rule_forest_building_ok') totalHeal += 2;
    if (leader.passive.kind === 'all_unit_bonus_hp') {
      totalGold += 3;
      totalHeal += 2;
    }
  }

  if (state.blessings.includes('iron_oath')) {
    globalAtk += 4;
    armorPierce += 1;
  }
  if (state.blessings.includes('golden_charter')) {
    totalGold += 5;
  }
  if (state.blessings.includes('verdant_vitality')) {
    totalHeal += 3;
  }
  if (state.blessings.includes('storm_focus')) {
    totalMana += 3;
  }
  if (state.blessings.includes('shadow_edge')) {
    globalAtk += 7;
  }
  if (state.blessings.includes('dawn_aegis')) {
    startShield += 14;
    globalDef += 3;
  }
  if (state.blessings.includes('arcane_tide')) {
    totalMana += 3;
  }

  const riverMult = rules.includes('double_river_income') ? 2 : 1;

  for (const { cell, placed, def } of placedList) {
    const levelBonus = Math.max(0, placed.level - 1);
    let atk = (def.effects.atk ?? 0) + (def.effects.atk ? levelBonus * 3 : 0);
    let defVal = (def.effects.def ?? 0) + (def.effects.def ? levelBonus * 2 : 0);
    let gold = (def.effects.goldIncome ?? 0) + (def.effects.goldIncome ? levelBonus * 2 : 0);
    let food = (def.effects.foodIncome ?? 0) + (def.effects.foodIncome ? levelBonus * 2 : 0);
    let mana = (def.effects.manaIncome ?? 0) + (def.effects.manaIncome ? levelBonus * 1 : 0);
    let heal = (def.effects.heal ?? 0) + (def.effects.heal ? levelBonus * 1 : 0);
    const terrainNotes: string[] = [];
    const comboNotes: { label: string; detail: string }[] = [];
    const auraNotes: string[] = [];

    if (def.effects.instantShield) startShield += def.effects.instantShield + levelBonus * 3;
    if (def.effects.enemyArmorPierce) armorPierce += def.effects.enemyArmorPierce;
    if (def.effects.enemyAtkDebuff) enemyAtkDebuff += def.effects.enemyAtkDebuff;
    if (def.effects.auraGlobalAtk) globalAtk += def.effects.auraGlobalAtk;
    if (def.effects.auraGlobalDef) globalDef += def.effects.auraGlobalDef;

    // Leader per-card passives
    if (leader?.passive.kind === 'adjacent_atk_aura' && def.type === 'melee') {
      defVal += 1;
      auraNotes.push('ค้อนปลุกระดม: DEF +1');
    }
    if (leader?.passive.kind === 'all_unit_bonus_hp' && isMilitaryCard(def)) {
      defVal += leader.passive.value;
      auraNotes.push(`พระราชโองการ: DEF +${leader.passive.value}`);
    }
    if (state.blessings.includes('storm_focus') && def.type === 'ranged') {
      atk += 4;
      auraNotes.push('เนตรแห่งพายุ: ATK +4');
    }

    // Terrain general rules
    if (cell.terrain === 'forest' && def.faction === 'verdant') {
      atk += 2;
      food += 1;
      terrainNotes.push('ป่าดง (พฤกษา): ATK +2, เสบียง +1');
    }
    if (cell.terrain === 'hill' && (def.type === 'ranged' || def.isTower)) {
      atk += 3;
      defVal += 1;
      terrainNotes.push('เนินสูง: ATK +3, DEF +1');
    }
    if (cell.terrain === 'ruin') {
      mana += 2;
      if (def.faction === 'arcane') {
        atk += 3;
        terrainNotes.push('ซากโบราณ (อักขระ): มานา +2, ATK +3');
      } else {
        terrainNotes.push('ซากโบราณ: มานา +2');
      }
    }
    if (cell.terrain === 'river' && def.type === 'building') {
      const gB = 2 * riverMult;
      const fB = 1 * riverMult;
      gold += gB;
      food += fB;
      terrainNotes.push(
        riverMult > 1
          ? `ลุ่มน้ำ ×2: เหรียญ +${gB}, เสบียง +${fB}`
          : `ลุ่มน้ำ: เหรียญ +${gB}, เสบียง +${fB}`
      );
    }

    // Card-specific terrain bonuses
    const tBonus = def.effects.terrainBonus?.[cell.terrain];
    if (tBonus) {
      if (tBonus.atk) atk += tBonus.atk;
      if (tBonus.def) defVal += tBonus.def;
      if (tBonus.gold) gold += tBonus.gold;
      if (tBonus.food) food += tBonus.food;
      if (tBonus.mana) mana += tBonus.mana;
      terrainNotes.push(`ภูมิประเทศเฉพาะ: โบนัสพิเศษทำงาน`);
    }

    // Neighbors & combos
    const neighbors = getOrthogonalNeighbors(state.board, cell.row, cell.col);
    const neighborCards = neighbors
      .map((n) => (n.card ? { cell: n, def: CARD_MAP[n.card.cardId] } : null))
      .filter((x): x is { cell: BoardCell; def: CardDef } => Boolean(x && x.def));

    // Marshal Koren passive: military adjacent to building gets ATK +2
    if (leader?.passive.kind === 'adjacent_atk_aura' && isMilitaryCard(def)) {
      if (neighborCards.some((nc) => nc.def.type === 'building')) {
        atk += leader.passive.value;
        comboNotes.push({ label: 'ค้อนปลุกระดม', detail: `ติดสิ่งปลูกสร้าง ATK +${leader.passive.value}` });
        activeCombos.push({ label: 'ค้อนปลุกระดม', source: def.name, detail: `ATK +${leader.passive.value}` });
      }
    }

    // Captain Sora passive: military on edge of unlocked board gets ATK +3 / DEF +1
    if (
      leader?.passive.kind === 'edge_unit_bonus' &&
      isMilitaryCard(def) &&
      isAdjacentToEdgeOfUnlocked(state.board, cell.row, cell.col)
    ) {
      atk += leader.passive.value;
      defVal += 1;
      comboNotes.push({ label: 'กองทัพชายแดน', detail: `ติดขอบกระดาน ATK +${leader.passive.value}, DEF +1` });
      activeCombos.push({ label: 'กองทัพชายแดน', source: def.name, detail: `ATK +${leader.passive.value}, DEF +1` });
    }

    // Card-specific combos
    if (def.combos) {
      for (const rule of def.combos) {
        let triggered = false;
        let mult = 1;

        switch (rule.condition) {
          case 'adj_building':
            mult = neighborCards.filter((nc) => nc.def.type === 'building').length;
            triggered = mult > 0;
            break;
          case 'adj_military':
            mult = neighborCards.filter((nc) => isMilitaryCard(nc.def)).length;
            triggered = mult > 0;
            break;
          case 'adj_forge':
            triggered = neighborCards.some((nc) => nc.def.faction === 'forge' && nc.def.type === 'building');
            break;
          case 'adj_forest':
            triggered = neighbors.some((n) => n.terrain === 'forest');
            break;
          case 'adj_hill':
            triggered = neighbors.some((n) => n.terrain === 'hill');
            break;
          case 'adj_ruin':
            triggered = neighbors.some((n) => n.terrain === 'ruin');
            break;
          case 'adj_river':
            triggered = neighbors.some((n) => n.terrain === 'river');
            break;
          case 'adj_tower_or_edge':
            triggered =
              isAdjacentToEdgeOfUnlocked(state.board, cell.row, cell.col) ||
              neighborCards.some((nc) => nc.def.isTower);
            break;
          case 'same_faction_count':
            triggered = (factionCounts[def.faction] ?? 0) >= (rule.threshold ?? 2);
            break;
          case 'same_type_count':
            triggered = (typeCounts[def.type] ?? 0) >= (rule.threshold ?? 2);
            break;
          case 'col_buildings':
            triggered = (colBuildingCounts[cell.col] ?? 0) >= (rule.threshold ?? 2);
            break;
          case 'low_hp_boost':
            triggered = state.cityHp / Math.max(1, state.cityMaxHp) < 0.65;
            break;
          case 'high_mana_boost':
            triggered = state.resources.mana >= 20;
            break;
          default:
            break;
        }

        if (triggered) {
          const parts: string[] = [];
          if (rule.bonusAtk) {
            const v = rule.bonusAtk * mult;
            atk += v;
            parts.push(`ATK +${v}`);
          }
          if (rule.bonusDef) {
            const v = rule.bonusDef * mult;
            defVal += v;
            parts.push(`DEF +${v}`);
          }
          if (rule.bonusGold) {
            const v = rule.bonusGold * mult;
            gold += v;
            parts.push(`เหรียญ +${v}`);
          }
          if (rule.bonusFood) {
            const v = rule.bonusFood * mult;
            food += v;
            parts.push(`เสบียง +${v}`);
          }
          if (rule.bonusMana) {
            const v = rule.bonusMana * mult;
            mana += v;
            parts.push(`มานา +${v}`);
          }
          if (rule.bonusHeal) {
            const v = rule.bonusHeal * mult;
            heal += v;
            parts.push(`ฟื้น +${v}`);
          }
          const detail = parts.join(', ');
          comboNotes.push({ label: rule.label, detail });
          activeCombos.push({ label: rule.label, source: def.name, detail });
        }
      }
    }

    // Rule-changer: cross_row_combo
    if (rules.includes('cross_row_combo') && isMilitaryCard(def) && (rowMilitaryCounts[cell.row] ?? 0) >= 2) {
      atk += 4;
      comboNotes.push({ label: 'ประมวลกฎข้ามแถว', detail: 'ATK +4' });
      activeCombos.push({ label: 'ประมวลกฎข้ามแถว', source: def.name, detail: 'ATK +4' });
    }

    cardStats[placed.instanceId] = {
      atk,
      def: defVal,
      goldIncome: gold,
      foodIncome: food,
      manaIncome: mana,
      heal,
      terrainNotes,
      comboNotes,
      auraNotes,
    };
  }

  // Second pass: apply auras from other placed cards
  for (const { cell, def } of placedList) {
    if (def.effects.auraAdjAtk || def.effects.auraAdjDef) {
      const neighbors = getOrthogonalNeighbors(state.board, cell.row, cell.col);
      for (const n of neighbors) {
        if (!n.card) continue;
        const targetStats = cardStats[n.card.instanceId];
        const targetDef = CARD_MAP[n.card.cardId];
        if (!targetStats || !targetDef) continue;
        if (def.effects.auraAdjAtk && isMilitaryCard(targetDef)) {
          targetStats.atk += def.effects.auraAdjAtk;
          targetStats.auraNotes.push(`จาก ${def.name}: ATK +${def.effects.auraAdjAtk}`);
          activeCombos.push({
            label: `${def.name} → ${targetDef.name}`,
            source: def.name,
            detail: `ATK +${def.effects.auraAdjAtk}`,
          });
        }
        if (def.effects.auraAdjDef) {
          targetStats.def += def.effects.auraAdjDef;
          targetStats.auraNotes.push(`จาก ${def.name}: DEF +${def.effects.auraAdjDef}`);
        }
      }
    }

    if (def.effects.auraRowAtk) {
      for (const other of placedList) {
        if (other.cell.row === cell.row && other.cell.col !== cell.col && isMilitaryCard(other.def)) {
          const ts = cardStats[other.placed.instanceId];
          ts.atk += def.effects.auraRowAtk;
          ts.auraNotes.push(`แถวเดียวกัน (${def.name}): ATK +${def.effects.auraRowAtk}`);
        }
      }
      activeCombos.push({
        label: `ออร่าแถว: ${def.name}`,
        source: def.name,
        detail: `ทหารในแถว ATK +${def.effects.auraRowAtk}`,
      });
    }

    if (def.effects.auraColDef) {
      for (const other of placedList) {
        if (other.cell.col === cell.col && other.cell.row !== cell.row) {
          const ts = cardStats[other.placed.instanceId];
          ts.def += def.effects.auraColDef;
          ts.auraNotes.push(`คอลัมน์เดียวกัน (${def.name}): DEF +${def.effects.auraColDef}`);
        }
      }
    }
  }

  // Sum up totals
  let totalAtk = globalAtk;
  let totalDef = globalDef;
  for (const s of Object.values(cardStats)) {
    totalAtk += s.atk;
    totalDef += s.def;
    totalGold += s.goldIncome;
    totalFood += s.foodIncome;
    totalMana += s.manaIncome;
    totalHeal += s.heal;
  }

  // Rule-changing & conditional special effects inside snapshot
  const lostHp = Math.max(0, state.cityMaxHp - state.cityHp);
  if (leader?.passive.kind === 'rule_sacrifice_hp_atk' && lostHp >= 10) {
    const b = Math.floor(lostHp / 10) * leader.passive.value;
    totalAtk += b;
    activeCombos.push({ label: 'พันธะเลือดทมิฬ', source: leader.name, detail: `ATK +${b}` });
  }
  if (rules.includes('blood_pact_power') && lostHp >= 10) {
    const hasCard = placedList.some((p) => p.def.effects.ruleModifier === 'blood_pact_power');
    if (hasCard) {
      const b = Math.floor(lostHp / 10) * 4;
      totalAtk += b;
      activeCombos.push({ label: 'คัมภีร์สังเวยโลหิต', source: 'กติกาพิเศษ', detail: `ATK +${b}` });
    }
  }
  if (leader?.passive.kind === 'mana_to_power') {
    const b = Math.floor(state.resources.mana / leader.passive.value);
    if (b > 0) {
      totalAtk += b;
      activeCombos.push({ label: 'คลื่นมานาสะท้อน', source: leader.name, detail: `ATK +${b}` });
    }
  }
  if (rules.includes('convert_mana_shield')) {
    const sBonus = Math.floor(state.resources.mana / 2);
    if (sBonus > 0) {
      startShield += sBonus;
      activeCombos.push({ label: 'แปลงมานาเป็นโล่', source: 'กติกาพิเศษ', detail: `โล่ +${sBonus}` });
    }
  }

  // Special Effect #5: overstock_gold_power (every 25 gold held -> +3 ATK, +2 shield)
  const overstockCount = placedList.filter((p) => p.def.effects.specialEffect === 'overstock_gold_power').length;
  if (overstockCount > 0) {
    const stacks = Math.floor(state.resources.gold / 25);
    if (stacks > 0) {
      totalAtk += stacks * 3 * overstockCount;
      startShield += stacks * 2 * overstockCount;
      activeCombos.push({
        label: 'คลังล้นเป็นพลัง',
        source: 'ปราการคลังทองนิรันดร์',
        detail: `ATK +${stacks * 3 * overstockCount}, โล่ +${stacks * 2 * overstockCount}`,
      });
    }
  }

  // Special Effect #6: low_hp_frenzy (HP <= 50% -> +10 ATK, +6 armor pierce)
  const frenzyCount = placedList.filter((p) => p.def.effects.specialEffect === 'low_hp_frenzy').length;
  if (frenzyCount > 0 && state.cityHp <= state.cityMaxHp * 0.5) {
    totalAtk += 10 * frenzyCount;
    armorPierce += 6 * frenzyCount;
    activeCombos.push({
      label: 'คลั่งศึกใกล้ล่มสลาย',
      source: 'นักรบคลั่งโลหิต',
      detail: `ATK +${10 * frenzyCount}, ทะลุเกราะ +${6 * frenzyCount}`,
    });
  }

  // Special Effect #7: empty_hand_blessing (0 cards left in hand -> +14 shield, +6 ATK, +2 heal)
  const emptyHandCount = placedList.filter((p) => p.def.effects.specialEffect === 'empty_hand_blessing').length;
  if (emptyHandCount > 0 && getActiveHandCount(state) === 0) {
    startShield += 14 * emptyHandCount;
    totalAtk += 6 * emptyHandCount;
    totalHeal += 2 * emptyHandCount;
    activeCombos.push({
      label: 'มือว่างได้พร',
      source: 'อัศวินสัตย์พิสุทธิ์',
      detail: `โล่ +${14 * emptyHandCount}, ATK +${6 * emptyHandCount}, ฟื้น +${2 * emptyHandCount}`,
    });
  }

  // Special Effect #9: terrain_harmony (placed cards on >= 4 distinct terrains -> +6 ATK, +5 DEF, +4 mana)
  const harmonyCount = placedList.filter((p) => p.def.effects.specialEffect === 'terrain_harmony').length;
  if (harmonyCount > 0) {
    const distinctTerrains = new Set(placedList.map((p) => p.cell.terrain));
    if (distinctTerrains.size >= 4) {
      totalAtk += 6 * harmonyCount;
      totalDef += 5 * harmonyCount;
      totalMana += 4 * harmonyCount;
      activeCombos.push({
        label: 'ผสานภูมิประเทศ',
        source: 'ศาลผสานภูมิประเทศ',
        detail: `ATK +${6 * harmonyCount}, DEF +${5 * harmonyCount}, มานา +${4 * harmonyCount}`,
      });
    }
  }

  // Baseline city militia so even an empty turn deals small defense
  totalAtk = Math.max(4, totalAtk + 4);
  totalDef = Math.max(0, totalDef);

  return {
    totalAtk,
    totalDef,
    startShield,
    healPerTurn: totalHeal,
    armorPierce,
    enemyAtkDebuff,
    income: { gold: totalGold, food: totalFood, mana: totalMana },
    activeCombos,
    activeRules: rules,
    cardStats,
    usedFactionCount: Object.keys(factionCounts).length,
  };
}

export function buildEnemyForRound(
  round: number,
  difficultyId: DifficultyId,
  seed: number,
  debuffAtk = 0,
  debuffHpPct = 0
): { enemy: ActiveEnemy; seed: number } {
  const diff = DIFFICULTIES[difficultyId];
  let s = seed;
  let def = ENEMIES[0];

  if (round === 8) {
    def = ENEMY_MAP.boss_iron_colossus;
  } else if (round === 16) {
    def = ENEMY_MAP.boss_tempest_sovereign;
  } else if (round === 24) {
    def = ENEMY_MAP.boss_eclipse_emperor;
  } else if (round > 24 && round % 8 === 0) {
    const bosses = [
      ENEMY_MAP.boss_iron_colossus,
      ENEMY_MAP.boss_tempest_sovereign,
      ENEMY_MAP.boss_eclipse_emperor,
    ];
    const r = nextRand(s);
    s = r.seed;
    def = bosses[Math.floor(r.value * bosses.length)];
  } else {
    const act = getActForRound(round);
    const pool = ENEMIES.filter((e) => {
      if (e.isBoss) return false;
      if (act === 1) return ['iron_raiders', 'briar_pack', 'gale_corsairs'].includes(e.id);
      if (act === 2) return ['ash_merchants', 'dusk_cult', 'dawn_zealots'].includes(e.id);
      return ['arcane_inquisitors', 'gilded_legion', 'void_vanguard'].includes(e.id);
    });
    const r = nextRand(s);
    s = r.seed;
    def = pool[(round + Math.floor(r.value * pool.length)) % pool.length];
  }

  // Balanced progressive curve from round 1 to 24 and Endless beyond
  const endlessBoost = round > 24 ? (round - 24) * 0.14 : 0;
  const roundScale = 0.62 + round * 0.082 + endlessBoost;
  const hpMult = diff.enemyHpMult * roundScale * (1 - debuffHpPct / 100);
  const atkMult = diff.enemyAtkMult * (0.65 + round * 0.055 + endlessBoost * 0.7);

  const maxHp = Math.max(18, Math.round(def.baseHp * hpMult));
  const atk = Math.max(4, Math.round(def.baseAtk * atkMult) - debuffAtk);
  const armor = Math.max(0, Math.round(def.baseDef * (0.8 + round * 0.045)));

  return {
    enemy: {
      enemyId: def.id,
      round,
      hp: maxHp,
      maxHp,
      atk,
      def: armor,
      scaleFactor: Number(roundScale.toFixed(2)),
      units: def.units.map((u) => ({
        ...u,
        atk: Math.max(2, Math.round(u.atk * atkMult)),
        hp: Math.max(10, Math.round(u.hp * hpMult)),
      })),
    },
    seed: s,
  };
}

export function drawDraftHand(state: Pick<GameState, 'round' | 'difficulty' | 'unlockedFactionPools' | 'usedOneShotIds' | 'seed'>, count = 3): {
  cards: string[];
  seed: number;
} {
  const diff = DIFFICULTIES[state.difficulty];
  let s = state.seed;
  const pool = CARDS.filter(
    (c) =>
      state.unlockedFactionPools.includes(c.faction) &&
      !(c.isOneShot && state.usedOneShotIds.includes(c.id))
  );
  const fallbackPool = pool.length >= count ? pool : CARDS.filter((c) => !(c.isOneShot && state.usedOneShotIds.includes(c.id)));

  const rareBonus = diff.rareChanceBonus + Math.min(0.14, state.round * 0.006);
  const rarityWeights: Record<CardRarity, number> = {
    common: Math.max(25, RARITY_META.common.weight - rareBonus * 100),
    uncommon: RARITY_META.uncommon.weight + rareBonus * 45,
    rare: RARITY_META.rare.weight + rareBonus * 40,
    mythic: state.round >= 6 ? RARITY_META.mythic.weight + rareBonus * 18 : 1,
  };

  const picked: string[] = [];
  for (let i = 0; i < count; i++) {
    const roll = nextRand(s);
    s = roll.seed;
    const totalW = Object.values(rarityWeights).reduce((a, b) => a + b, 0);
    let cursor = roll.value * totalW;
    let targetRarity: CardRarity = 'common';
    for (const rKey of ['common', 'uncommon', 'rare', 'mythic'] as CardRarity[]) {
      cursor -= rarityWeights[rKey];
      if (cursor <= 0) {
        targetRarity = rKey;
        break;
      }
    }

    let candidates = fallbackPool.filter((c) => c.rarity === targetRarity && !picked.includes(c.id));
    if (candidates.length === 0) {
      candidates = fallbackPool.filter((c) => !picked.includes(c.id));
    }
    const pickR = nextRand(s);
    s = pickR.seed;
    const chosen = candidates[Math.floor(pickR.value * candidates.length)] ?? CARDS[0];
    picked.push(chosen.id);
  }
  return { cards: picked, seed: s };
}

export function createNewGame(leaderId: string, difficultyId: DifficultyId, isEndless = false, initialSeed = Date.now()): GameState {
  const leader = LEADER_MAP[leaderId] ?? LEADERS[0];
  const diff = DIFFICULTIES[difficultyId] ?? DIFFICULTIES.traveler;
  const seed = initialSeed | 0;

  let { board, seed: s1 } = createInitialBoard(seed);
  if (leader.passive.kind === 'expand_start_extra') {
    board = expandBoardTiles(board, leader.passive.value).board;
  }

  // Place first two starting cards inside the 3x3 center of the 5x5 board
  let instanceCounter = 1;
  const firstCardId = leader.startingCards[0];
  const secondCardId = leader.startingCards[1];
  if (firstCardId && CARD_MAP[firstCardId]) {
    board[2][2].card = {
      instanceId: `c_${instanceCounter++}`,
      cardId: firstCardId,
      row: 2,
      col: 2,
      level: 1,
      placedRound: 0,
    };
  }
  if (secondCardId && CARD_MAP[secondCardId]) {
    board[2][3].card = {
      instanceId: `c_${instanceCounter++}`,
      cardId: secondCardId,
      row: 2,
      col: 3,
      level: 1,
      placedRound: 0,
    };
  }

  // Unlimited resource caps (value kept only for schema compatibility)
  const baseCaps: ResourceCaps = { gold: 999999, food: 999999, mana: 999999 };
  // Scarcer starting resources for more strategic economy & selling decisions
  const resources = clampResources(
    {
      gold: Math.round((leader.startingResources.gold + diff.startingGoldBonus) * 0.62),
      food: Math.round(leader.startingResources.food * 0.65),
      mana: Math.round(leader.startingResources.mana * 0.65),
    },
    baseCaps
  );

  const cityMaxHp = Math.max(28, diff.startingHp + leader.startingHpMod);
  const { enemy, seed: s2 } = buildEnemyForRound(1, difficultyId, s1);

  const initialPools: FactionId[] = Array.from(
    new Set<FactionId>([leader.faction, 'guardian', 'merchant', 'forge'])
  );

  const state: GameState = {
    version: GAME_VERSION,
    phase: 'playing',
    round: 1,
    act: 1,
    isEndless,
    difficulty: difficultyId,
    leaderId: leader.id,
    cityHp: cityMaxHp,
    cityMaxHp,
    resources,
    resourceCaps: baseCaps,
    board,
    unlockedCardsCount: board.flat().filter((c) => c.unlocked).length,
    draftHand: [],
    draftResolved: false,
    skippedThisRound: false,
    activeEnemy: enemy,
    nextEnemyDebuffAtk: 0,
    nextEnemyDebuffHp: 0,
    shieldBonus: 0,
    blessings: [],
    unlockedFactionPools: initialPools,
    ownedCardIds: [...leader.startingCards],
    usedOneShotIds: [],
    activeRules: [],
    pendingEvent: null,
    pendingRewards: [],
    lastBattle: null,
    lastEventResult: null,
    stats: {
      battlesWon: 0,
      bossesDefeated: 0,
      cardsPlaced: 2,
      spellsCast: 0,
      combosTriggeredMax: 0,
      totalDamageDealt: 0,
      totalGoldEarned: resources.gold,
      highestRound: 1,
      crossFactionCards: 0,
    },
    roundBonusUsed: false,
    instanceCounter,
    seed: s2,
    lastSavedAt: new Date().toISOString(),
    pendingUnlocks: [],
  };

  // Initial draft always includes the leader's 3rd starting card + 2 fresh cards
  const draft = drawDraftHand(state, 2);
  state.seed = draft.seed;
  const thirdStart = leader.startingCards[2];
  state.draftHand = thirdStart ? [thirdStart, ...draft.cards] : drawDraftHand(state, 3).cards;
  state.activeRules = collectActiveRules(state);
  return state;
}

export function placeCardFromDraft(
  state: GameState,
  draftIndex: number,
  row: number,
  col: number
): { state: GameState; error?: string; suggestion?: string; message?: string } {
  if (state.phase !== 'playing') {
    return { state, error: 'ไม่สามารถวางการ์ดได้ในขณะนี้' };
  }
  const cardId = state.draftHand[draftIndex];
  if (!cardId) {
    return { state, error: 'ไม่พบการ์ดใบนี้ในมือ' };
  }
  const card = CARD_MAP[cardId];
  if (!card) {
    return { state, error: 'ข้อมูลการ์ดไม่ถูกต้อง' };
  }

  const check = validatePlacement(state, cardId, row, col);
  if (!check.ok) {
    return { state, error: check.reason, suggestion: check.suggestion };
  }

  const caps = getEffectiveResourceCaps(state);
  const nextResources = clampResources(
    {
      gold: state.resources.gold - check.cost.gold,
      food: state.resources.food - check.cost.food,
      mana: state.resources.mana - check.cost.mana,
    },
    caps
  );

  let nextHp = Math.max(1, state.cityHp - check.hpCost);
  let nextBoard = state.board.map((r) => r.map((c) => ({ ...c })));
  let nextEnemy = { ...state.activeEnemy };
  let nextShieldBonus = state.shieldBonus;
  let nextEnemyDebuffAtk = state.nextEnemyDebuffAtk;
  const nextUsedOneShot = [...state.usedOneShotIds];
  let instanceCounter = state.instanceCounter;
  let cardsPlaced = state.stats.cardsPlaced;
  let spellsCast = state.stats.spellsCast;
  let nextSeed = state.seed;
  let message = `ใช้การ์ด ${card.name} สำเร็จ`;

  let nextRound = state.round;
  let nextAct = state.act;

  if (card.type === 'spell') {
    spellsCast += 1;
    if (card.isOneShot) nextUsedOneShot.push(card.id);
    if (card.effects.instantGold) nextResources.gold += card.effects.instantGold;
    if (card.effects.instantFood) nextResources.food += card.effects.instantFood;
    if (card.effects.instantMana) nextResources.mana += card.effects.instantMana;
    if (card.effects.instantHeal) nextHp = Math.min(state.cityMaxHp, nextHp + card.effects.instantHeal);
    if (card.effects.instantShield) nextShieldBonus += card.effects.instantShield;
    if (card.effects.enemyAtkDebuff) nextEnemyDebuffAtk += card.effects.enemyAtkDebuff;
    if (card.effects.instantDamageEnemy) {
      nextEnemy.hp = Math.max(1, nextEnemy.hp - card.effects.instantDamageEnemy);
      message += ` · สร้างดาเมจใส่ศัตรู ${card.effects.instantDamageEnemy}`;
    }
    if (card.effects.upgradeAllAtk || card.effects.upgradeAllDef) {
      for (const r of nextBoard) {
        for (const c of r) {
          if (c.card) c.card = { ...c.card, level: Math.min(MAX_BUILDING_LEVEL, c.card.level + 1) };
        }
      }
      message += ` · เสริมระดับการ์ดทุกใบบนกระดาน +1`;
    }
    if (card.effects.expandTiles) {
      const exp = expandBoardTiles(nextBoard, card.effects.expandTiles);
      nextBoard = exp.board;
      message += ` · ขยายกระดานเพิ่ม ${exp.expanded} ช่อง`;
    }

    // Special Effect #2: rewind_round_on_boss (rewind round -1 when round >= 2)
    if (card.effects.specialEffect === 'rewind_round_on_boss' && nextRound >= 2) {
      nextRound = nextRound - 1;
      nextAct = getActForRound(nextRound);
      const rebuilt = buildEnemyForRound(nextRound, state.difficulty, nextSeed, nextEnemyDebuffAtk, state.nextEnemyDebuffHp);
      nextEnemy = rebuilt.enemy;
      nextSeed = rebuilt.seed;
      message += ` · ย้อนเวลากลับสู่รอบที่ ${nextRound}!`;
    }

    // Special Effect #8: spell_chain_boost (gain gold +4 & shield +4 whenever a spell is cast)
    const chainCount = getPlacedCards(nextBoard).filter(
      (p) => p.def.effects.specialEffect === 'spell_chain_boost'
    ).length;
    if (chainCount > 0) {
      nextResources.gold += 4 * chainCount;
      nextShieldBonus += 4 * chainCount;
      message += ` · โซ่เวทสะท้อน (+${4 * chainCount} เหรียญ, +${4 * chainCount} โล่)`;
    }
  } else {
    cardsPlaced += 1;
    nextBoard[row][col].card = {
      instanceId: `c_${instanceCounter++}`,
      cardId: card.id,
      row,
      col,
      level: 1,
      placedRound: state.round,
    };
    if (card.effects.instantShield) nextShieldBonus += card.effects.instantShield;
    if (card.effects.expandTiles) {
      const exp = expandBoardTiles(nextBoard, card.effects.expandTiles);
      nextBoard = exp.board;
      message += ` · ขยายกระดานเพิ่ม ${exp.expanded} ช่อง`;
    }
    message = `วาง ${card.name} ที่ (${row + 1}, ${col + 1})`;
  }

  // Remove only the played card so other cards remain in hand!
  const remainingHand = state.draftHand
    .filter((_, idx) => idx !== draftIndex)
    .filter((id): id is string => Boolean(id));

  // Support tightened conditional draw/conjure cards (Effect #14: conjure_on_full_mana)
  if (card.effects.drawCards && card.effects.drawCards > 0) {
    const reqMana = card.effects.drawRequiresMana ?? 0;
    const reqBuildings = card.effects.drawRequiresBuildings ?? 0;
    const buildingCount = getPlacedCards(nextBoard).filter(
      (p) => getCardCategory(p.def) === 'building'
    ).length;

    const meetsMana = nextResources.mana >= reqMana;
    const meetsBuildings = buildingCount >= reqBuildings;

    if (meetsMana && meetsBuildings) {
      const space = Math.max(0, MAX_HAND_SIZE - remainingHand.length);
      const drawCount = Math.min(card.effects.drawCards, space);
      if (drawCount > 0) {
        const drawn = drawDraftHand(
          {
            round: nextRound,
            difficulty: state.difficulty,
            unlockedFactionPools: state.unlockedFactionPools,
            usedOneShotIds: nextUsedOneShot,
            seed: nextSeed,
          },
          drawCount
        );
        nextSeed = drawn.seed;
        remainingHand.push(...drawn.cards);
        message += ` · เสกการ์ดเข้ามือ +${drawn.cards.length} ใบ`;
      }
    } else if (card.effects.specialEffect === 'conjure_on_full_mana') {
      nextResources.mana += 4;
      message += ` · มานาไม่ถึงเกณฑ์ (${reqMana}) คืนมานา +4 แทนการเสกการ์ด`;
    } else if (!meetsBuildings) {
      message += ` · ต้องมีสิ่งก่อสร้าง ≥ ${reqBuildings} หลังจึงจะเสกการ์ดได้`;
    }
  }

  const leader = LEADER_MAP[state.leaderId];
  const crossInc = card.faction !== leader?.faction ? 1 : 0;

  const updated: GameState = {
    ...state,
    round: nextRound,
    act: nextAct,
    cityHp: nextHp,
    resources: clampResources(nextResources, caps),
    board: nextBoard,
    unlockedCardsCount: nextBoard.flat().filter((c) => c.unlocked).length,
    draftHand: remainingHand,
    draftResolved: remainingHand.length <= HAND_BATTLE_LIMIT,
    activeEnemy: nextEnemy,
    shieldBonus: nextShieldBonus,
    nextEnemyDebuffAtk,
    usedOneShotIds: nextUsedOneShot,
    ownedCardIds: state.ownedCardIds.includes(card.id)
      ? state.ownedCardIds
      : [...state.ownedCardIds, card.id],
    instanceCounter,
    seed: nextSeed,
    stats: {
      ...state.stats,
      cardsPlaced,
      spellsCast,
      crossFactionCards: state.stats.crossFactionCards + crossInc,
    },
    lastSavedAt: new Date().toISOString(),
  };
  updated.activeRules = collectActiveRules(updated);
  return { state: updated, message };
}

export function skipDraftForBonus(state: GameState): GameState {
  if (state.phase !== 'playing' || state.draftResolved) return state;
  const leader = LEADER_MAP[state.leaderId];
  const caps = getEffectiveResourceCaps(state);
  const manaBonus = leader?.passive.kind === 'spell_cost_discount' ? 4 : 1;
  const nextRes = clampResources(
    {
      gold: state.resources.gold + 4,
      food: state.resources.food + 3,
      mana: state.resources.mana + manaBonus,
    },
    caps
  );
  return {
    ...state,
    resources: nextRes,
    draftResolved: true,
    skippedThisRound: true,
    stats: {
      ...state.stats,
      totalGoldEarned: state.stats.totalGoldEarned + 4,
    },
    lastSavedAt: new Date().toISOString(),
  };
}

export function resolveBattle(state: GameState): { state: GameState; summary: BattleSummary } {
  const snapshot = computeKingdomSnapshot(state);
  const enemyDef = ENEMY_MAP[state.activeEnemy.enemyId];
  const diff = DIFFICULTIES[state.difficulty];
  const steps: BattleStep[] = [];

  let playerHp = state.cityHp;
  let playerShield = snapshot.startShield;
  let playerAtk = snapshot.totalAtk;
  let playerDef = snapshot.totalDef;
  let playerPierce = snapshot.armorPierce;

  let enemyHp = state.activeEnemy.hp;
  let enemyAtk = Math.max(2, state.activeEnemy.atk - snapshot.enemyAtkDebuff);
  let enemyArmor = state.activeEnemy.def;
  let enemyShield = 0;

  let goldLost = 0;
  let foodLost = 0;
  let totalDamageDealt = 0;
  let damageToCity = 0;

  // Opening effects
  steps.push({
    turn: 0,
    actor: 'system',
    title: 'เปิดฉากการรบ',
    detail: `กองทัพคุณ (ATK ${playerAtk} · DEF ${playerDef} · โล่ ${playerShield}) ปะทะ ${enemyDef.name} (HP ${enemyHp} · ATK ${enemyAtk} · DEF ${enemyArmor})`,
    playerHpAfter: playerHp,
    enemyHpAfter: enemyHp,
    playerShieldAfter: playerShield,
    enemyShieldAfter: enemyShield,
    tag: 'rule',
  });

  if (snapshot.activeCombos.length > 0) {
    const comboSummary = snapshot.activeCombos
      .slice(0, 5)
      .map((c) => `${c.label} (${c.detail})`)
      .join(' · ');
    steps.push({
      turn: 0,
      actor: 'player',
      title: `คอมโบอาณาจักรทำงาน (${snapshot.activeCombos.length} รายการ)`,
      detail: comboSummary,
      playerHpAfter: playerHp,
      enemyHpAfter: enemyHp,
      playerShieldAfter: playerShield,
      enemyShieldAfter: enemyShield,
      tag: 'combo',
    });
  }

  // Enemy start-of-battle specials
  if (enemyDef.specialMechanic === 'boss_iron_wall') {
    enemyShield += 20;
    steps.push({
      turn: 0,
      actor: 'enemy',
      title: `${enemyDef.specialName}`,
      detail: `${enemyDef.name} สร้างโล่เหล็กหลอม 20 หน่วยตั้งแต่เริ่มศึก`,
      playerHpAfter: playerHp,
      enemyHpAfter: enemyHp,
      playerShieldAfter: playerShield,
      enemyShieldAfter: enemyShield,
      tag: 'boss',
    });
  } else if (enemyDef.specialMechanic === 'shield_start' || enemyDef.specialMechanic === 'burn_food') {
    enemyShield += enemyDef.specialMechanic === 'shield_start' ? 20 : 16;
    steps.push({
      turn: 0,
      actor: 'enemy',
      title: `${enemyDef.specialName}`,
      detail: `${enemyDef.name} ตั้งแนวป้องกันด้วยโล่ ${enemyShield} หน่วย`,
      playerHpAfter: playerHp,
      enemyHpAfter: enemyHp,
      playerShieldAfter: playerShield,
      enemyShieldAfter: enemyShield,
      tag: 'special',
    });
  } else if (enemyDef.specialMechanic === 'boss_void_eclipse') {
    enemyShield += 26;
    steps.push({
      turn: 0,
      actor: 'enemy',
      title: `${enemyDef.specialName}`,
      detail: `${enemyDef.name} คลุมสนามรบด้วยเกราะคราส 26 หน่วย`,
      playerHpAfter: playerHp,
      enemyHpAfter: enemyHp,
      playerShieldAfter: playerShield,
      enemyShieldAfter: enemyShield,
      tag: 'boss',
    });
  } else if (enemyDef.specialMechanic === 'curse_weakest') {
    playerAtk = Math.max(4, playerAtk - 3);
    steps.push({
      turn: 0,
      actor: 'enemy',
      title: 'สาปสนธยา',
      detail: `${enemyDef.name} ลด ATK กองทัพคุณลง 3 หน่วย (เหลือ ${playerAtk})`,
      playerHpAfter: playerHp,
      enemyHpAfter: enemyHp,
      playerShieldAfter: playerShield,
      enemyShieldAfter: enemyShield,
      tag: 'special',
    });
  }

  const placedCards = getPlacedCards(state.board);
  const hasThorns = placedCards.some((p) => p.def.effects.specialEffect === 'fortress_thorns');
  const hasVampiric = placedCards.some((p) => p.def.effects.specialEffect === 'vampiric_strikes');
  const hasFirstCrit = placedCards.some((p) => p.def.effects.specialEffect === 'first_strike_crit');
  const hasBounty = placedCards.some((p) => p.def.effects.specialEffect === 'bounty_hunter');
  const hasPhoenix = placedCards.some((p) => p.def.effects.specialEffect === 'phoenix_bastion');
  const chronoCell = placedCards.find((p) => p.def.effects.specialEffect === 'rewind_on_defeat');
  let phoenixTriggered = false;

  let turn = 1;
  const maxTurns = 18;
  while (turn <= maxTurns && playerHp > 0 && enemyHp > 0) {
    // Player attack (Effect #12: first_strike_crit)
    const isCrit = hasFirstCrit && turn === 1;
    const effPierce = isCrit ? Math.round(playerPierce + enemyArmor * 0.5) : playerPierce;
    const effEnemyDef = Math.max(0, enemyArmor - effPierce);
    const basePDmg = Math.max(2, playerAtk - effEnemyDef);
    const rawPDmg = isCrit ? basePDmg * 2 : basePDmg;
    let remainingDmg = rawPDmg;
    let absorbedByEnemyShield = 0;
    if (enemyShield > 0) {
      absorbedByEnemyShield = Math.min(enemyShield, remainingDmg);
      enemyShield -= absorbedByEnemyShield;
      remainingDmg -= absorbedByEnemyShield;
    }
    enemyHp = Math.max(0, enemyHp - remainingDmg);
    totalDamageDealt += rawPDmg;

    steps.push({
      turn,
      actor: 'player',
      title: isCrit
        ? `เทิร์น ${turn}: จู่โจมเปิดฉาก 2×!`
        : `เทิร์น ${turn}: กองทัพคุณบุกโจมตี`,
      detail: `พลัง ${playerAtk} − เกราะศัตรู ${effEnemyDef}${effPierce > 0 ? ` (ทะลุ ${effPierce})` : ''}${isCrit ? ' ×2' : ''} = ${rawPDmg} ดาเมจ${
        absorbedByEnemyShield > 0 ? ` (โล่ดูด ${absorbedByEnemyShield})` : ''
      }`,
      damageToEnemy: rawPDmg,
      playerHpAfter: playerHp,
      enemyHpAfter: enemyHp,
      playerShieldAfter: playerShield,
      enemyShieldAfter: enemyShield,
      tag: isCrit ? 'special' : undefined,
    });

    // Special Effect #11: vampiric_strikes (heal 20% of damage dealt, capped +8 HP)
    if (hasVampiric && rawPDmg > 0 && playerHp < state.cityMaxHp) {
      const vh = Math.min(8, Math.max(1, Math.round(rawPDmg * 0.2)), state.cityMaxHp - playerHp);
      if (vh > 0) {
        playerHp += vh;
        steps.push({
          turn,
          actor: 'player',
          title: 'ศาสตราดูดโลหิต',
          detail: `ดูดพลังชีวิตจากดาเมจฟื้นเมือง +${vh} HP`,
          healPlayer: vh,
          playerHpAfter: playerHp,
          enemyHpAfter: enemyHp,
          playerShieldAfter: playerShield,
          enemyShieldAfter: enemyShield,
          tag: 'special',
        });
      }
    }

    if (enemyHp <= 0) {
      steps.push({
        turn,
        actor: 'system',
        title: `ชัยชนะ! ${enemyDef.name} พ่ายแพ้`,
        detail: `กองทัพคุณทะลวงแนวรบศัตรูสำเร็จใน ${turn} เทิร์น`,
        playerHpAfter: playerHp,
        enemyHpAfter: 0,
        playerShieldAfter: playerShield,
        enemyShieldAfter: enemyShield,
        tag: 'ko',
      });
      break;
    }

    // Player heal per turn
    if (snapshot.healPerTurn > 0 && playerHp < state.cityMaxHp) {
      const h = Math.min(state.cityMaxHp - playerHp, snapshot.healPerTurn);
      playerHp += h;
      steps.push({
        turn,
        actor: 'player',
        title: 'ฟื้นฟูระหว่างรบ',
        detail: `สิ่งปลูกสร้างและพรแห่งอาณาจักรรักษาเมือง +${h} HP`,
        healPlayer: h,
        playerHpAfter: playerHp,
        enemyHpAfter: enemyHp,
        playerShieldAfter: playerShield,
        enemyShieldAfter: enemyShield,
        tag: 'terrain',
      });
    }

    // Enemy periodic specials
    if (enemyDef.specialMechanic === 'summon_reinforce' && turn % 2 === 0) {
      enemyShield += 8;
      enemyHp = Math.min(state.activeEnemy.maxHp, enemyHp + 4);
      steps.push({
        turn,
        actor: 'enemy',
        title: 'ระดมพลสำรอง',
        detail: `${enemyDef.name} เสริมโล่ +8 และรักษาตัวเอง +4 HP`,
        healEnemy: 4,
        playerHpAfter: playerHp,
        enemyHpAfter: enemyHp,
        playerShieldAfter: playerShield,
        enemyShieldAfter: enemyShield,
        tag: 'special',
      });
    }
    if (enemyDef.specialMechanic === 'escalate_turn') {
      enemyAtk += 2;
      steps.push({
        turn,
        actor: 'enemy',
        title: enemyDef.specialName,
        detail: `ศึกยืดเยื้อ! ATK ศัตรูเพิ่ม +2 (เป็น ${enemyAtk})`,
        playerHpAfter: playerHp,
        enemyHpAfter: enemyHp,
        playerShieldAfter: playerShield,
        enemyShieldAfter: enemyShield,
        tag: 'special',
      });
    }
    if (enemyDef.specialMechanic === 'boss_iron_wall' && turn % 3 === 0) {
      enemyAtk += 4;
      steps.push({
        turn,
        actor: 'enemy',
        title: 'เตาหลอมเร่งความร้อน',
        detail: `บอสเพิ่มพลังโจมตี +4 (เป็น ${enemyAtk})`,
        playerHpAfter: playerHp,
        enemyHpAfter: enemyHp,
        playerShieldAfter: playerShield,
        enemyShieldAfter: enemyShield,
        tag: 'boss',
      });
    }
    if (enemyDef.specialMechanic === 'boss_void_eclipse' && turn % 2 === 0) {
      enemyAtk += 3;
      steps.push({
        turn,
        actor: 'enemy',
        title: 'เงาคราสทวีความรุนแรง',
        detail: `จักรพรรดิเพิ่ม ATK +3 (เป็น ${enemyAtk})`,
        playerHpAfter: playerHp,
        enemyHpAfter: enemyHp,
        playerShieldAfter: playerShield,
        enemyShieldAfter: enemyShield,
        tag: 'boss',
      });
    }

    // Enemy attack
    const enemyPierce =
      enemyDef.specialMechanic === 'pierce_armor'
        ? 3
        : enemyDef.specialMechanic === 'boss_tempest_barrage' || enemyDef.specialMechanic === 'boss_void_eclipse'
          ? 4
          : 0;
    const effPlayerDef = Math.max(0, playerDef - enemyPierce);
    const tempestBonus = enemyDef.specialMechanic === 'boss_tempest_barrage' && turn % 2 === 0 ? 6 : 0;
    const rawEDmg = Math.max(2, enemyAtk + tempestBonus - effPlayerDef);
    let eRem = rawEDmg;
    let absorbedByPlayerShield = 0;
    if (playerShield > 0) {
      absorbedByPlayerShield = Math.min(playerShield, eRem);
      playerShield -= absorbedByPlayerShield;
      eRem -= absorbedByPlayerShield;
    }
    playerHp = Math.max(0, playerHp - eRem);
    damageToCity += eRem;

    steps.push({
      turn,
      actor: 'enemy',
      title: `เทิร์น ${turn}: ${enemyDef.name} โจมตีสวน`,
      detail: `พลัง ${enemyAtk}${tempestBonus ? ` + สายฟ้า ${tempestBonus}` : ''} − เกราะคุณ ${effPlayerDef}${
        enemyPierce ? ` (ทะลุ ${enemyPierce})` : ''
      } = ${rawEDmg} ดาเมจ${absorbedByPlayerShield > 0 ? ` (โล่รับ ${absorbedByPlayerShield})` : ''} · เข้าเมือง ${eRem}`,
      damageToPlayer: eRem,
      playerHpAfter: playerHp,
      enemyHpAfter: enemyHp,
      playerShieldAfter: playerShield,
      enemyShieldAfter: enemyShield,
      tag: tempestBonus > 0 ? 'boss' : undefined,
    });

    // Special Effect #10: fortress_thorns (reflect 30% total DEF as true damage back)
    if (hasThorns && playerDef > 0 && enemyHp > 0) {
      const thornDmg = Math.max(1, Math.round(playerDef * 0.3));
      enemyHp = Math.max(0, enemyHp - thornDmg);
      totalDamageDealt += thornDmg;
      steps.push({
        turn,
        actor: 'player',
        title: 'หนามป้อมปราการสะท้อน',
        detail: `สะท้อนดาเมจกลับใส่ ${enemyDef.name} ${thornDmg} หน่วย (30% ของ DEF ${playerDef})`,
        damageToEnemy: thornDmg,
        playerHpAfter: playerHp,
        enemyHpAfter: enemyHp,
        playerShieldAfter: playerShield,
        enemyShieldAfter: enemyShield,
        tag: 'special',
      });
      if (enemyHp <= 0) {
        steps.push({
          turn,
          actor: 'system',
          title: `ชัยชนะ! ${enemyDef.name} พ่ายแพ้จากหนามป้อม`,
          detail: `ศัตรูถูกสะท้อนดาเมจจนล้มลงในเทิร์นที่ ${turn}`,
          playerHpAfter: playerHp,
          enemyHpAfter: 0,
          playerShieldAfter: playerShield,
          enemyShieldAfter: enemyShield,
          tag: 'ko',
        });
        break;
      }
    }

    // Special Effect #15: phoenix_bastion (first time HP drops below 25%, heal 18 HP + shield 15)
    if (hasPhoenix && !phoenixTriggered && playerHp > 0 && playerHp < state.cityMaxHp * 0.25) {
      phoenixTriggered = true;
      playerHp = Math.min(state.cityMaxHp, playerHp + 18);
      playerShield += 15;
      steps.push({
        turn,
        actor: 'player',
        title: 'ปราการฟีนิกซ์ตื่นขึ้น!',
        detail: 'HP ต่ำกว่า 25% — ฟื้นฟู +18 HP และสร้างโล่เพลิง +15 ทันที',
        healPlayer: 18,
        playerHpAfter: playerHp,
        enemyHpAfter: enemyHp,
        playerShieldAfter: playerShield,
        enemyShieldAfter: enemyShield,
        tag: 'rule',
      });
    }

    // On-hit enemy specials
    if (eRem > 0) {
      if (enemyDef.specialMechanic === 'burn_gold' || enemyDef.specialMechanic === 'shield_start') {
        const steal = enemyDef.specialMechanic === 'shield_start' ? 4 : 3;
        goldLost += steal;
        steps.push({
          turn,
          actor: 'enemy',
          title: 'ปล้นคลังเมือง',
          detail: `ศัตรูขโมยเหรียญของคุณ ${steal} หน่วย`,
          playerHpAfter: playerHp,
          enemyHpAfter: enemyHp,
          playerShieldAfter: playerShield,
          enemyShieldAfter: enemyShield,
          tag: 'resource',
        });
      }
      if (enemyDef.specialMechanic === 'burn_food') {
        foodLost += 3;
        steps.push({
          turn,
          actor: 'enemy',
          title: 'ปล้นยุ้งฉาง',
          detail: 'ศัตรูยึดเสบียงของคุณ 3 หน่วย',
          playerHpAfter: playerHp,
          enemyHpAfter: enemyHp,
          playerShieldAfter: playerShield,
          enemyShieldAfter: enemyShield,
          tag: 'resource',
        });
      }
      if (enemyDef.specialMechanic === 'drain_heal' || enemyDef.specialMechanic === 'curse_weakest') {
        enemyHp = Math.min(state.activeEnemy.maxHp, enemyHp + 3);
        steps.push({
          turn,
          actor: 'enemy',
          title: 'ดูดพลังชีวิต',
          detail: `${enemyDef.name} ฟื้นฟูตัวเอง +3 HP`,
          healEnemy: 3,
          playerHpAfter: playerHp,
          enemyHpAfter: enemyHp,
          playerShieldAfter: playerShield,
          enemyShieldAfter: enemyShield,
          tag: 'special',
        });
      }
      if (enemyDef.specialMechanic === 'boss_void_eclipse') {
        enemyHp = Math.min(state.activeEnemy.maxHp, enemyHp + 5);
        steps.push({
          turn,
          actor: 'enemy',
          title: 'กลืนกินแสง',
          detail: `จักรพรรดิฟื้นฟูตัวเอง +5 HP`,
          healEnemy: 5,
          playerHpAfter: playerHp,
          enemyHpAfter: enemyHp,
          playerShieldAfter: playerShield,
          enemyShieldAfter: enemyShield,
          tag: 'boss',
        });
      }
    }

    if (playerHp <= 0) {
      steps.push({
        turn,
        actor: 'system',
        title: 'กำแพงเมืองแตกพ่าย!',
        detail: `${enemyDef.name} ตีฝ่าแนวป้องกันสำเร็จในเทิร์นที่ ${turn}`,
        playerHpAfter: 0,
        enemyHpAfter: enemyHp,
        playerShieldAfter: playerShield,
        enemyShieldAfter: enemyShield,
        tag: 'ko',
      });
      break;
    }

    turn++;
  }

  let won = enemyHp <= 0 || (playerHp > 0 && turn > maxTurns && enemyHp <= playerHp);
  let rewound = false;
  let rewindNote: string | undefined;
  let nextBoardAfterBattle = state.board;

  // Special Effect #1: rewind_on_defeat (consume chrono seal to rewind time instead of losing!)
  if (!won && chronoCell) {
    rewound = true;
    goldLost = 0;
    foodLost = 0;
    playerHp = Math.max(12, Math.round(state.cityMaxHp * 0.45));
    rewindNote = 'ตราผนึกย้อนกาลสลายตัว! ย้อนเวลากลับก่อนพ่ายแพ้ ฟื้นฟู HP 45% และยกเลิกการเสียทรัพยากร';
    nextBoardAfterBattle = state.board.map((r) =>
      r.map((c) =>
        c.row === chronoCell.cell.row && c.col === chronoCell.cell.col ? { ...c, card: null } : c
      )
    );
    steps.push({
      turn,
      actor: 'system',
      title: 'ย้อนกาลสำเร็จ!',
      detail: rewindNote,
      playerHpAfter: playerHp,
      enemyHpAfter: enemyHp,
      playerShieldAfter: playerShield,
      enemyShieldAfter: enemyShield,
      tag: 'rule',
    });
  }

  // Scarcer battle victory rewards + Special Effect #13: bounty_hunter
  let rewardGold = won
    ? Math.round((6 + state.round * 1.0 + (enemyDef.isBoss ? 16 : 0)) * diff.rewardGoldMult)
    : 0;
  let rewardFood = won ? Math.round(4 + state.round * 0.45 + (enemyDef.isBoss ? 8 : 0)) : 0;
  let rewardMana = won ? Math.round(2 + state.round * 0.35 + (enemyDef.isBoss ? 7 : 0)) : 0;

  if (won && hasBounty) {
    rewardGold += 8;
    rewardFood += 3;
    if (turn <= 3) rewardMana += 5;
  }

  const caps = getEffectiveResourceCaps(state);
  const nextResources = clampResources(
    {
      gold: state.resources.gold - goldLost + rewardGold + (won ? snapshot.income.gold : 0),
      food: state.resources.food - foodLost + rewardFood + (won ? snapshot.income.food : 0),
      mana: state.resources.mana + rewardMana + (won ? snapshot.income.mana : 0),
    },
    caps
  );

  // Unlock enemy faction pool upon victory!
  const nextPools = won && !state.unlockedFactionPools.includes(enemyDef.faction)
    ? [...state.unlockedFactionPools, enemyDef.faction]
    : state.unlockedFactionPools;

  const summary: BattleSummary = {
    round: state.round,
    enemyId: enemyDef.id,
    enemyName: enemyDef.name,
    enemyIsBoss: enemyDef.isBoss,
    won,
    steps,
    playerStartPower: {
      atk: snapshot.totalAtk,
      def: snapshot.totalDef,
      shield: snapshot.startShield,
      healPerTurn: snapshot.healPerTurn,
      pierce: snapshot.armorPierce,
      activeCombos: snapshot.activeCombos,
    },
    enemyStartPower: {
      hp: state.activeEnemy.maxHp,
      atk: state.activeEnemy.atk,
      def: state.activeEnemy.def,
      specialName: enemyDef.specialName,
    },
    damageTakenToCity: damageToCity,
    totalDamageDealt,
    rewardsEarned: {
      gold: rewardGold + (won ? snapshot.income.gold : 0),
      food: rewardFood + (won ? snapshot.income.food : 0),
      mana: rewardMana + (won ? snapshot.income.mana : 0),
    },
    resourceLost: { gold: goldLost, food: foodLost, mana: 0 },
    turnsTaken: Math.min(turn, maxTurns),
    rewound,
    rewindNote,
  };

  const nextStats = {
    ...state.stats,
    battlesWon: state.stats.battlesWon + (won ? 1 : 0),
    bossesDefeated: state.stats.bossesDefeated + (won && enemyDef.isBoss ? 1 : 0),
    combosTriggeredMax: Math.max(state.stats.combosTriggeredMax, snapshot.activeCombos.length),
    totalDamageDealt: state.stats.totalDamageDealt + totalDamageDealt,
    totalGoldEarned: state.stats.totalGoldEarned + (won ? rewardGold + snapshot.income.gold : 0),
    highestRound: Math.max(state.stats.highestRound, state.round),
  };

  const updated: GameState = {
    ...state,
    phase: 'battle',
    board: nextBoardAfterBattle,
    cityHp: Math.max(0, playerHp),
    resources: nextResources,
    unlockedFactionPools: nextPools,
    lastBattle: summary,
    stats: nextStats,
    lastSavedAt: new Date().toISOString(),
  };

  return { state: updated, summary };
}

export function generateRewardOptions(state: GameState): { rewards: RewardOption[]; seed: number } {
  let s = state.seed;
  const enemyDef = ENEMY_MAP[state.lastBattle?.enemyId ?? state.activeEnemy.enemyId];
  const factionPool = CARDS.filter(
    (c) =>
      (c.faction === enemyDef?.faction || state.unlockedFactionPools.includes(c.faction)) &&
      !(c.isOneShot && state.usedOneShotIds.includes(c.id))
  );
  const r1 = nextRand(s);
  s = r1.seed;
  const card = factionPool[Math.floor(r1.value * factionPool.length)] ?? CARDS[0];
  const hasLockedTiles = state.board.some((row) => row.some((c) => !c.unlocked));

  const rewards: RewardOption[] = [
    {
      id: 'rew_res',
      kind: 'resources',
      title: 'คลังเสบียงศึก',
      subtitle: 'รับเหรียญ +12, เสบียง +8, มานา +6',
      resources: { gold: 12, food: 8, mana: 6 },
    },
    {
      id: 'rew_heal',
      kind: 'heal',
      title: 'ซ่อมแซมและฟื้นฟูเมือง',
      subtitle: 'ฟื้นฟูพลังชีวิตเมือง +14 และโล่ศึกหน้า +6',
      healAmount: 14,
    },
  ];

  // Make bonus card rewards rarer (only offered on even rounds or bosses, not every round!)
  if (state.round % 2 === 0 || enemyDef?.isBoss) {
    rewards.unshift({
      id: 'rew_card',
      kind: 'card',
      title: `รับการ์ดข้ามฝ่าย: ${card.name}`,
      subtitle: `${card.description}`,
      cardId: card.id,
    });
  } else {
    rewards.push({
      id: 'rew_res_mana',
      kind: 'resources',
      title: 'คลังผลึกมานาโบราณ',
      subtitle: 'รับมานา +9 และเหรียญ +6',
      resources: { gold: 6, food: 0, mana: 9 },
    });
  }

  if (hasLockedTiles && (state.round % 3 === 0 || enemyDef?.isBoss)) {
    rewards.push({
      id: 'rew_expand',
      kind: 'expand',
      title: 'ขยายพรมแดนอาณาจักร',
      subtitle: 'ปลดล็อกช่องบนกระดาน 5×5 เพิ่ม +2 ช่อง',
      expandTiles: 2,
    });
  } else {
    rewards.push({
      id: 'rew_upgrade',
      kind: 'upgrade',
      title: 'อัปเกรดกองกำลัง',
      subtitle: 'สุ่มเพิ่มเลเวลการ์ดบนกระดาน 1 ใบ (+ATK/DEF/รายได้)',
    });
  }

  return { rewards, seed: s };
}

export function advanceAfterBattle(state: GameState): GameState {
  if (!state.lastBattle) return state;
  // If Chrono Seal rewound defeat, return to playing phase at same round!
  if (!state.lastBattle.won && state.lastBattle.rewound) {
    return {
      ...state,
      phase: 'playing',
      draftResolved: state.draftHand.filter(Boolean).length <= HAND_BATTLE_LIMIT,
      lastSavedAt: new Date().toISOString(),
    };
  }
  if (!state.lastBattle.won) {
    return { ...state, phase: 'defeat', lastSavedAt: new Date().toISOString() };
  }
  if (!state.isEndless && state.round >= CAMPAIGN_ROUNDS) {
    return { ...state, phase: 'victory', lastSavedAt: new Date().toISOString() };
  }
  const { rewards, seed } = generateRewardOptions(state);
  return {
    ...state,
    phase: 'reward',
    pendingRewards: rewards,
    seed,
    lastSavedAt: new Date().toISOString(),
  };
}

export function claimRewardAndProceed(state: GameState, rewardId: string): GameState {
  const rew = state.pendingRewards.find((r) => r.id === rewardId) ?? state.pendingRewards[0];
  if (!rew) return proceedToNextRound(state);

  const caps = getEffectiveResourceCaps(state);
  let nextBoard = state.board.map((r) => r.map((c) => ({ ...c })));
  let nextRes = { ...state.resources };
  let nextHp = state.cityHp;
  let nextShieldBonus = 0; // Reset per-round event shield bonus after battle
  let nextOwned = [...state.ownedCardIds];
  let seed = state.seed;
  let forcedCardInDraft: string | undefined;

  if (rew.kind === 'resources' && rew.resources) {
    nextRes = clampResources(
      {
        gold: nextRes.gold + (rew.resources.gold ?? 0),
        food: nextRes.food + (rew.resources.food ?? 0),
        mana: nextRes.mana + (rew.resources.mana ?? 0),
      },
      caps
    );
  } else if (rew.kind === 'heal') {
    nextHp = Math.min(state.cityMaxHp, nextHp + (rew.healAmount ?? 14));
    nextShieldBonus = 6;
  } else if (rew.kind === 'expand') {
    nextBoard = expandBoardTiles(nextBoard, rew.expandTiles ?? 2).board;
  } else if (rew.kind === 'upgrade') {
    const placed = getPlacedCards(nextBoard);
    if (placed.length > 0) {
      const r = nextRand(seed);
      seed = r.seed;
      const target = placed[Math.floor(r.value * placed.length)];
      const cell = nextBoard[target.cell.row][target.cell.col];
      if (cell.card) cell.card = { ...cell.card, level: cell.card.level + 1 };
    }
  } else if (rew.kind === 'card' && rew.cardId) {
    forcedCardInDraft = rew.cardId;
    if (!nextOwned.includes(rew.cardId)) nextOwned.push(rew.cardId);
  }

  const intermediate: GameState = {
    ...state,
    board: nextBoard,
    unlockedCardsCount: nextBoard.flat().filter((c) => c.unlocked).length,
    resources: nextRes,
    cityHp: nextHp,
    shieldBonus: nextShieldBonus,
    nextEnemyDebuffAtk: 0,
    nextEnemyDebuffHp: 0,
    ownedCardIds: nextOwned,
    pendingRewards: [],
    seed,
  };

  return proceedToNextRound(intermediate, forcedCardInDraft);
}

export function pickMilestoneEventForRound(round: number, seed: number): { event: GameEventDef | null; seed: number } {
  if (round === 8) return { event: PREBOSS_EVENTS[1], seed };
  if (round === 16) return { event: PREBOSS_EVENTS[2], seed };
  if (round === 24) return { event: PREBOSS_EVENTS[3], seed };
  if (round === 5) return { event: BLESSING_EVENTS[0], seed };
  if (round === 13) return { event: BLESSING_EVENTS[1], seed };
  if (round === 20) return { event: BLESSING_EVENTS[2], seed };
  if (round === 3 || round === 7 || round === 10 || round === 14 || round === 18 || round === 22) {
    const r = nextRand(seed);
    const evt = RANDOM_EVENTS[Math.floor(r.value * RANDOM_EVENTS.length)];
    return { event: evt, seed: r.seed };
  }
  return { event: null, seed };
}

export function proceedToNextRound(state: GameState, forcedCardId?: string): GameState {
  const nextRound = state.round + 1;
  const nextAct = getActForRound(nextRound);
  const { enemy, seed: s1 } = buildEnemyForRound(nextRound, state.difficulty, state.seed);
  const { event, seed: s2 } = pickMilestoneEventForRound(nextRound, s1);

  // Keep remaining cards in hand and draw 3 fresh cards onto the hand!
  const keptHand = state.draftHand.filter((id): id is string => Boolean(id));
  const newCardsTarget = Math.min(3, Math.max(1, MAX_HAND_SIZE - keptHand.length));
  const drawCount = forcedCardId ? Math.max(0, newCardsTarget - 1) : newCardsTarget;
  const draft = drawDraftHand({ ...state, round: nextRound, seed: s2 }, drawCount);
  const newCards = forcedCardId ? [forcedCardId, ...draft.cards] : draft.cards;
  const draftHand = [...keptHand, ...newCards].slice(0, MAX_HAND_SIZE);

  // Automatic small board expansion on Act transitions
  let nextBoard = state.board;
  if (nextRound === 9 || nextRound === 17) {
    nextBoard = expandBoardTiles(nextBoard, 2).board;
  }

  const nextState: GameState = {
    ...state,
    phase: event ? 'event' : 'playing',
    round: nextRound,
    act: nextAct,
    board: nextBoard,
    unlockedCardsCount: nextBoard.flat().filter((c) => c.unlocked).length,
    draftHand,
    draftResolved: draftHand.length <= HAND_BATTLE_LIMIT,
    skippedThisRound: false,
    activeEnemy: enemy,
    pendingEvent: event,
    lastEventResult: null,
    stats: {
      ...state.stats,
      highestRound: Math.max(state.stats.highestRound, nextRound),
    },
    seed: draft.seed,
    lastSavedAt: new Date().toISOString(),
  };
  nextState.activeRules = collectActiveRules(nextState);
  return nextState;
}

export function applyEventChoice(state: GameState, choiceId: string): { state: GameState; error?: string; resultText?: string } {
  const event = state.pendingEvent;
  if (!event) return { state, error: 'ไม่มีเหตุการณ์ที่รอตัดสินใจ' };
  const choice: EventChoice | undefined = event.choices.find((c) => c.id === choiceId);
  if (!choice) return { state, error: 'ไม่พบตัวเลือกนี้' };

  // Validate resource/hp costs
  if (choice.costCheck) {
    if (choice.costCheck.gold && state.resources.gold < choice.costCheck.gold) {
      return { state, error: `เหรียญไม่พอ (ต้องใช้ ${choice.costCheck.gold})` };
    }
    if (choice.costCheck.food && state.resources.food < choice.costCheck.food) {
      return { state, error: `เสบียงไม่พอ (ต้องใช้ ${choice.costCheck.food})` };
    }
    if (choice.costCheck.mana && state.resources.mana < choice.costCheck.mana) {
      return { state, error: `มานาไม่พอ (ต้องใช้ ${choice.costCheck.mana})` };
    }
    if (choice.costCheck.hp && state.cityHp <= choice.costCheck.hp) {
      return { state, error: `พลังชีวิตเมืองไม่พอสำหรับทางเลือกนี้ (ต้องมากกว่า ${choice.costCheck.hp} HP)` };
    }
  }

  const ef = choice.effect;
  let nextCaps = { ...state.resourceCaps };
  if (ef.capBonus) {
    nextCaps = {
      gold: nextCaps.gold + ef.capBonus,
      food: nextCaps.food + ef.capBonus,
      mana: nextCaps.mana + ef.capBonus,
    };
  }
  const effCaps = getEffectiveResourceCaps({ ...state, resourceCaps: nextCaps });
  const nextRes = clampResources(
    {
      gold: state.resources.gold + (ef.gold ?? 0),
      food: state.resources.food + (ef.food ?? 0),
      mana: state.resources.mana + (ef.mana ?? 0),
    },
    effCaps
  );
  const nextMaxHp = Math.max(20, state.cityMaxHp + (ef.maxHp ?? 0));
  const nextHp = Math.max(1, Math.min(nextMaxHp, state.cityHp + (ef.hp ?? 0)));
  let nextBoard = state.board.map((r) => r.map((c) => ({ ...c })));
  let seed = state.seed;
  let draftHand = [...state.draftHand];
  let ownedCardIds = [...state.ownedCardIds];
  const nextBlessings = ef.blessing && !state.blessings.includes(ef.blessing) ? [...state.blessings, ef.blessing] : [...state.blessings];

  if (ef.expandTiles) {
    nextBoard = expandBoardTiles(nextBoard, ef.expandTiles).board;
  }
  if (ef.upgradeRandomCard) {
    const placed = getPlacedCards(nextBoard);
    if (placed.length > 0) {
      const r = nextRand(seed);
      seed = r.seed;
      const t = placed[Math.floor(r.value * placed.length)];
      const cell = nextBoard[t.cell.row][t.cell.col];
      if (cell.card) cell.card = { ...cell.card, level: cell.card.level + 1 };
    }
  }
  if (ef.grantRareCard || ef.grantRandomFactionCard) {
    // Tighten non-round-win card drops: only grant if hand has space (don't overwrite existing cards!)
    const activeHand = draftHand.filter((id): id is string => Boolean(id));
    if (activeHand.length < MAX_HAND_SIZE) {
      const pool = CARDS.filter((c) =>
        ef.grantRareCard ? c.rarity === 'rare' || c.rarity === 'mythic' : c.rarity === 'uncommon' || c.rarity === 'rare'
      );
      const r = nextRand(seed);
      seed = r.seed;
      const card = pool[Math.floor(r.value * pool.length)] ?? CARDS[0];
      if (!ownedCardIds.includes(card.id)) ownedCardIds.push(card.id);
      draftHand = [...activeHand, card.id];
    }
  }

  let nextEnemy = { ...state.activeEnemy };
  const nextDebuffAtk = state.nextEnemyDebuffAtk + (ef.nextEnemyDebuffAtk ?? 0);
  const nextDebuffHp = state.nextEnemyDebuffHp + (ef.nextEnemyDebuffHp ?? 0);
  if (ef.nextEnemyDebuffHp || ef.nextEnemyDebuffAtk) {
    const rebuilt = buildEnemyForRound(state.round, state.difficulty, seed, nextDebuffAtk, nextDebuffHp);
    nextEnemy = rebuilt.enemy;
    seed = rebuilt.seed;
  }

  const nextState: GameState = {
    ...state,
    phase: 'playing',
    cityMaxHp: nextMaxHp,
    cityHp: nextHp,
    resourceCaps: nextCaps,
    resources: nextRes,
    board: nextBoard,
    unlockedCardsCount: nextBoard.flat().filter((c) => c.unlocked).length,
    blessings: nextBlessings,
    draftHand,
    ownedCardIds,
    activeEnemy: nextEnemy,
    nextEnemyDebuffAtk: nextDebuffAtk,
    nextEnemyDebuffHp: nextDebuffHp,
    shieldBonus: state.shieldBonus + (ef.shieldBonus ?? 0),
    pendingEvent: null,
    lastEventResult: ef.blessing
      ? `${choice.outcomeText} (รับพร: ${BLESSINGS[ef.blessing].name})`
      : choice.outcomeText,
    seed,
    lastSavedAt: new Date().toISOString(),
  };
  nextState.activeRules = collectActiveRules(nextState);
  return { state: nextState, resultText: nextState.lastEventResult ?? choice.outcomeText };
}

export function evaluateUnlocks(meta: MetaProgress, state: GameState): {
  meta: MetaProgress;
  notifications: UnlockNotification[];
} {
  const notifications: UnlockNotification[] = [];
  const unlocked = new Set(meta.unlockedLeaderIds);
  const defeatedBosses = new Set(meta.defeatedBossIds);
  const discovered = new Set(meta.discoveredCardIds);

  for (const cid of state.ownedCardIds) discovered.add(cid);
  if (state.lastBattle?.won && state.lastBattle.enemyIsBoss) {
    defeatedBosses.add(state.lastBattle.enemyId);
  }

  const isWin = state.phase === 'victory';
  const totalRunsWon = meta.totalRunsWon + (isWin ? 1 : 0);
  const bestRound = Math.max(meta.bestRound, state.round);
  let unlockedEndless = meta.unlockedEndless;

  if (isWin && !unlockedEndless) {
    unlockedEndless = true;
    notifications.push({
      id: 'mode_endless',
      kind: 'mode',
      title: 'ปลดล็อกโหมดไร้ขีดจำกัด (Endless)',
      subtitle: 'ต่อสู้ต่อไปเรื่อย ๆ หลังจบรอบที่ 24 เพื่อท้าทายสถิติสูงสุด!',
      color: '#f2c66d',
    });
  }

  const unlockLeader = (id: string) => {
    if (!unlocked.has(id) && LEADER_MAP[id]) {
      unlocked.add(id);
      const l = LEADER_MAP[id];
      notifications.push({
        id: `leader_${id}`,
        kind: 'leader',
        title: `ปลดล็อกผู้นำใหม่: ${l.name}`,
        subtitle: `${l.title} · ${l.passiveName}`,
        color: l.color,
      });
    }
  };

  if (defeatedBosses.has('boss_iron_colossus') || bestRound >= 9) unlockLeader('warden_thalia');
  if (bestRound >= 12 || totalRunsWon >= 1 || state.phase === 'defeat') unlockLeader('architect_darin');
  if (defeatedBosses.has('boss_tempest_sovereign') || bestRound >= 17) unlockLeader('captain_sora');
  if (bestRound >= 16 || (isWin && state.difficulty !== 'traveler')) unlockLeader('blade_nyx');
  if (isWin) unlockLeader('oracle_mira');
  if ((isWin && state.difficulty === 'sovereign') || totalRunsWon >= 2) unlockLeader('emperor_valen');

  return {
    meta: {
      unlockedLeaderIds: Array.from(unlocked),
      unlockedEndless,
      totalRunsWon,
      totalRunsPlayed: meta.totalRunsPlayed + (state.phase === 'victory' || state.phase === 'defeat' ? 1 : 0),
      bestRound,
      defeatedBossIds: Array.from(defeatedBosses),
      discoveredCardIds: Array.from(discovered),
    },
    notifications,
  };
}

export function continueIntoEndless(state: GameState): GameState {
  const next = proceedToNextRound({
    ...state,
    isEndless: true,
    phase: 'playing',
  });
  return {
    ...next,
    isEndless: true,
    pendingEvent: null,
    phase: 'playing',
  };
}
