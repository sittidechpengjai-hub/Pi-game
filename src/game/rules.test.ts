import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, CARD_MAP } from './data/cards';
import { ENEMIES } from './data/enemies';
import { LEADERS } from './data/leaders';
import {
  BOARD_COLS,
  BOARD_ROWS,
  CAMPAIGN_ROUNDS,
  HAND_BATTLE_LIMIT,
  advanceAfterBattle,
  applyEventChoice,
  buildEnemyForRound,
  canStartBattle,
  clampResources,
  computeKingdomSnapshot,
  continueIntoEndless,
  createNewGame,
  evaluateUnlocks,
  expandBoardTiles,
  generateRewardOptions,
  getCardCategory,
  placeCardFromDraft,
  resolveBattle,
  sellCardFromHand,
  skipDraftForBonus,
  upgradePlacedCard,
  validatePlacement,
} from './rules';
import { getDefaultMeta } from './storage';

test('content counts meet requirements', () => {
  assert.ok(CARDS.length >= 98, `expected >= 98 cards, got ${CARDS.length}`);
  assert.equal(LEADERS.length, 9);
  assert.equal(LEADERS.filter((l) => l.unlockedByDefault).length, 3);
  assert.ok(ENEMIES.length >= 9, `expected >= 9 enemies, got ${ENEMIES.length}`);
  assert.equal(ENEMIES.filter((e) => e.isBoss).length, 3);
});

test('initial board is 5x5 with 3x3 unlocked center (extra for Architect)', () => {
  const s = createNewGame('marshal_koren', 'traveler', false, 100);
  assert.equal(BOARD_COLS, 5);
  assert.equal(s.board.length, BOARD_ROWS);
  assert.equal(s.board[0].length, BOARD_COLS);
  const unlocked = s.board.flat().filter((c) => c.unlocked).length;
  assert.equal(unlocked, 9);

  const arch = createNewGame('architect_darin', 'traveler', false, 100);
  const archUnlocked = arch.board.flat().filter((c) => c.unlocked).length;
  assert.equal(archUnlocked, 12);
});

test('clampResources prevents negative values and imposes NO upper cap', () => {
  const res = clampResources({ gold: -10, food: 500, mana: 1200 }, { gold: 90, food: 80, mana: 60 });
  assert.deepEqual(res, { gold: 0, food: 500, mana: 1200 });
});

test('forest restricts regular buildings unless rule-changer active', () => {
  const s = createNewGame('merchant_alara', 'traveler', false, 42);
  // Find forest tile inside 3x3 (guaranteed at 1,1 on 5x5)
  assert.equal(s.board[1][1].terrain, 'forest');
  const blocked = validatePlacement(s, 'm_market_stall', 1, 1);
  assert.equal(blocked.ok, false);
  assert.ok(blocked.reason && blocked.reason.includes('ป่า'));

  // Verdant leader allows buildings on forest
  const druid = createNewGame('warden_thalia', 'traveler', false, 42);
  const allowed = validatePlacement(druid, 'm_market_stall', 1, 1);
  assert.equal(allowed.ok, true);
});

test('smithy adjacent to melee unit triggers combo and aura ATK bonuses', () => {
  const s = createNewGame('marshal_koren', 'traveler', false, 7);
  // Marshal places f_smithy at (2,3) and f_iron_vanguard at (2,4)
  const snap = computeKingdomSnapshot(s);
  assert.ok(snap.activeCombos.length >= 2);
  assert.ok(snap.totalAtk > 15);
  assert.ok(snap.totalDef >= 5);
});

test('one-shot spell is marked used and cannot be placed again', () => {
  let s = createNewGame('sage_veyra', 'traveler', false, 55);
  s.draftHand = ['a_mana_spark', null, null];
  s.resources.gold = 40;
  const placed = placeCardFromDraft(s, 0, 2, 2);
  assert.equal(placed.error, undefined);
  assert.ok(placed.state.usedOneShotIds.includes('a_mana_spark'));

  const retry = validatePlacement(placed.state, 'a_mana_spark', 2, 2);
  assert.equal(retry.ok, false);
  assert.ok(retry.reason?.includes('ใช้ไปแล้ว'));
});

