export type FactionId =
  | 'forge'
  | 'verdant'
  | 'tempest'
  | 'umbra'
  | 'merchant'
  | 'guardian'
  | 'arcane';

export type LeaderArchetype = 'economy' | 'military' | 'magic';

export type DifficultyId = 'traveler' | 'conqueror' | 'sovereign';

export type CardType =
  | 'building'
  | 'melee'
  | 'ranged'
  | 'special'
  | 'spell'
  | 'defense'
  | 'upgrade';

export type CardRarity = 'common' | 'uncommon' | 'rare' | 'mythic';

export type CardCategory = 'building' | 'troop' | 'spell' | 'relic';

export type EffectTiming = 'permanent' | 'turn_start' | 'battle' | 'instant';

export type TerrainType = 'plain' | 'forest' | 'hill' | 'ruin' | 'river';

export interface Resources {
  gold: number;
  food: number;
  mana: number;
}

export interface ResourceCaps {
  gold: number;
  food: number;
  mana: number;
}

export interface FactionDef {
  id: FactionId;
  name: string;
  shortName: string;
  tagline: string;
  theme: string;
  color: string;
  accent: string;
  bgDark: string;
  border: string;
}

export interface DifficultyDef {
  id: DifficultyId;
  name: string;
  description: string;
  enemyHpMult: number;
  enemyAtkMult: number;
  rewardGoldMult: number;
  rareChanceBonus: number;
  startingGoldBonus: number;
  startingHp: number;
  eventRiskNote: string;
  color: string;
}

export interface LeaderPassiveEffect {
  kind:
    | 'gold_per_round'
    | 'building_bonus_gold'
    | 'merchant_discount'
    | 'adjacent_atk_aura'
    | 'edge_unit_bonus'
    | 'melee_armor_bonus'
    | 'spell_cost_discount'
    | 'mana_to_power'
    | 'expand_start_extra'
    | 'all_unit_bonus_hp'
    | 'rule_forest_building_ok'
    | 'rule_free_skip_mana'
    | 'rule_sacrifice_hp_atk';
  value: number;
}

export interface LeaderDef {
  id: string;
  name: string;
  title: string;
  faction: FactionId;
  archetype: LeaderArchetype;
  archetypeLabel: string;
  color: string;
  accent: string;
  frameStyle: 'brass' | 'oak' | 'storm' | 'shadow' | 'crimson' | 'silver' | 'jade' | 'violet' | 'amber';
  emblem: string;
  silhouette: string;
  unlockedByDefault: boolean;
  unlockHint: string;
  passiveName: string;
  passiveDesc: string;
  bonusText: string;
  drawbackText: string;
  startingResources: Resources;
  startingHpMod: number;
  startingCards: string[];
  passive: LeaderPassiveEffect;
  ruleChangeTag?: string;
}

export interface ComboRule {
  id: string;
  label: string;
  condition:
    | 'adj_building'
    | 'adj_military'
    | 'adj_forest'
    | 'adj_hill'
    | 'adj_ruin'
    | 'adj_river'
    | 'adj_tower_or_edge'
    | 'same_type_count'
    | 'same_faction_count'
    | 'row_units'
    | 'col_buildings'
    | 'low_hp_boost'
    | 'high_mana_boost'
    | 'sacrifice_hp_power'
    | 'adj_forge'
    | 'empty_neighbors'
    | 'round_scaling';
  threshold?: number;
  bonusAtk?: number;
  bonusDef?: number;
  bonusGold?: number;
  bonusFood?: number;
  bonusMana?: number;
  bonusHeal?: number;
}

export type SpecialEffectId =
  | 'rewind_on_defeat'
  | 'rewind_round_on_boss'
  | 'echo_on_sell'
  | 'upgrade_surge'
  | 'overstock_gold_power'
  | 'low_hp_frenzy'
  | 'empty_hand_blessing'
  | 'spell_chain_boost'
  | 'terrain_harmony'
  | 'fortress_thorns'
  | 'vampiric_strikes'
  | 'first_strike_crit'
  | 'bounty_hunter'
  | 'conjure_on_full_mana'
  | 'phoenix_bastion';

