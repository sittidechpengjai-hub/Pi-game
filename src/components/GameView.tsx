import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Coins,
  Home,
  Settings,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { CARD_MAP } from '../game/data/cards';
import { ENEMY_MAP } from '../game/data/enemies';
import { BLESSINGS } from '../game/data/events';
import { DIFFICULTIES, FACTIONS } from '../game/data/factions';
import { LEADER_MAP } from '../game/data/leaders';
import {
  CAMPAIGN_ROUNDS,
  HAND_BATTLE_LIMIT,
  canAffordCard,
  canStartBattle,
  getCardSellValue,
  getEffectiveCardCost,
} from '../game/rules';
import {
  BoardCell,
  GameState,
  KingdomSnapshot,
  PlacedCard,
} from '../game/types';
import { BoardGrid } from './BoardGrid';
import { CATEGORY_META, DraftCard } from './CardVisual';
import { EnemyEmblem, LeaderPortrait, ResourceIcon } from './RealmArt';

interface GameViewProps {
  state: GameState;
  snapshot: KingdomSnapshot;
  selectedDraftIndex: number | null;
  feedbackBanner: { kind: 'error' | 'info' | 'success'; text: string; suggestion?: string } | null;
  lastPlacedPos: { row: number; col: number } | null;
  upgradablePositions?: Set<string>;
  resourcePop: string | null;
  onSelectDraft: (index: number | null) => void;
  onInspectCardId: (cardId: string) => void;
  onInspectPlaced: (placed: PlacedCard, cell: BoardCell) => void;
  onCellClick: (cell: BoardCell) => void;
  onCastSelectedSpell: () => void;
  onSellCard: (draftIndex: number) => void;
  onSkipDraft: () => void;
  onStartBattle: () => void;
  onOpenHowTo: () => void;
  onOpenSettings: () => void;
  onBackTitle: () => void;
  onDismissBanner: () => void;
}

const RULE_LABELS: Record<string, string> = {
  forest_allows_all: 'สร้างสิ่งปลูกสร้างบนป่าได้',
  convert_mana_shield: 'มานา 2 = โล่เริ่มต้น 1',
  double_river_income: 'โบนัสลุ่มน้ำ ×2',
  cross_row_combo: 'ทหารในแถว ≥2 ได้ ATK +4',
  cheaper_buildings: 'สิ่งปลูกสร้างลดค่าเหรียญ 2',
  cheaper_troops: 'ทหารลดค่าเสบียง 3',
  extra_cap_all: 'ขีดจำกัดทรัพยากร +35',
  blood_pact_power: 'HP ที่เสียเพิ่ม ATK กองทัพ',
  mana_to_power: 'มานาคงเหลือเพิ่ม ATK',
};