test('skip draft grants scarcer resources and leader bonus mana for sage', () => {
  const s = createNewGame('sage_veyra', 'traveler', false, 99);
  const beforeGold = s.resources.gold;
  const beforeMana = s.resources.mana;
  const after = skipDraftForBonus(s);
  assert.equal(after.draftResolved, true);
  assert.equal(after.resources.gold, beforeGold + 4);
  assert.equal(after.resources.mana, beforeMana + 4);
});

test('expandBoardTiles increases unlocked count safely', () => {
  const s = createNewGame('merchant_alara', 'traveler', false, 12);
  const exp = expandBoardTiles(s.board, 3);
  assert.equal(exp.expanded, 3);
  assert.equal(exp.board.flat().filter((c) => c.unlocked).length, 12);
});

test('bosses appear at rounds 8, 16, and 24 with distinct mechanics', () => {
  const b1 = buildEnemyForRound(8, 'conqueror', 10).enemy;
  const b2 = buildEnemyForRound(16, 'conqueror', 10).enemy;
  const b3 = buildEnemyForRound(24, 'conqueror', 10).enemy;
  assert.equal(b1.enemyId, 'boss_iron_colossus');
  assert.equal(b2.enemyId, 'boss_tempest_sovereign');
  assert.equal(b3.enemyId, 'boss_eclipse_emperor');
  assert.ok(b3.maxHp > b2.maxHp && b2.maxHp > b1.maxHp);
});

test('auto-battle resolves with detailed steps and transitions to reward / victory / endless', () => {
  let s = createNewGame('marshal_koren', 'traveler', false, 123);
  // Buff player slightly to guarantee win in round 1
  const res = resolveBattle(s);
  assert.ok(res.summary.steps.length >= 2);
  assert.equal(res.summary.won, true);
  assert.equal(res.state.phase, 'battle');

  const afterWin = advanceAfterBattle(res.state);
  assert.equal(afterWin.phase, 'reward');
  assert.ok(afterWin.pendingRewards.length >= 3);

  // Test Victory at Round 24
  let r24 = { ...res.state, round: CAMPAIGN_ROUNDS, isEndless: false };
  const vic = advanceAfterBattle(r24);
  assert.equal(vic.phase, 'victory');

  const meta = getDefaultMeta();
  const unlocks = evaluateUnlocks(meta, vic);
  assert.equal(unlocks.meta.unlockedEndless, true);
  assert.ok(unlocks.meta.unlockedLeaderIds.includes('oracle_mira'));

  const endless = continueIntoEndless(vic);
  assert.equal(endless.isEndless, true);
  assert.equal(endless.round, CAMPAIGN_ROUNDS + 1);
  assert.equal(endless.phase, 'playing');
});

test('all starting cards referenced by leaders exist in CARD_MAP', () => {
  for (const leader of LEADERS) {
    for (const cid of leader.startingCards) {
      assert.ok(CARD_MAP[cid], `missing starting card ${cid} for leader ${leader.id}`);
    }
  }
});

test('event choice mutates state and blocks unaffordable options', () => {
  let s = createNewGame('merchant_alara', 'conqueror', false, 200);
  s.resources.gold = 5;
  s.pendingEvent = {
    id: 'test_evt',
    title: 'ทดสอบ',
    subtitle: 'ทดสอบ',
    kind: 'event',
    description: 'ทดสอบ',
    iconKey: 'ruin',
    choices: [
      {
        id: 'expensive',
        label: 'แพง',
        costCheck: { gold: 15 },
        outcomeText: 'จ่ายแล้ว',
        effect: { gold: -15, hp: 5 },
      },
      {
        id: 'free_expand',
        label: 'ขยาย',
        outcomeText: 'ขยายแล้ว',
        effect: { expandTiles: 2, mana: 5 },
      },
    ],
  };
  s.phase = 'event';

  const fail = applyEventChoice(s, 'expensive');
  assert.ok(fail.error);

  const ok = applyEventChoice(s, 'free_expand');
  assert.equal(ok.error, undefined);
  assert.equal(ok.state.unlockedCardsCount, 11);
  assert.equal(ok.state.phase, 'playing');
});