export interface CardEffect {
  atk?: number;
  def?: number;
  heal?: number;
  goldIncome?: number;
  foodIncome?: number;
  manaIncome?: number;
  instantGold?: number;
  instantFood?: number;
  instantMana?: number;
  instantHeal?: number;
  instantDamageEnemy?: number;
  instantShield?: number;
  hpCost?: number;
  expandTiles?: number;
  upgradeAllAtk?: number;
  upgradeAllDef?: number;
  drawCards?: number;
  enemyAtkDebuff?: number;
  enemyArmorPierce?: number;
  auraAdjAtk?: number;
  auraAdjDef?: number;
  auraRowAtk?: number;
  auraColDef?: number;
  auraGlobalAtk?: number;
  auraGlobalDef?: number;
  specialEffect?: SpecialEffectId;
  specialEffectLabel?: string;
  drawRequiresMana?: number;
  drawRequiresBuildings?: number;
  ruleModifier?:
    | 'forest_allows_all'
    | 'convert_mana_shield'
    | 'double_river_income'
    | 'cross_row_combo'
    | 'cheaper_buildings'
    | 'cheaper_troops'
    | 'extra_cap_all'
    | 'blood_pact_power';
  ruleModifierLabel?: string;
  restrictTerrains?: TerrainType[];
  preferTerrains?: TerrainType[];
  terrainBonus?: Partial<Record<TerrainType, { atk?: number; def?: number; gold?: number; food?: number; mana?: number }>>;
}

export interface CardDef {
  id: string;
  name: string;
  type: CardType;
  faction: FactionId;
  rarity: CardRarity;
  timing: EffectTiming;
  cost: Partial<Resources>;
  description: string;
  bonusHint?: string;
  iconKey: string;
  effects: CardEffect;
  combos?: ComboRule[];
  isTower?: boolean;
  isOneShot?: boolean;
  isRuleChanger?: boolean;
}

export interface PlacedCard {
  instanceId: string;
  cardId: string;
  row: number;
  col: number;
  level: number;
  placedRound: number;
}

export interface BoardCell {
  row: number;
  col: number;
  terrain: TerrainType;
  unlocked: boolean;
  card: PlacedCard | null;
}

export type EnemyStrategy =
  | 'rush'
  | 'fortify'
  | 'swarm'
  | 'raider'
  | 'escalate'
  | 'arcane'
  | 'boss_siege'
  | 'boss_swarm'
  | 'boss_eclipse';

export interface EnemyUnit {
  name: string;
  atk: number;
  def: number;
  hp: number;
  role: 'front' | 'back' | 'siege' | 'boss';
}

export interface EnemyDef {
  id: string;
  name: string;
  realmTitle: string;
  faction: FactionId;
  strategy: EnemyStrategy;
  strategyLabel: string;
  isBoss: boolean;
  bossAct?: 1 | 2 | 3;
  color: string;
  accent: string;
  emblem: string;
  specialName: string;
  specialDesc: string;
  hint: string;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  units: EnemyUnit[];
  specialMechanic:
    | 'burn_gold'
    | 'burn_food'
    | 'pierce_armor'
    | 'summon_reinforce'
    | 'escalate_turn'
    | 'shield_start'
    | 'drain_heal'
    | 'curse_weakest'
    | 'boss_iron_wall'
    | 'boss_tempest_barrage'
    | 'boss_void_eclipse';
}

export interface ActiveEnemy {
  enemyId: string;
  round: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  units: EnemyUnit[];
  scaleFactor: number;
}

export interface EventChoiceEffect {
  gold?: number;
  food?: number;
  mana?: number;
  hp?: number;
  maxHp?: number;
  capBonus?: number;
  expandTiles?: number;
  grantRareCard?: boolean;
  grantRandomFactionCard?: boolean;
  upgradeRandomCard?: boolean;
  blessing?: BlessingId;
  nextEnemyDebuffAtk?: number;
  nextEnemyDebuffHp?: number;
  shieldBonus?: number;
}

export interface EventChoice {
  id: string;
  label: string;
  outcomeText: string;
  riskTag?: string;
  costCheck?: Partial<Resources> & { hp?: number };
  effect: EventChoiceEffect;
}

export interface GameEventDef {
  id: string;
  title: string;
  subtitle: string;
  kind: 'event' | 'blessing' | 'preboss';
  description: string;
  iconKey: string;
  choices: EventChoice[];
}

export type BlessingId =
  | 'iron_oath'
  | 'golden_charter'
  | 'verdant_vitality'
  | 'storm_focus'
  | 'ancient_expansion'
  | 'shadow_edge'
  | 'dawn_aegis'
  | 'arcane_tide';

export interface BlessingDef {
  id: BlessingId;
  name: string;
  desc: string;
  color: string;
}