export const GameView: React.FC<GameViewProps> = ({
  state,
  snapshot,
  selectedDraftIndex,
  feedbackBanner,
  lastPlacedPos,
  upgradablePositions,
  resourcePop,
  onSelectDraft,
  onInspectCardId,
  onInspectPlaced,
  onCellClick,
  onCastSelectedSpell,
  onSellCard,
  onStartBattle,
  onOpenHowTo,
  onOpenSettings,
  onBackTitle,
  onDismissBanner,
}) => {
  const [showAllCombos, setShowAllCombos] = useState(false);

  const leader = LEADER_MAP[state.leaderId];
  const diff = DIFFICULTIES[state.difficulty];
  const enemyDef = ENEMY_MAP[state.activeEnemy.enemyId];
  const battleGate = canStartBattle(state);

  const handEntries = state.draftHand
    .map((cid, idx) => (cid && CARD_MAP[cid] ? { cid, idx, card: CARD_MAP[cid] } : null))
    .filter((entry): entry is { cid: string; idx: number; card: (typeof CARD_MAP)[string] } => Boolean(entry));

  const selectedCardId =
    selectedDraftIndex !== null ? state.draftHand[selectedDraftIndex] : null;
  const selectedCard = selectedCardId ? CARD_MAP[selectedCardId] : null;
  const isSpellSelected = selectedCard?.type === 'spell';
  const selectedSellVal = selectedCard ? getCardSellValue(selectedCard) : 0;

  return (
    <div className="storybook-bg min-h-screen w-full flex flex-col">
      {/* Unified Game HUD Top Bar */}
      <header className="w-full border-b border-[#f2c66d]/20 bg-[#14111f]/95 px-3 sm:px-5 py-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          {/* Leader & Round info */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1 sm:flex-initial">
            {leader && <LeaderPortrait leader={leader} className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display font-bold text-sm sm:text-base text-[#f8eed7] truncate">
                  {state.isEndless ? `Endless รอบที่ ${state.round}` : `รอบที่ ${state.round}/${CAMPAIGN_ROUNDS}`}
                </span>
                <span className="text-[11px] font-medium" style={{ color: diff?.color }}>
                  {diff?.name}
                </span>
                {enemyDef?.isBoss && (
                  <span className="text-[11px] font-bold text-[#ffdf7a]">ศึกบอส</span>
                )}
              </div>
              <div className="text-[11px] text-[#b9afc8] truncate">
                ช่วงที่ {state.act} · {leader?.name} · {state.unlockedCardsCount}/25 ช่อง
              </div>
            </div>
          </div>

          {/* Utility buttons right beside leader on mobile */}
          <div className="flex items-center gap-1.5 shrink-0 sm:order-3">
            <button
              type="button"
              onClick={onOpenHowTo}
              aria-label="เปิดวิธีเล่น"
              className="p-2 rounded-lg bg-[#201b2f] hover:bg-[#2d2642] border border-white/10 text-[#dfd6eb] cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="เปิดตั้งค่า"
              className="p-2 rounded-lg bg-[#201b2f] hover:bg-[#2d2642] border border-white/10 text-[#dfd6eb] cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onBackTitle}
              aria-label="กลับหน้าแรก"
              className="p-2 rounded-lg bg-[#201b2f] hover:bg-[#2d2642] border border-white/10 text-[#dfd6eb] cursor-pointer"
            >
              <Home className="w-4 h-4" />
            </button>
          </div>

          {/* Resources */}
          <div className="w-full sm:w-auto sm:order-2 flex flex-wrap items-center justify-between sm:justify-center gap-x-3.5 gap-y-1 text-xs sm:text-sm font-semibold tabular-nums relative pt-1 sm:pt-0 border-t border-white/5 sm:border-t-0">
            {resourcePop && (
              <div className="animate-resource-pop absolute -bottom-5 left-0 text-xs font-bold text-[#7ef2b6] whitespace-nowrap pointer-events-none z-20">
                {resourcePop}
              </div>
            )}
            <div className="inline-flex items-center gap-1" title={`เหรียญไม่จำกัด (รายได้ +${snapshot.income.gold}/รอบ)`}>
              <ResourceIcon kind="gold" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-[#f7d88b]">{state.resources.gold}</span>
              <span className="text-[10px] text-[#8fe8b3] hidden md:inline">+{snapshot.income.gold}</span>
            </div>
            <div className="inline-flex items-center gap-1" title={`เสบียงไม่จำกัด (รายได้ +${snapshot.income.food}/รอบ)`}>
              <ResourceIcon kind="food" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-[#8ee6b5]">{state.resources.food}</span>
              <span className="text-[10px] text-[#8fe8b3] hidden md:inline">+{snapshot.income.food}</span>
            </div>
            <div className="inline-flex items-center gap-1" title={`มานาไม่จำกัด (รายได้ +${snapshot.income.mana}/รอบ)`}>
              <ResourceIcon kind="mana" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-[#c9b5ff]">{state.resources.mana}</span>
              <span className="text-[10px] text-[#8fe8b3] hidden md:inline">+{snapshot.income.mana}</span>
            </div>
            <div className="inline-flex items-center gap-1" title="พลังชีวิตเมือง">
              <ResourceIcon kind="hp" className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className={state.cityHp <= state.cityMaxHp * 0.35 ? 'text-[#ff8f99]' : 'text-[#ffd0d4]'}>
                {state.cityHp}
              </span>
              <span className="text-[11px] text-[#b0868b] font-normal">/{state.cityMaxHp}</span>
            </div>
          </div>
        </div>

        {/* Campaign Timeline Bar */}
        {!state.isEndless && (
          <div className="max-w-7xl mx-auto mt-1.5 flex items-center gap-1" aria-label={`ความคืบหน้าแคมเปญ รอบที่ ${state.round} จาก ${CAMPAIGN_ROUNDS}`}>
            {Array.from({ length: CAMPAIGN_ROUNDS }, (_, idx) => {
              const r = idx + 1;
              const isBoss = r === 8 || r === 16 || r === 24;
              const isDone = r < state.round;
              const isCurr = r === state.round;
              return (
                <div
                  key={r}
                  title={isBoss ? `รอบที่ ${r} (ศึกบอส)` : `รอบที่ ${r}`}
                  className={`flex-1 rounded-full transition-all ${
                    isBoss ? 'h-2.5' : 'h-1.5'
                  } ${
                    isCurr
                      ? 'bg-[#f2c66d] shadow-[0_0_8px_rgba(242,198,109,0.75)]'
                      : isDone
                        ? 'bg-[#3fb07a]'
                        : isBoss
                          ? 'bg-[#d94a54]/75'
                          : 'bg-white/12'
                  }`}
                />
              );
            })}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-5 py-3 grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* Left/Main column: Board + Draft hand */}
        <div className="lg:col-span-8 flex flex-col gap-3 min-w-0">
          {/* Feedback or selection status banner */}
          {feedbackBanner && (
            <div
              role="status"
              className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm flex items-start justify-between gap-2 animate-fade-in ${
                feedbackBanner.kind === 'error'
                  ? 'bg-[#361922] border-[#d94a54]/60 text-[#ffd2d6]'
                  : feedbackBanner.kind === 'success'
                    ? 'bg-[#162d23] border-[#3fb07a]/55 text-[#c7ffe2]'
                    : 'bg-[#26203a] border-[#f2c66d]/40 text-[#f5e9ca]'
              }`}
            >
              <div className="min-w-0">
                <div className="font-semibold">{feedbackBanner.text}</div>
                {feedbackBanner.suggestion && (
                  <div className="text-xs opacity-90 mt-0.5">{feedbackBanner.suggestion}</div>
                )}
              </div>
              <button
                type="button"
                onClick={onDismissBanner}
                aria-label="ปิดข้อความแจ้งเตือน"
                className="p-1 hover:bg-white/10 rounded cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {selectedCard && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#2c2214] border border-[#f2c66d]/55 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <div className="text-[#fce29f]">
                กำลังเลือก: <strong>{selectedCard.name}</strong> —{' '}
                {isSpellSelected
                  ? 'กดปุ่ม "ร่ายเวทมนตร์นี้" เพื่อยืนยันการใช้งาน'
                  : 'คลิกช่องที่ไฮไลต์สีเขียวบนกระดานเพื่อวาง'}
              </div>
              <div className="flex items-center gap-2">
                {isSpellSelected && (
                  <button
                    type="button"
                    onClick={onCastSelectedSpell}
                    className="ornate-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    ร่ายเวทมนตร์นี้
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectDraft(null)}
                  className="px-3 py-1.5 rounded-lg bg-black/35 hover:bg-black/55 border border-white/20 text-xs text-[#f6efe2] cursor-pointer whitespace-nowrap"
                >
                  ยกเลิกการเลือก
                </button>
              </div>
            </div>
          )}

          {/* 5x5 Kingdom Board */}
          <BoardGrid
            state={state}
            cardStats={snapshot.cardStats}
            selectedDraftCardId={selectedCardId}
            lastPlacedPos={lastPlacedPos}
            upgradablePositions={upgradablePositions}
            onCellClick={onCellClick}
            onInspectPlaced={onInspectPlaced}
          />

          {/* Persistent Fanned Card Hand + Sell Area */}
          <section aria-label="การ์ดบนมือ" className="ornate-panel rounded-2xl p-3 sm:p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div>
                <h2 className="font-display font-bold text-sm sm:text-base text-[#f8eed7] flex flex-wrap items-center gap-2">
                  <span>การ์ดบนมือ {battleGate.handCount} ใบ</span>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                      battleGate.ok
                        ? 'bg-[#173628] border-[#3fb07a]/60 text-[#8ee6b5]'
                        : 'bg-[#3a1f1b] border-[#e06d3b]/60 text-[#ffd29c]'
                    }`}
                  >
                    {battleGate.ok
                      ? `พร้อมสู้ (เหลือ ≤ ${HAND_BATTLE_LIMIT} ใบ)`
                      : `เหลืออีก ${battleGate.cardsOver} ใบเพื่อเริ่มสู้`}
                  </span>
                </h2>
                <p className="text-[11px] sm:text-xs text-[#b9afc8] mt-0.5">
                  เก็บการ์ดไว้ข้ามรอบได้ · เริ่มสู้ได้เมื่อการ์ดบนมือมี {HAND_BATTLE_LIMIT} ใบหรือน้อยกว่า
                </p>
              </div>

              {/* Dedicated Sell Panel when a card is selected */}
              {selectedCard && selectedDraftIndex !== null && (
                <button
                  type="button"
                  onClick={() => onSellCard(selectedDraftIndex)}
                  className="px-3 py-1.5 rounded-lg bg-[#3b2912] hover:bg-[#523919] border border-[#f2c66d]/65 text-xs text-[#ffe294] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.4)]"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>ขาย &ldquo;{selectedCard.name}&rdquo; +{selectedSellVal} เหรียญ</span>
                </button>
              )}
            </div>

            {/* 4 Card Categories Legend */}
            <div className="flex flex-wrap items-center gap-1.5 mb-3 text-[10.5px]">
              {(Object.keys(CATEGORY_META) as Array<keyof typeof CATEGORY_META>).map((ck) => {
                const m = CATEGORY_META[ck];
                return (
                  <span
                    key={ck}
                    className="px-2 py-0.5 rounded border font-medium"
                    style={{ color: m.color, backgroundColor: m.bg, borderColor: m.border }}
                  >
                    {m.label}
                  </span>
                );
              })}
              <span className="text-[10px] text-[#9e93b3] ml-auto hidden sm:inline">
                คลิกสิ่งก่อสร้างบนกระดาน (▲) เพื่ออัปเกรด
              </span>
            </div>

            {handEntries.length > 0 ? (
              <>
                {/* Desktop / Tablet Fanned Hand */}
                <div className="hidden md:flex items-end justify-center pt-4 pb-5 px-3 overflow-visible min-h-[256px]">
                  {handEntries.map(({ cid, idx, card }, pos) => {
                    const count = handEntries.length;
                    const mid = (count - 1) / 2;
                    const offset = pos - mid;
                    const rotateDeg = count > 1 ? offset * Math.min(3.8, 14 / count) : 0;
                    const archY = Math.abs(offset) * Math.abs(offset) * 3;
                    const overlapClass =
                      pos === 0 ? '' : count <= 3 ? 'ml-2' : count === 4 ? '-ml-3' : '-ml-6';
                    const isSelected = selectedDraftIndex === idx;
                    const cost = getEffectiveCardCost(state, card);
                    const afford = canAffordCard(state, card);
                    const sellVal = getCardSellValue(card);

                    return (
                      <div
                        key={`${cid}-${idx}`}
                        className={`relative transition-all duration-200 ease-out origin-bottom ${overlapClass} ${
                          isSelected ? 'z-30' : 'z-10 hover:z-30'
                        }`}
                        style={{
                          transform: isSelected
                            ? 'translateY(-16px) rotate(0deg) scale(1.05)'
                            : `translateY(${archY}px) rotate(${rotateDeg}deg)`,
                        }}
                      >
                        <div className="transition-transform duration-150 hover:-translate-y-3">
                          <DraftCard
                            card={card}
                            cost={cost}
                            selected={isSelected}
                            affordable={afford.ok}
                            sellValue={sellVal}
                            compact
                            onSelect={() => onSelectDraft(isSelected ? null : idx)}
                            onInspect={() => onInspectCardId(cid)}
                            onSell={() => onSellCard(idx)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Mobile Swipeable Hand Tray */}
                <div className="flex md:hidden items-stretch gap-2.5 overflow-x-auto pb-2 pt-1 snap-x snap-mandatory -mx-1 px-1">
                  {handEntries.map(({ cid, idx, card }) => {
                    const isSelected = selectedDraftIndex === idx;
                    const cost = getEffectiveCardCost(state, card);
                    const afford = canAffordCard(state, card);
                    const sellVal = getCardSellValue(card);

                    return (
                      <div key={`m-${cid}-${idx}`} className="snap-center shrink-0">
                        <DraftCard
                          card={card}
                          cost={cost}
                          selected={isSelected}
                          affordable={afford.ok}
                          sellValue={sellVal}
                          compact
                          onSelect={() => onSelectDraft(isSelected ? null : idx)}
                          onInspect={() => onInspectCardId(cid)}
                          onSell={() => onSellCard(idx)}
                        />
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="py-5 px-4 rounded-xl bg-white/5 border border-white/10 text-xs sm:text-sm text-[#d6cee3] text-center">
                ใช้หรือขายการ์ดบนมือหมดแล้ว — พร้อมเริ่มการต่อสู้รอบที่ {state.round}!
              </div>
            )}

            {/* Quick action footer inside hand section */}
            <div className="mt-2 pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#bfb5cf]">
                {battleGate.ok
                  ? 'เงื่อนไขครบแล้ว สามารถกดเริ่มการต่อสู้ได้ทันที'
                  : `กรุณาใช้หรือขายการ์ดอีก ${battleGate.cardsOver} ใบก่อนเข้าสู่สนามรบ`}
              </span>
              <button
                type="button"
                onClick={onStartBattle}
                disabled={!battleGate.ok}
                className={`px-4 py-1.5 rounded-lg font-display font-bold text-xs flex items-center gap-1.5 whitespace-nowrap transition-all ${
                  battleGate.ok
                    ? 'ornate-btn-primary cursor-pointer'
                    : 'bg-[#2a2438] text-[#8f85a6] border border-white/10 cursor-not-allowed opacity-70'
                }`}
              >
                <Swords className="w-3.5 h-3.5" />
                <span>{battleGate.ok ? 'เริ่มการต่อสู้' : `เหลืออีก ${battleGate.cardsOver} ใบ`}</span>
              </button>
            </div>

            {/* Active rules & blessings */}
            {(snapshot.activeRules.length > 0 || state.blessings.length > 0) && (
              <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#f2c66d]">
                <span className="inline-flex items-center gap-1 text-[#d9d0e6]">
                  <Sparkles className="w-3 h-3 text-[#f2c66d]" />
                  กติกา/พรที่ทำงาน:
                </span>
                {snapshot.activeRules.map((rk) => (
                  <span key={rk}>{RULE_LABELS[rk] ?? rk}</span>
                ))}
                {state.blessings.map((bid) => (
                  <span key={bid} style={{ color: BLESSINGS[bid]?.color ?? '#f2c66d' }}>
                    {BLESSINGS[bid]?.name}
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right sidebar: Enemy Preview + Kingdom Power + Battle Trigger */}
        <aside className="lg:col-span-4 flex flex-col gap-3.5 min-w-0">
          {/* Enemy card */}
          {enemyDef && (
            <section
              aria-label="ข้อมูลศัตรูรอบนี้"
              className={`ornate-panel rounded-2xl p-4 border ${
                enemyDef.isBoss ? 'border-[#f7c552]/70' : 'border-[#d94a54]/35'
              }`}
            >
              <div className="flex items-start gap-3">
                <EnemyEmblem
                  color={enemyDef.color}
                  accent={enemyDef.accent}
                  isBoss={enemyDef.isBoss}
                  className="w-13 h-13 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold" style={{ color: enemyDef.isBoss ? '#f7c552' : enemyDef.accent }}>
                    {enemyDef.realmTitle} · {enemyDef.strategyLabel}
                  </div>
                  <h2 className="font-display font-bold text-base text-[#f8eed7] truncate">
                    {enemyDef.name}
                  </h2>
                  <div className="text-[11px] text-[#b9afc8]">
                    ฝ่าย{FACTIONS[enemyDef.faction]?.shortName}
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
                <div className="p-2 rounded-lg bg-[#2a1720] border border-[#d94a54]/25">
                  <div className="text-[10px] text-[#d6a7ad]">HP</div>
                  <div className="font-bold text-sm text-[#ffb4ba]">{state.activeEnemy.hp}</div>
                </div>
                <div className="p-2 rounded-lg bg-[#2a1a17] border border-[#e06d3b]/25">
                  <div className="text-[10px] text-[#d6b2a3]">โจมตี</div>
                  <div className="font-bold text-sm text-[#ffc29c]">
                    {Math.max(2, state.activeEnemy.atk - snapshot.enemyAtkDebuff)}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-[#1d202e] border border-[#6ca0dc]/25">
                  <div className="text-[10px] text-[#a6b8d1]">เกราะ</div>
                  <div className="font-bold text-sm text-[#c4dbff]">{state.activeEnemy.def}</div>
                </div>
              </div>

              <div className="mt-3 space-y-1.5 text-xs">
                <div className="p-2.5 rounded-lg bg-black/30 border border-white/10">
                  <div className="text-[#ffcf87] font-semibold">ความสามารถศัตรู: {enemyDef.specialName}</div>
                  <p className="text-[#dfd7e8] mt-0.5 leading-snug">{enemyDef.specialDesc}</p>
                </div>
                <p className="text-[11px] text-[#9fe8c4] leading-snug px-1">
                  คำใบ้กลยุทธ์: {enemyDef.hint}
                </p>
              </div>
            </section>
          )}

          {/* Kingdom Power & Combos */}
          <section aria-label="พลังรบและคอมโบอาณาจักร" className="ornate-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-sm sm:text-base text-[#f8eed7]">
                กำลังรบอาณาจักร
              </h2>
              <span className="text-[11px] text-[#b9afc8] tabular-nums">
                {snapshot.activeCombos.length} คอมโบทำงาน
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
              <div className="p-2.5 rounded-lg bg-white/5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[#d6cde2]">
                  <ResourceIcon kind="atk" className="w-4 h-4" /> โจมตี
                </span>
                <strong className="text-base text-[#ffb58a]">{snapshot.totalAtk}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-white/5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[#d6cde2]">
                  <ResourceIcon kind="def" className="w-4 h-4" /> ป้องกัน
                </span>
                <strong className="text-base text-[#a8cff5]">{snapshot.totalDef}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-white/5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[#d6cde2]">
                  <ResourceIcon kind="shield" className="w-4 h-4" /> โล่เริ่มต้น
                </span>
                <strong className="text-base text-[#9bd8ff]">{snapshot.startShield}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-white/5 flex items-center justify-between">
                <span className="text-[#d6cde2]">ฟื้นฟู/เทิร์น</span>
                <strong className="text-base text-[#8ee6b5]">+{snapshot.healPerTurn}</strong>
              </div>
            </div>

            {snapshot.armorPierce > 0 && (
              <div className="text-xs text-[#ffd28f]">ทะลุเกราะศัตรู: +{snapshot.armorPierce}</div>
            )}

            {/* Combo breakdown */}
            {snapshot.activeCombos.length > 0 && (
              <div className="border-t border-white/10 pt-2.5">
                <button
                  type="button"
                  onClick={() => setShowAllCombos((v) => !v)}
                  aria-expanded={showAllCombos}
                  className="w-full flex items-center justify-between text-xs font-semibold text-[#f2c66d] cursor-pointer"
                >
                  <span>รายละเอียดคอมโบที่กำลังทำงาน</span>
                  {showAllCombos ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                <div className="mt-2 space-y-1.5 text-[11px] max-h-40 overflow-y-auto">
                  {(showAllCombos ? snapshot.activeCombos : snapshot.activeCombos.slice(0, 3)).map((c, i) => (
                    <div key={i} className="flex items-start justify-between gap-2 text-[#e6dfd1]">
                      <span className="truncate">· {c.label} ({c.source})</span>
                      <span className="text-[#7ef2b6] font-semibold shrink-0">{c.detail}</span>
                    </div>
                  ))}
                  {!showAllCombos && snapshot.activeCombos.length > 3 && (
                    <div className="text-[#a99fbe]">และอีก {snapshot.activeCombos.length - 3} รายการ...</div>
                  )}
                </div>
              </div>
            )}

            {/* Unlocked faction pools */}
            <div className="border-t border-white/10 pt-2.5 text-[11px] text-[#b9afc8]">
              ฝ่ายที่ปลดล็อกในสำรับ:{' '}
              <span className="text-[#e6dfd1]">
                {state.unlockedFactionPools.map((fid) => FACTIONS[fid]?.shortName).join(' · ')}
              </span>
            </div>

            <button
              type="button"
              onClick={onStartBattle}
              disabled={!battleGate.ok}
              className={`w-full py-3.5 px-5 rounded-xl font-display font-bold text-sm sm:text-base flex items-center justify-center gap-2 whitespace-nowrap transition-all ${
                battleGate.ok
                  ? 'ornate-btn-primary cursor-pointer'
                  : 'bg-[#2a2438] text-[#9c91b5] border border-white/10 cursor-not-allowed opacity-75'
              }`}
            >
              <Swords className="w-5 h-5" />
              <span>
                {state.phase === 'battle'
                  ? 'กำลังต่อสู้...'
                  : battleGate.ok
                    ? `เริ่มการต่อสู้รอบที่ ${state.round}`
                    : `ใช้/ขายการ์ดอีก ${battleGate.cardsOver} ใบ`}
              </span>
            </button>
            {!battleGate.ok && state.phase === 'playing' && (
              <p className="text-[11px] text-[#ffcf87] text-center -mt-1.5">
                {battleGate.reason}
              </p>
            )}
          </section>
        </aside>
      </main>
    </div>
  );
};