test('cloud flatten/hydrate preserves 5x5 board and strips undefined values', async () => {
  const { flattenBoardForCloud, hydrateGameStateFromCloud } = await import('./storage');
  const s = createNewGame('merchant_alara', 'conqueror', false, 303);
  const flat = flattenBoardForCloud(s);
  assert.equal(flat.boardCells.length, 25);
  assert.equal('board' in flat, false);
  assert.equal(JSON.stringify(flat).includes('undefined'), false);

  const hydrated = hydrateGameStateFromCloud(flat);
  assert.ok(hydrated);
  assert.equal(hydrated.board.length, 5);
  assert.equal(hydrated.board[0].length, 5);
  assert.equal(hydrated.leaderId, s.leaderId);
  assert.equal(hydrated.resources.gold, s.resources.gold);
  assert.equal(hydrated.board[2][2].card?.cardId, s.board[2][2].card?.cardId);
});

test('backup export/import round-trips valid data and rejects tampered files', async () => {
  const { exportSaveBundle, parseSaveBundle, getDefaultMeta, getDefaultSettings } = await import('./storage');
  const s = createNewGame('merchant_alara', 'conqueror', false, 404);
  const meta = getDefaultMeta();
  meta.bestRound = 12;
  const settings = { ...getDefaultSettings(), battleSpeed: 'fast' as const };

  const json = exportSaveBundle(s, meta, settings);
  const ok = parseSaveBundle(json);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.gameState?.round, s.round);
    assert.equal(ok.meta.bestRound, 12);
    assert.equal(ok.settings.battleSpeed, 'fast');
  }

  const badFormat = parseSaveBundle('{"format":"wrong","meta":{}}');
  assert.equal(badFormat.ok, false);

  const badJson = parseSaveBundle('{not valid json');
  assert.equal(badJson.ok, false);
});

test('getCardCategory maps all four distinct categories', () => {
  assert.equal(getCardCategory(CARD_MAP.m_market_stall), 'building');
  assert.equal(getCardCategory(CARD_MAP.f_slag_wall), 'building');
  assert.equal(getCardCategory(CARD_MAP.f_iron_vanguard), 'troop');
  assert.equal(getCardCategory(CARD_MAP.a_summon_codex), 'spell');
  assert.equal(getCardCategory(CARD_MAP.g_oath_amulet), 'relic');
});

test('battle gate blocks starting with > 2 cards and unlocks after selling or playing', () => {
  const s = createNewGame('merchant_alara', 'conqueror', false, 505);
  assert.equal(s.draftHand.length, 3);
  const blocked = canStartBattle(s);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.cardsOver, 3 - HAND_BATTLE_LIMIT);

  const sold = sellCardFromHand(s, 0);
  assert.equal(sold.error, undefined);
  assert.ok(sold.goldEarned > 0);
  assert.equal(sold.state.draftHand.length, 2);
  assert.equal(sold.state.resources.gold, s.resources.gold + sold.goldEarned);

  const allowed = canStartBattle(sold.state);
  assert.equal(allowed.ok, true);
  assert.equal(allowed.cardsOver, 0);
});