export interface BattleStep {
  turn: number;
  actor: 'player' | 'enemy' | 'system';
  title: string;
  detail: string;
  damageToEnemy?: number;
  damageToPlayer?: number;
  healPlayer?: number;
  healEnemy?: number;
  shieldChange?: number;
  sourceCards?: string[];
  playerHpAfter: number;
  enemyHpAfter: number;
  playerShieldAfter: number;
  enemyShieldAfter: number;
  tag?: 'combo' | 'special' | 'terrain' | 'rule' | 'boss' | 'resource' | 'ko';
}

export interface BattleSummary {
  round: number;
  enemyId: string;
  enemyName: string;
  enemyIsBoss: boolean;
  won: boolean;
  steps: BattleStep[];
  playerStartPower: {
    atk: number;
    def: number;
    shield: number;
    healPerTurn: number;
    pierce: number;
    activeCombos: { label: string; source: string; detail: string }[];
  };
  enemyStartPower: {
    hp: number;
    atk: number;
    def: number;
    specialName: string;
  };
  damageTakenToCity: number;
  totalDamageDealt: number;
  rewardsEarned: { gold: number; food: number; mana: number };
  resourceLost: { gold: number; food: number; mana: number };
  turnsTaken: number;
  rewound?: boolean;
  rewindNote?: string;
}

export interface RewardOption {
  id: string;
  kind: 'card' | 'resources' | 'heal' | 'upgrade' | 'expand';
  title: string;
  subtitle: string;
  cardId?: string;
  resources?: Partial<Resources>;
  healAmount?: number;
  expandTiles?: number;
}

export interface ComputedCardStats {
  atk: number;
  def: number;
  goldIncome: number;
  foodIncome: number;
  manaIncome: number;
  heal: number;
  terrainNotes: string[];
  comboNotes: { label: string; detail: string }[];
  auraNotes: string[];
}

export interface KingdomSnapshot {
  totalAtk: number;
  totalDef: number;
  startShield: number;
  healPerTurn: number;
  armorPierce: number;
  enemyAtkDebuff: number;
  income: Resources;
  activeCombos: { label: string; source: string; detail: string }[];
  activeRules: string[];
  cardStats: Record<string, ComputedCardStats>;
  usedFactionCount: number;
}

export interface PendingPlacement {
  cardId: string;
  draftIndex: number;
  row: number;
  col: number;
  cost: Resources;
  hpCost: number;
  isSpell: boolean;
}

export interface GameStats {
  battlesWon: number;
  bossesDefeated: number;
  cardsPlaced: number;
  spellsCast: number;
  combosTriggeredMax: number;
  totalDamageDealt: number;
  totalGoldEarned: number;
  highestRound: number;
  crossFactionCards: number;
}

export interface UnlockNotification {
  id: string;
  kind: 'leader' | 'card' | 'mode';
  title: string;
  subtitle: string;
  color: string;
}

export interface GameState {
  version: number;
  phase:
    | 'playing'
    | 'battle'
    | 'reward'
    | 'event'
    | 'victory'
    | 'defeat';
  round: number;
  act: 1 | 2 | 3;
  isEndless: boolean;
  difficulty: DifficultyId;
  leaderId: string;
  cityHp: number;
  cityMaxHp: number;
  resources: Resources;
  resourceCaps: ResourceCaps;
  board: BoardCell[][];
  unlockedCardsCount: number;
  draftHand: (string | null)[];
  draftResolved: boolean;
  skippedThisRound: boolean;
  activeEnemy: ActiveEnemy;
  nextEnemyDebuffAtk: number;
  nextEnemyDebuffHp: number;
  shieldBonus: number;
  blessings: BlessingId[];
  unlockedFactionPools: FactionId[];
  ownedCardIds: string[];
  usedOneShotIds: string[];
  activeRules: string[];
  pendingEvent: GameEventDef | null;
  pendingRewards: RewardOption[];
  lastBattle: BattleSummary | null;
  lastEventResult: string | null;
  stats: GameStats;
  roundBonusUsed: boolean;
  instanceCounter: number;
  seed: number;
  lastSavedAt: string;
  pendingUnlocks: UnlockNotification[];
}

export interface MetaProgress {
  unlockedLeaderIds: string[];
  unlockedEndless: boolean;
  totalRunsWon: number;
  totalRunsPlayed: number;
  bestRound: number;
  defeatedBossIds: string[];
  discoveredCardIds: string[];
}

export interface GameSettings {
  soundEnabled: boolean;
  battleSpeed: 'normal' | 'fast';
}