test('drawCards spell enforces mana gate and refunds when below threshold', () => {
  let s = createNewGame('sage_veyra', 'traveler', false, 606);
  s.draftHand = ['a_summon_codex', 'm_market_stall'];
  // Enough to pay cost (~10) but below drawRequiresMana (10 post-cast)
  s.resources.mana = 12;
  const unmet = placeCardFromDraft(s, 0, 2, 2);
  assert.equal(unmet.error, undefined);
  assert.equal(unmet.state.draftHand.length, 1); // no card drawn
  assert.ok(unmet.state.resources.mana >= 4); // refunded mana

  // High mana satisfies drawRequiresMana -> draws +1 card
  let s2 = createNewGame('sage_veyra', 'traveler', false, 606);
  s2.draftHand = ['a_summon_codex', 'm_market_stall'];
  s2.resources.mana = 50;
  const met = placeCardFromDraft(s2, 0, 2, 2);
  assert.equal(met.error, undefined);
  assert.equal(met.state.draftHand.length, 2); // started 2, cast 1, drew 1
});

test('upgradePlacedCard increases building level and blocks non-buildings', () => {
  let s = createNewGame('marshal_koren', 'traveler', false, 707);
  s.resources.gold = 200;
  s.resources.food = 100;
  s.resources.mana = 100;
  // Center (2,2) is f_smithy (building) on 5x5
  const beforeLvl = s.board[2][2].card!.level;
  const up = upgradePlacedCard(s, 2, 2);
  assert.equal(up.error, undefined);
  assert.equal(up.state.board[2][2].card!.level, beforeLvl + 1);
  assert.ok(up.state.resources.gold < s.resources.gold);

  // (2,3) is f_iron_vanguard (troop) -> cannot upgrade
  const blocked = upgradePlacedCard(up.state, 2, 3);
  assert.ok(blocked.error);
});

test('reward options tighten card drops: odd rounds skip card reward, even rounds offer card reward', () => {
  const odd = { ...createNewGame('marshal_koren', 'traveler', false, 808), round: 1 };
  const oddRewards = generateRewardOptions(odd).rewards;
  assert.equal(oddRewards.some((r) => r.kind === 'card'), false);

  const even = { ...createNewGame('marshal_koren', 'traveler', false, 808), round: 2 };
  const evenRewards = generateRewardOptions(even).rewards;
  assert.equal(evenRewards.some((r) => r.kind === 'card'), true);
});

test('special effects: rewind_on_defeat, rewind_round_on_boss, echo_on_sell, upgrade_surge, overstock_gold_power, empty_hand_blessing, thorns, phoenix', () => {
  // 1) rewind_on_defeat preserves run at same round instead of defeat
  let rw = createNewGame('marshal_koren', 'sovereign', false, 901);
  rw.cityHp = 10;
  rw.board[1][2].card = { instanceId: 'chrono-1', cardId: 'a_chrono_seal', row: 1, col: 2, level: 1, placedRound: 1 };
  rw.activeEnemy = { ...rw.activeEnemy, hp: 500, maxHp: 500, atk: 80, def: 20 };
  const rwBattle = resolveBattle(rw);
  assert.equal(rwBattle.summary.won, false);
  assert.equal(rwBattle.summary.rewound, true);
  assert.equal(rwBattle.state.board[1][2].card, null);
  const backToRound = advanceAfterBattle(rwBattle.state);
  assert.equal(backToRound.phase, 'playing');
  assert.equal(backToRound.round, rw.round);

  // 2) rewind_round_on_boss rewinds round by 1
  let hb = createNewGame('sage_veyra', 'traveler', false, 902);
  hb.round = 4;
  hb.resources.mana = 50;
  hb.resources.gold = 50;
  hb.draftHand = ['a_hourglass_edict'];
  const hbPlaced = placeCardFromDraft(hb, 0, 2, 2);
  assert.equal(hbPlaced.error, undefined);
  assert.equal(hbPlaced.state.round, 3);

  // 3) echo_on_sell grants bonus gold & mana on sell
  let ec = createNewGame('merchant_alara', 'traveler', false, 903);
  ec.board[1][2].card = { instanceId: 'echo-1', cardId: 'm_broker_ledger', row: 1, col: 2, level: 1, placedRound: 1 };
  ec.draftHand = ['m_market_stall', 'f_iron_vanguard'];
  const beforeMana = ec.resources.mana;
  const ecSold = sellCardFromHand(ec, 0);
  assert.equal(ecSold.error, undefined);
  assert.ok(ecSold.state.resources.mana >= beforeMana + 2);

  // 4) upgrade_surge grants shieldBonus & mana on upgrade
  let baseUs = createNewGame('marshal_koren', 'traveler', false, 904);
  baseUs.resources.gold = 200;
  baseUs.resources.food = 100;
  baseUs.resources.mana = 50;
  const baseUp = upgradePlacedCard(baseUs, 2, 2);

  let us = createNewGame('marshal_koren', 'traveler', false, 904);
  us.board[1][2].card = { instanceId: 'surge-1', cardId: 'f_master_mason_hall', row: 1, col: 2, level: 1, placedRound: 1 };
  us.resources.gold = 200;
  us.resources.food = 100;
  us.resources.mana = 50;
  const usUp = upgradePlacedCard(us, 2, 2);
  assert.equal(usUp.error, undefined);
  assert.equal(usUp.state.shieldBonus, baseUp.state.shieldBonus + 3);
  assert.equal(usUp.state.resources.mana, baseUp.state.resources.mana + 2);

  // 5) overstock_gold_power scales ATK with gold
  let ov = createNewGame('merchant_alara', 'traveler', false, 905);
  ov.board[1][2].card = { instanceId: 'ov-1', cardId: 'm_gilded_sovereign', row: 1, col: 2, level: 1, placedRound: 1 };
  ov.resources.gold = 0;
  const lowGoldSnap = computeKingdomSnapshot(ov);
  ov.resources.gold = 100;
  const highGoldSnap = computeKingdomSnapshot(ov);
  assert.ok(highGoldSnap.totalAtk > lowGoldSnap.totalAtk);

  // 6) empty_hand_blessing buffs ATK & DEF when hand is empty
  let eh = createNewGame('marshal_koren', 'traveler', false, 906);
  eh.board[1][2].card = { instanceId: 'eh-1', cardId: 'g_minimal_vanguard', row: 1, col: 2, level: 1, placedRound: 1 };
  eh.draftHand = ['m_market_stall'];
  const nonEmptySnap = computeKingdomSnapshot(eh);
  eh.draftHand = [];
  const emptySnap = computeKingdomSnapshot(eh);
  assert.ok(emptySnap.totalAtk > nonEmptySnap.totalAtk);
  assert.ok(emptySnap.totalDef >= nonEmptySnap.totalDef);

  // 7) fortress_thorns & phoenix_bastion trigger cleanly in combat
  let tp = createNewGame('marshal_koren', 'conqueror', false, 907);
  tp.cityHp = 35;
  tp.cityMaxHp = 100;
  tp.board[1][2].card = { instanceId: 'th-1', cardId: 'g_thorn_bastion', row: 1, col: 2, level: 1, placedRound: 1 };
  tp.board[3][2].card = { instanceId: 'ph-1', cardId: 'f_phoenix_hearth', row: 3, col: 2, level: 1, placedRound: 1 };
  tp.activeEnemy = { ...tp.activeEnemy, hp: 180, maxHp: 180, atk: 24, def: 4 };
  const tpRes = resolveBattle(tp);
  const stepText = tpRes.summary.steps.map((st) => `${st.title} ${st.detail}`).join(' ');
  assert.ok(stepText.includes('หนามป้อมปราการ') || stepText.includes('สะท้อน'), 'expected thorns log');
  assert.ok(stepText.includes('ฟีนิกซ์') || tpRes.summary.steps.some((st) => (st.healPlayer ?? 0) >= 15), 'expected phoenix heal log');
});
