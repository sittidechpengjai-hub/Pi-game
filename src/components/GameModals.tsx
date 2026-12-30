import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Cloud,
  CloudOff,
  Download,
  FastForward,
  Flame,
  HardDrive,
  LogOut,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Swords,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CARD_MAP } from '../game/data/cards';
import { ENEMY_MAP } from '../game/data/enemies';
import { FACTIONS, RARITY_META, TERRAIN_META } from '../game/data/factions';
import { LEADER_MAP } from '../game/data/leaders';
import { formatSavedTimeThai } from '../game/storage';
import {
  BattleSummary,
  BoardCell,
  CardDef,
  ComputedCardStats,
  GameEventDef,
  GameSettings,
  GameState,
  PendingPlacement,
  PlacedCard,
  Resources,
  RewardOption,
  UnlockNotification,
} from '../game/types';
import { getCardCategory } from '../game/rules';
import { CostChips, CATEGORY_META, TIMING_LABELS, TYPE_LABELS } from './CardVisual';
import { PixelBattleCanvas } from './PixelBattleCanvas';
import { CardSceneArt, EnemyEmblem, FactionCrestMark, LeaderPortrait, ResourceIcon } from './RealmArt';

const ModalShell: React.FC<{
  title: string;
  subtitle?: string;
  onClose?: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, onClose, maxWidth = 'max-w-lg', children }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 overflow-y-auto"
    role="dialog"
    aria-modal="true"
    aria-label={title}
  >
    <div
      className={`ornate-panel animate-fade-in w-full ${maxWidth} rounded-2xl p-4 sm:p-6 my-auto max-h-[92vh] overflow-y-auto`}
    >
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
        <div className="min-w-0">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#f8eed7]">{title}</h2>
          {subtitle && <p className="text-xs text-[#b9afc8] mt-0.5">{subtitle}</p>}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#d9d0e6] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <div className="mt-4">{children}</div>
    </div>
  </div>
);

export const CardDetailModal: React.FC<{
  card: CardDef;
  effectiveCost: Resources;
  placed?: PlacedCard;
  cell?: BoardCell;
  computed?: ComputedCardStats;
  upgradeInfo?: {
    canUpgrade: boolean;
    cost: Resources;
    reason?: string;
    maxLevel: boolean;
  };
  onUpgrade?: () => void;
  onClose: () => void;
}> = ({ card, effectiveCost, placed, cell, computed, upgradeInfo, onUpgrade, onClose }) => {
  const faction = FACTIONS[card.faction];
  const rarity = RARITY_META[card.rarity];
  const category = getCardCategory(card);
  const catMeta = CATEGORY_META[category];

  return (
    <ModalShell
      title={card.name}
      subtitle={`${faction.name} · ${catMeta.label} · ${rarity.label} · ${TIMING_LABELS[card.timing]}`}
      onClose={onClose}
    >
      <div
        className="relative h-28 sm:h-32 w-full rounded-xl overflow-hidden border mb-4"
        style={{ borderColor: `${faction.accent}66` }}
      >
        <CardSceneArt iconKey={card.iconKey} faction={card.faction} className="w-full h-full" />
        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#120e1b]/95 via-[#120e1b]/45 to-transparent pointer-events-none" />
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/60 border border-white/15 backdrop-blur-xs">
          <FactionCrestMark faction={card.faction} className="w-4 h-4 shrink-0" />
          <span className="text-[11px] font-semibold" style={{ color: faction.accent }}>
            ฝ่าย{faction.shortName}
          </span>
        </div>
        <div
          className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/65 border text-[11px] font-semibold"
          style={{ borderColor: `${rarity.color}88`, color: rarity.color }}
        >
          {rarity.label}
        </div>
        <div className="absolute bottom-2 left-3 flex items-center gap-2 text-xs font-medium text-[#f2ebdc]/90">
          <span
            className="px-1.5 py-0.5 rounded border text-[10.5px] font-bold"
            style={{ color: catMeta.color, backgroundColor: catMeta.bg, borderColor: catMeta.border }}
          >
            {catMeta.label}
          </span>
          <span>{TYPE_LABELS[card.type]} · {TIMING_LABELS[card.timing]}</span>
        </div>
      </div>

      <div className="space-y-2.5">
        <p className="text-sm text-[#f2ebdc] leading-relaxed">{card.description}</p>
        {card.bonusHint && (
          <p className="text-xs text-[#f2c66d]">เงื่อนไขโบนัส: {card.bonusHint}</p>
        )}
        {card.effects.drawCards ? (
          <p className="text-xs text-[#d4bdff] font-medium">
            ความสามารถเสกการ์ด: จั่วการ์ดเพิ่มเข้ามือ +{card.effects.drawCards} ใบเมื่อผ่านเงื่อนไข
          </p>
        ) : null}
        {card.effects.specialEffectLabel && (
          <div className="px-2.5 py-1.5 rounded-lg bg-[#2e1e47]/85 border border-[#c9b5ff]/55 text-xs text-[#f0e3ff] font-semibold">
            ✦ เอฟเฟกต์พิเศษ: {card.effects.specialEffectLabel}
          </div>
        )}
        <div className="flex items-center gap-3 pt-1">
          <span className="text-xs text-[#b9afc8]">ค่าใช้จ่าย:</span>
          <CostChips cost={effectiveCost} hpCost={card.effects.hpCost} />
        </div>
        {card.isOneShot && (
          <div className="text-xs text-[#ffb4ba]">การ์ดใช้ครั้งเดียว — จะไม่สามารถใช้ซ้ำในแคมเปญนี้ได้</div>
        )}
        {card.isRuleChanger && (
          <div className="text-xs text-[#f7c552]">เปลี่ยนกติกา: {card.effects.ruleModifierLabel ?? 'ปรับเงื่อนไขสนามรบ'}</div>
        )}
      </div>

      {placed && cell && computed && (
        <div className="mt-4 pt-4 border-t border-white/10 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[#e6dfd1]">
            <span>ตำแหน่งบนกระดาน: แถว {cell.row + 1}, คอลัมน์ {cell.col + 1} ({TERRAIN_META[cell.terrain].label})</span>
            <span className="text-[#f2c66d] font-semibold">ระดับ {placed.level}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 tabular-nums">
            <div className="px-3 py-2 rounded-lg bg-white/5">โจมตีรวม: <strong className="text-[#ffb58a]">{computed.atk}</strong></div>
            <div className="px-3 py-2 rounded-lg bg-white/5">ป้องกันรวม: <strong className="text-[#a8cff5]">{computed.def}</strong></div>
            <div className="px-3 py-2 rounded-lg bg-white/5">ฟื้นฟู/เทิร์น: <strong className="text-[#8ee6b5]">{computed.heal}</strong></div>
            <div className="px-3 py-2 rounded-lg bg-white/5">เหรียญ/รอบ: <strong className="text-[#f7d88b]">+{computed.goldIncome}</strong></div>
            <div className="px-3 py-2 rounded-lg bg-white/5">เสบียง/รอบ: <strong className="text-[#8ee6b5]">+{computed.foodIncome}</strong></div>
            <div className="px-3 py-2 rounded-lg bg-white/5">มานา/รอบ: <strong className="text-[#c9b5ff]">+{computed.manaIncome}</strong></div>
          </div>

          {category === 'building' && upgradeInfo && (
            <div className="mt-3 p-3 rounded-xl bg-[#241c13] border border-[#f2c66d]/40 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="font-display font-bold text-sm text-[#ffe294]">
                  {upgradeInfo.maxLevel
                    ? 'สิ่งก่อสร้างอยู่ระดับสูงสุดแล้ว'
                    : `อัปเกรดเป็น Lv.${placed.level + 1}`}
                </div>
                {!upgradeInfo.maxLevel && (
                  <div className="flex items-center gap-2 text-[#d8cfe6]">
                    <span>ค่าอัปเกรด:</span>
                    <CostChips cost={upgradeInfo.cost} />
                  </div>
                )}
                {!upgradeInfo.canUpgrade && upgradeInfo.reason && (
                  <div className="text-[11px] text-[#ffb4ba]">{upgradeInfo.reason}</div>
                )}
              </div>
              {!upgradeInfo.maxLevel && onUpgrade && (
                <button
                  type="button"
                  disabled={!upgradeInfo.canUpgrade}
                  onClick={onUpgrade}
                  className={`px-4 py-2 rounded-lg font-display font-bold text-xs whitespace-nowrap transition-all ${
                    upgradeInfo.canUpgrade
                      ? 'ornate-btn-primary cursor-pointer'
                      : 'bg-[#2e2638] text-[#9b91b0] border border-white/10 cursor-not-allowed opacity-70'
                  }`}
                >
                  อัปเกรด Lv.{placed.level + 1}
                </button>
              )}
            </div>
          )}

          {(computed.terrainNotes.length > 0 || computed.comboNotes.length > 0 || computed.auraNotes.length > 0) && (
            <div className="space-y-1.5 pt-1">
              <div className="text-[#f2c66d] font-semibold">โบนัสที่ทำงานอยู่</div>
              {computed.terrainNotes.map((t, i) => (
                <div key={`t-${i}`} className="text-[#9fe8c4]">· {t}</div>
              ))}
              {computed.comboNotes.map((c, i) => (
                <div key={`c-${i}`} className="text-[#fce29f]">· {c.label}: {c.detail}</div>
              ))}
              {computed.auraNotes.map((a, i) => (
                <div key={`a-${i}`} className="text-[#b8dbff]">· {a}</div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2 rounded-lg bg-[#2c2540] hover:bg-[#3a3154] text-sm text-[#f6efe2] cursor-pointer"
        >
          ปิด
        </button>
      </div>
    </ModalShell>
  );
};

export const ConfirmPlacementModal: React.FC<{
  pending: PendingPlacement;
  currentResources: Resources;
  currentHp: number;
  terrainLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ pending, currentResources, currentHp, terrainLabel, onConfirm, onCancel }) => {
  const card = CARD_MAP[pending.cardId];
  if (!card) return null;
  const afterGold = currentResources.gold - pending.cost.gold;
  const afterFood = currentResources.food - pending.cost.food;
  const afterMana = currentResources.mana - pending.cost.mana;
  const afterHp = currentHp - pending.hpCost;

  return (
    <ModalShell
      title={pending.isSpell ? `ยืนยันร่ายเวท: ${card.name}` : `ยืนยันการวาง: ${card.name}`}
      subtitle={
        pending.isSpell
          ? 'ตรวจสอบทรัพยากรก่อนใช้เวทมนตร์'
          : `ตำแหน่งแถว ${pending.row + 1}, คอลัมน์ ${pending.col + 1} (${terrainLabel ?? 'ที่ราบ'})`
      }
      onClose={onCancel}
      maxWidth="max-w-md"
    >
      <p className="text-sm text-[#ebe4d6] leading-relaxed">{card.description}</p>

      <div className="mt-4 p-3 rounded-xl bg-black/30 border border-white/10 space-y-2 text-xs tabular-nums">
        <div className="text-[#b9afc8] font-semibold">ผลกระทบต่อทรัพยากร</div>
        <div className="grid grid-cols-2 gap-2">
          <div>เหรียญ: {currentResources.gold} → <strong className="text-[#f7d88b]">{afterGold}</strong></div>
          <div>เสบียง: {currentResources.food} → <strong className="text-[#8ee6b5]">{afterFood}</strong></div>
          <div>มานา: {currentResources.mana} → <strong className="text-[#c9b5ff]">{afterMana}</strong></div>
          {pending.hpCost > 0 && (
            <div>พลังชีวิตเมือง: {currentHp} → <strong className="text-[#ff9ea5]">{afterHp}</strong></div>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg bg-[#251f36] hover:bg-[#312947] text-sm text-[#dfd6eb] cursor-pointer"
        >
          ยกเลิก
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="ornate-btn-primary px-5 py-2 rounded-lg font-display font-bold text-sm cursor-pointer"
        >
          ยืนยัน{pending.isSpell ? 'ใช้เวท' : 'วางการ์ด'}
        </button>
      </div>
    </ModalShell>
  );
};

export const EventModal: React.FC<{
  event: GameEventDef;
  resources: Resources;
  cityHp: number;
  errorMsg?: string | null;
  onChoose: (choiceId: string) => void;
}> = ({ event, resources, cityHp, errorMsg, onChoose }) => (
  <ModalShell title={event.title} subtitle={event.subtitle} maxWidth="max-w-xl">
    <p className="text-sm text-[#ebe4d6] leading-relaxed">{event.description}</p>

    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs tabular-nums text-[#c9bfd8] bg-black/25 px-3 py-2 rounded-lg border border-white/10">
      <span>เหรียญ: <strong className="text-[#f7d88b]">{resources.gold}</strong></span>
      <span>เสบียง: <strong className="text-[#8ee6b5]">{resources.food}</strong></span>
      <span>มานา: <strong className="text-[#c9b5ff]">{resources.mana}</strong></span>
      <span>HP เมือง: <strong className="text-[#ff9ea5]">{cityHp}</strong></span>
    </div>

    {errorMsg && (
      <div className="mt-3 px-3 py-2 rounded-lg bg-[#381820] border border-[#d94a54]/50 text-xs text-[#ffb4ba]">
        {errorMsg}
      </div>
    )}

    <div className="mt-4 flex flex-col gap-2.5">
      {event.choices.map((ch) => {
        const cantAfford =
          (ch.costCheck?.gold && resources.gold < ch.costCheck.gold) ||
          (ch.costCheck?.food && resources.food < ch.costCheck.food) ||
          (ch.costCheck?.mana && resources.mana < ch.costCheck.mana) ||
          (ch.costCheck?.hp && cityHp <= ch.costCheck.hp);
        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => onChoose(ch.id)}
            disabled={Boolean(cantAfford)}
            className={`text-left p-3.5 rounded-xl border transition-colors ${
              cantAfford
                ? 'bg-[#1a1624] border-white/10 opacity-55 cursor-not-allowed'
                : 'bg-[#261f3a] hover:bg-[#332a4d] border-[#f2c66d]/35 hover:border-[#f2c66d] cursor-pointer'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-[#f8eed7]">{ch.label}</span>
              {ch.riskTag && <span className="text-[11px] text-[#ff9ea5] shrink-0">{ch.riskTag}</span>}
            </div>
            {cantAfford && (
              <div className="text-[11px] text-[#ff9ea5] mt-1">ทรัพยากรหรือ HP ไม่เพียงพอสำหรับทางเลือกนี้</div>
            )}
          </button>
        );
      })}
    </div>
  </ModalShell>
);

export const RewardModal: React.FC<{
  rewards: RewardOption[];
  round: number;
  onClaim: (rewardId: string) => void;
}> = ({ rewards, round, onClaim }) => (
  <ModalShell
    title={`เลือกรางวัลหลังชัยชนะ (รอบที่ ${round})`}
    subtitle="เลือก 1 รางวัลเพื่อเสริมอาณาจักรก่อนเข้าสู่รอบถัดไป"
    maxWidth="max-w-3xl"
  >
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {rewards.map((rew, idx) => {
        const card = rew.cardId ? CARD_MAP[rew.cardId] : null;
        const faction = card ? FACTIONS[card.faction] : null;
        const rarity = card ? RARITY_META[card.rarity] : null;
        const themeBorder = faction ? `${faction.accent}70` : rew.kind === 'heal' ? '#3fb07a80' : rew.kind === 'upgrade' ? '#8b68f280' : '#f2c66d66';
        const themeBg =
          rew.kind === 'heal'
            ? 'from-[#18382a] via-[#12241c] to-[#0f1719]'
            : rew.kind === 'upgrade'
              ? 'from-[#2e1e4f] via-[#1d1532] to-[#110e1b]'
              : rew.kind === 'expand'
                ? 'from-[#1e3547] via-[#152430] to-[#0f151d]'
                : 'from-[#3f3018] via-[#241b12] to-[#140f17]';

        return (
          <button
            key={rew.id}
            type="button"
            onClick={() => onClaim(rew.id)}
            style={{ animationDelay: `${idx * 70}ms`, borderColor: themeBorder }}
            className="animate-reward-in group text-left rounded-2xl bg-[#1d182b] hover:bg-[#272039] border overflow-hidden transition-transform duration-150 hover:-translate-y-1 focus:outline-none focus:ring-2 focus:ring-[#f2c66d] cursor-pointer flex flex-col shadow-[0_10px_24px_rgba(0,0,0,0.4)]"
          >
            {/* Visual banner */}
            {card && faction && rarity ? (
              <div className="relative h-24 w-full overflow-hidden border-b border-white/10">
                <CardSceneArt iconKey={card.iconKey} faction={card.faction} className="w-full h-full transition-transform duration-200 group-hover:scale-105" />
                <div className="absolute top-2 left-2 flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/60 border border-white/15">
                  <FactionCrestMark faction={card.faction} className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-[10px] font-semibold" style={{ color: faction.accent }}>
                    {faction.shortName}
                  </span>
                </div>
                <span
                  className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/65 border text-[10px] font-semibold"
                  style={{ borderColor: `${rarity.color}88`, color: rarity.color }}
                >
                  {rarity.label}
                </span>
              </div>
            ) : (
              <div className={`relative h-24 w-full bg-gradient-to-br ${themeBg} flex items-center justify-center border-b border-white/10 overflow-hidden`}>
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(242,198,109,0.22),transparent_65%)] pointer-events-none" />
                {rew.kind === 'resources' && (
                  <div className="flex items-center gap-2.5">
                    <ResourceIcon kind="gold" className="w-9 h-9 drop-shadow" />
                    <ResourceIcon kind="food" className="w-8 h-8 drop-shadow" />
                    <ResourceIcon kind="mana" className="w-8 h-8 drop-shadow" />
                  </div>
                )}
                {rew.kind === 'heal' && (
                  <ResourceIcon kind="hp" className="w-11 h-11 drop-shadow transition-transform duration-200 group-hover:scale-110" />
                )}
                {rew.kind === 'upgrade' && (
                  <Sparkles className="w-10 h-10 text-[#cbb5ff] drop-shadow transition-transform duration-200 group-hover:scale-110" />
                )}
                {rew.kind === 'expand' && (
                  <Award className="w-10 h-10 text-[#8ed4ff] drop-shadow transition-transform duration-200 group-hover:scale-110" />
                )}
                {rew.kind !== 'resources' && rew.kind !== 'heal' && rew.kind !== 'upgrade' && rew.kind !== 'expand' && (
                  <Award className="w-10 h-10 text-[#f2c66d]" />
                )}
              </div>
            )}

            {/* Details */}
            <div className="p-3.5 flex-1 flex flex-col justify-between gap-1.5">
              <div>
                <div className="font-display font-bold text-sm sm:text-base text-[#f8eed7] leading-snug">
                  {rew.title}
                </div>
                <p className="text-xs text-[#d6cde3] mt-1 leading-snug">{rew.subtitle}</p>
              </div>
              <div className="pt-1 flex items-center justify-between text-[11px] font-medium">
                {faction ? (
                  <span style={{ color: faction.accent }}>เพิ่มเข้ามือการ์ดรอบถัดไป</span>
                ) : (
                  <span className="text-[#f2c66d]">รับผลทันที</span>
                )}
                <span className="text-[#f8eed7]/75 group-hover:text-[#f2c66d] transition-colors">เลือก →</span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  </ModalShell>
);

export const BattleModal: React.FC<{
  summary: BattleSummary;
  speed: 'normal' | 'fast';
  leaderId?: string;
  onProceed: () => void;
}> = ({ summary, speed, leaderId, onProceed }) => {
  const [visibleCount, setVisibleCount] = useState(1);
  const logRef = useRef<HTMLDivElement | null>(null);
  const enemyDef = ENEMY_MAP[summary.enemyId];
  const leaderDef = leaderId ? LEADER_MAP[leaderId] : undefined;
  const stepDelay = speed === 'fast' ? 220 : 520;
  const done = visibleCount >= summary.steps.length;

  useEffect(() => {
    setVisibleCount(1);
  }, [summary]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [visibleCount]);

  useEffect(() => {
    if (done) return;
    const t = window.setTimeout(() => {
      setVisibleCount((c) => Math.min(summary.steps.length, c + 1));
    }, stepDelay);
    return () => window.clearTimeout(t);
  }, [visibleCount, done, stepDelay, summary.steps.length]);

  const currentStep = summary.steps[Math.min(visibleCount - 1, summary.steps.length - 1)];
  const playerAttacking = currentStep.actor === 'player' && Boolean(currentStep.damageToEnemy);
  const enemyAttacking = currentStep.actor === 'enemy' && Boolean(currentStep.damageToPlayer);

  return (
    <ModalShell
      title={summary.enemyIsBoss ? `ศึกบอส: ${summary.enemyName}` : `บันทึกการรบรอบที่ ${summary.round}: ${summary.enemyName}`}
      subtitle="ระบบคำนวณอัตโนมัติพร้อมคำอธิบายเหตุการณ์ทุกเทิร์น"
      maxWidth="max-w-2xl"
    >
      {/* Animated 2D + Pixel Mini Battle Arena */}
      <div className="mb-3 space-y-2">
        <PixelBattleCanvas
          playerColor={leaderDef?.color ?? '#3b82f6'}
          playerAccent={leaderDef?.accent ?? '#f2c66d'}
          enemyColor={enemyDef?.color ?? '#c94a54'}
          enemyAccent={enemyDef?.accent ?? '#ffb4ba'}
          enemyIsBoss={summary.enemyIsBoss}
          currentStep={currentStep}
          stepIndex={visibleCount - 1}
          done={done}
          won={summary.won}
        />
      </div>

      {/* Compact VS Clash Header */}
      <div className="relative rounded-2xl border border-[#f2c66d]/25 bg-[radial-gradient(ellipse_at_center,rgba(217,164,65,0.12),rgba(14,11,22,0.92)_72%)] px-3 pt-3 pb-2.5 sm:px-5 mb-3">
        <div className="flex items-center justify-between gap-2">
          {/* Player Fighter */}
          <div className="relative flex flex-col items-center gap-1 min-w-[78px] sm:min-w-[96px]">
            <div
              key={`p-${visibleCount}`}
              className={`relative rounded-xl border p-1 bg-[#141d28] ${
                playerAttacking
                  ? 'animate-lunge-right border-[#57cf92] shadow-[0_0_18px_rgba(61,179,122,0.45)]'
                  : enemyAttacking
                    ? 'animate-hit-shake border-[#e05763]'
                    : 'border-[#5da8e8]/45'
              }`}
            >
              {leaderDef ? (
                <LeaderPortrait leader={leaderDef} className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg" />
              ) : (
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-[#1d2c3d] flex items-center justify-center">
                  <ResourceIcon kind="shield" className="w-9 h-9" />
                </div>
              )}
              {enemyAttacking && (
                <span
                  key={`dmg-p-${visibleCount}`}
                  className="animate-damage-float absolute -top-2 -right-2 px-1.5 py-0.5 rounded-md bg-[#b32b37] border border-[#ffb4ba] text-[11px] font-bold text-white tabular-nums pointer-events-none"
                >
                  -{currentStep.damageToPlayer}
                </span>
              )}
              {Boolean(currentStep.healPlayer) && (
                <span
                  key={`heal-p-${visibleCount}`}
                  className="animate-damage-float absolute -top-2 -left-2 px-1.5 py-0.5 rounded-md bg-[#1f754d] border border-[#8ee6b5] text-[11px] font-bold text-[#e6fff2] tabular-nums pointer-events-none"
                >
                  +{currentStep.healPlayer}
                </span>
              )}
            </div>
            <span className="text-[11px] font-semibold text-[#cbe6ff] truncate max-w-[110px]">
              {leaderDef?.name ?? 'เมืองของคุณ'}
            </span>
          </div>

          {/* Center VS Swords */}
          <div className="flex flex-col items-center justify-center gap-1 shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#241b2e] border border-[#f2c66d]/40 flex items-center justify-center text-[#f2c66d]">
              <Swords className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <span className="text-[10px] font-display font-bold tracking-wider text-[#f2c66d]/90 uppercase">
              เทิร์น {currentStep.turn}
            </span>
          </div>

          {/* Enemy Fighter */}
          <div className="relative flex flex-col items-center gap-1 min-w-[78px] sm:min-w-[96px]">
            <div
              key={`e-${visibleCount}`}
              className={`relative rounded-xl border p-1 bg-[#26141d] ${
                enemyAttacking
                  ? 'animate-lunge-left border-[#ff8f99] shadow-[0_0_18px_rgba(217,74,84,0.45)]'
                  : playerAttacking
                    ? 'animate-hit-shake border-[#f2c66d]'
                    : 'border-[#d94a54]/45'
              }`}
            >
              <EnemyEmblem
                color={enemyDef?.color ?? '#c94a54'}
                accent={enemyDef?.accent ?? '#ffb4ba'}
                isBoss={summary.enemyIsBoss}
                className="w-14 h-14 sm:w-16 sm:h-16"
              />
              {playerAttacking && (
                <span
                  key={`dmg-e-${visibleCount}`}
                  className="animate-damage-float absolute -top-2 -left-2 px-1.5 py-0.5 rounded-md bg-[#c97e18] border border-[#ffe29e] text-[11px] font-bold text-[#1d1206] tabular-nums pointer-events-none"
                >
                  -{currentStep.damageToEnemy}
                </span>
              )}
            </div>
            <span className="text-[11px] font-semibold text-[#ffd0d4] truncate max-w-[116px]">
              {summary.enemyName}
            </span>
          </div>
        </div>
      </div>

      {/* Animated VS health bars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <div className="p-3 rounded-xl bg-[#18212b] border border-[#5da8e8]/35">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-[#cbe6ff]">เมืองของคุณ</span>
            <span className="tabular-nums text-[#f6efe2]">
              HP {currentStep.playerHpAfter}
              {currentStep.playerShieldAfter > 0 ? ` · โล่ ${currentStep.playerShieldAfter}` : ''}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-black/45 overflow-hidden">
            <div
              className="h-full bg-[#46c289] transition-all duration-300"
              style={{
                width: `${Math.max(0, Math.min(100, (currentStep.playerHpAfter / Math.max(1, summary.steps[0].playerHpAfter)) * 100))}%`,
              }}
            />
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#2a1720] border border-[#d94a54]/40">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-[#ffd0d4] flex items-center gap-1.5 min-w-0 truncate">
              <EnemyEmblem color={enemyDef?.color ?? '#c94a54'} accent={enemyDef?.accent ?? '#ffb4ba'} isBoss={summary.enemyIsBoss} className="w-4 h-4 shrink-0" />
              <span className="truncate">{summary.enemyName}</span>
            </span>
            <span className="tabular-nums text-[#f6efe2] shrink-0">
              HP {currentStep.enemyHpAfter}
              {currentStep.enemyShieldAfter > 0 ? ` · โล่ ${currentStep.enemyShieldAfter}` : ''}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-black/45 overflow-hidden">
            <div
              className="h-full bg-[#e05763] transition-all duration-300"
              style={{
                width: `${Math.max(0, Math.min(100, (currentStep.enemyHpAfter / Math.max(1, summary.enemyStartPower.hp)) * 100))}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Step-by-step log */}
      <div ref={logRef} className="max-h-64 overflow-y-auto space-y-2 pr-1 scroll-smooth">
        {summary.steps.slice(0, visibleCount).map((step, i) => (
          <div
            key={i}
            className={`p-2.5 rounded-lg border text-xs animate-fade-in ${
              step.tag === 'boss' || step.tag === 'ko'
                ? 'bg-[#36221b] border-[#f2c66d]/50'
                : step.actor === 'player'
                  ? 'bg-[#1a2826] border-[#3fb07a]/35'
                  : step.actor === 'enemy'
                    ? 'bg-[#2c1a24] border-[#d94a54]/35'
                    : 'bg-white/5 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between gap-2 font-semibold text-[#f8eed7]">
              <span className="flex items-center gap-1.5">
                {step.actor === 'player' && <Swords className="w-3.5 h-3.5 text-[#57cf92]" />}
                {step.actor === 'enemy' && <Flame className="w-3.5 h-3.5 text-[#ff8f99]" />}
                {step.actor === 'system' && <Sparkles className="w-3.5 h-3.5 text-[#f2c66d]" />}
                {step.title}
              </span>
              {step.damageToEnemy ? <span className="text-[#8ee6b5] tabular-nums">-{step.damageToEnemy} ศัตรู</span> : null}
              {step.damageToPlayer ? <span className="text-[#ff9ea5] tabular-nums">-{step.damageToPlayer} เมือง</span> : null}
            </div>
            <p className="text-[#dcd4e6] mt-0.5 leading-snug">{step.detail}</p>
          </div>
        ))}
      </div>

      {done && (
        <div
          className={`mt-4 p-3.5 rounded-xl border ${
            summary.won
              ? 'bg-[#172b22] border-[#3fb07a]/50'
              : summary.rewound
                ? 'bg-[#2a1f44] border-[#c9b5ff]/65'
                : 'bg-[#331720] border-[#d94a54]/50'
          }`}
        >
          <div className="font-display font-bold text-base text-[#f8eed7]">
            {summary.won
              ? 'ชัยชนะ! อาณาจักรของคุณยืนหยัดได้อย่างแข็งแกร่ง'
              : summary.rewound
                ? 'ย้อนเวลาสำเร็จ! ตราผนึกคุ้มครองอาณาจักรของคุณไว้'
                : 'พ่ายแพ้... กำแพงเมืองไม่อาจต้านทานได้'}
          </div>
          {summary.rewound && summary.rewindNote && (
            <p className="mt-1 text-xs text-[#e5d4ff] font-medium">{summary.rewindNote}</p>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#e5ddec] tabular-nums">
            <span>ดาเมจที่ทำได้: {summary.totalDamageDealt}</span>
            <span>เสียหายเข้าเมือง: {summary.damageTakenToCity}</span>
            <span>จำนวนเทิร์น: {summary.turnsTaken}</span>
            {summary.won && (
              <span className="text-[#f7d88b]">
                รางวัลและรายได้: +{summary.rewardsEarned.gold} เหรียญ / +{summary.rewardsEarned.food} เสบียง / +{summary.rewardsEarned.mana} มานา
              </span>
            )}
            {(summary.resourceLost.gold > 0 || summary.resourceLost.food > 0) && (
              <span className="text-[#ff9ea5]">
                ถูกปล้น: -{summary.resourceLost.gold} เหรียญ / -{summary.resourceLost.food} เสบียง
              </span>
            )}
          </div>
        </div>
      )}

      <div className="mt-4 flex items-center justify-end gap-2.5">
        {!done && (
          <button
            type="button"
            onClick={() => setVisibleCount(summary.steps.length)}
            className="px-4 py-2 rounded-lg bg-[#2a233d] hover:bg-[#382f52] text-sm text-[#e8dfee] flex items-center gap-1.5 cursor-pointer"
          >
            <FastForward className="w-4 h-4" />
            <span>ข้ามไปยังผลสรุป</span>
          </button>
        )}
        {done && (
          <button
            type="button"
            onClick={onProceed}
            className="ornate-btn-primary px-6 py-2.5 rounded-xl font-display font-bold text-sm cursor-pointer"
          >
            {summary.won
              ? 'รับรางวัลและไปต่อ'
              : summary.rewound
                ? 'ย้อนเวลากลับรอบเดิม'
                : 'ดูสรุปการเดินทาง'}
          </button>
        )}
      </div>
    </ModalShell>
  );
};

export const UnlockModal: React.FC<{
  unlocks: UnlockNotification[];
  onClose: () => void;
}> = ({ unlocks, onClose }) => (
  <ModalShell title="ปลดล็อกรางวัลใหม่!" subtitle="ความสำเร็จของคุณเปิดเส้นทางใหม่ในเกม" maxWidth="max-w-md">
    <div className="space-y-2.5">
      {unlocks.map((u) => (
        <div
          key={u.id}
          className="p-3.5 rounded-xl bg-[#251f38] border"
          style={{ borderColor: u.color }}
        >
          <div className="font-display font-bold text-sm" style={{ color: u.color }}>
            {u.title}
          </div>
          <p className="text-xs text-[#e0d8ea] mt-1">{u.subtitle}</p>
        </div>
      ))}
    </div>
    <div className="mt-5 flex justify-end">
      <button type="button" onClick={onClose} className="ornate-btn-primary px-5 py-2 rounded-lg font-display font-bold text-sm cursor-pointer">
        ยอดเยี่ยม!
      </button>
    </div>
  </ModalShell>
);

export const OutcomeModal: React.FC<{
  state: GameState;
  onEnterEndless: () => void;
  onPlayAgain: () => void;
  onBackTitle: () => void;
}> = ({ state, onEnterEndless, onPlayAgain, onBackTitle }) => {
  const won = state.phase === 'victory';
  return (
    <ModalShell
      title={won ? 'ชัยชนะเหนือบัลลังก์เก้าอาณาจักร!' : 'อาณาจักรล่มสลาย'}
      subtitle={won ? 'คุณพิชิตทั้ง 24 รอบและปลดล็อกโหมดไร้ขีดจำกัด (Endless) แล้ว' : `ยุติการเดินทางที่รอบที่ ${state.round}`}
      maxWidth="max-w-lg"
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs tabular-nums">
        <div className="p-3 rounded-xl bg-white/5 border border-white/10">
          <div className="text-[#b9afc8]">รอบสูงสุด</div>
          <div className="font-display text-xl font-bold text-[#f2c66d]">{state.stats.highestRound}</div>
        </div>
        <div className="p-3 rounded-xl bg-white/5 border border-white/10">
          <div className="text-[#b9afc8]">ศึกที่ชนะ</div>
          <div className="font-display text-xl font-bold text-[#57cf92]">{state.stats.battlesWon}</div>
        </div>
        <div className="p-3 rounded-xl bg-white/5 border border-white/10">
          <div className="text-[#b9afc8]">บอสที่โค่น</div>
          <div className="font-display text-xl font-bold text-[#ffb58a]">{state.stats.bossesDefeated}</div>
        </div>
        <div className="p-3 rounded-xl bg-white/5 border border-white/10">
          <div className="text-[#b9afc8]">การ์ดที่วาง</div>
          <div className="font-display text-xl font-bold text-[#f6efe2]">{state.stats.cardsPlaced}</div>
        </div>
        <div className="p-3 rounded-xl bg-white/5 border border-white/10">
          <div className="text-[#b9afc8]">คอมโบสูงสุด</div>
          <div className="font-display text-xl font-bold text-[#c9b5ff]">{state.stats.combosTriggeredMax}</div>
        </div>
        <div className="p-3 rounded-xl bg-white/5 border border-white/10">
          <div className="text-[#b9afc8]">ดาเมจรวม</div>
          <div className="font-display text-xl font-bold text-[#9bd8ff]">{state.stats.totalDamageDealt}</div>
        </div>
      </div>

      <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
        {won && !state.isEndless && (
          <button
            type="button"
            onClick={onEnterEndless}
            className="ornate-btn-primary flex-1 py-2.5 px-4 rounded-xl font-display font-bold text-sm cursor-pointer"
          >
            ลุยต่อโหมด Endless
          </button>
        )}
        <button
          type="button"
          data-start="true"
          onClick={onPlayAgain}
          className={`${won && !state.isEndless ? 'bg-[#2a233d] hover:bg-[#382f52] text-[#f6efe2]' : 'ornate-btn-primary'} flex-1 py-2.5 px-4 rounded-xl font-display font-bold text-sm cursor-pointer`}
        >
          เล่นใหม่อีกครั้ง
        </button>
        <button
          type="button"
          onClick={onBackTitle}
          className="py-2.5 px-4 rounded-xl bg-[#201b2e] hover:bg-[#2c2540] text-sm text-[#ddd4e8] border border-white/15 cursor-pointer"
        >
          กลับหน้าแรก
        </button>
      </div>
    </ModalShell>
  );
};

export const HowToPlayModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <ModalShell title="วิธีเล่นบัลลังก์เก้าอาณาจักร" subtitle="สรุปกติกาสำคัญก่อนออกศึก" onClose={onClose} maxWidth="max-w-xl">
    <div className="space-y-3 text-xs sm:text-sm text-[#e6dfd1] leading-relaxed">
      <div>
        <strong className="text-[#f2c66d]">1. โครงสร้างแคมเปญ 24 รอบ</strong>
        <p>แบ่งเป็น 3 ช่วงหลัก พร้อมเหตุการณ์และพรจากผู้พิทักษ์ระหว่างทาง โดยรอบที่ 8, 16 และ 24 คือศึกบอส เมื่อชนะรอบที่ 24 จะปลดล็อกโหมด Endless</p>
      </div>
      <div>
        <strong className="text-[#f2c66d]">2. กระดาน 5×5 และภูมิประเทศ</strong>
        <p>เริ่มต้นเปิดพื้นที่ 3×3 กลางกระดาน ขยายได้สูงสุด 25 ช่อง แต่ละช่องมีภูมิประเทศ 2.5D พิกเซลมีชีวิต: ป่าเสริมพฤกษา (จำกัดสิ่งปลูกสร้างทั่วไป), เนินสูงเสริมยิงไกลและหอคอย, ลุ่มน้ำเพิ่มรายได้, ซากโบราณเพิ่มมานาและอักขระ</p>
      </div>
      <div>
        <strong className="text-[#f2c66d]">3. ประเภทการ์ดทั้ง 4 แบบ และกติกามือการ์ด</strong>
        <p>การ์ดแบ่งเป็น 4 ประเภท: สิ่งก่อสร้าง (อัปเกรดระดับได้), กองกำลัง, เวทมนตร์ และเครื่องราง คุณเก็บการ์ดไว้บนมือข้ามรอบได้ แต่ต้องเล่นหรือขายการ์ดให้เหลือไม่เกิน 2 ใบก่อนจึงจะเริ่มการต่อสู้ได้</p>
      </div>
      <div>
        <strong className="text-[#f2c66d]">4. ทรัพยากร 3 ชนิด (ไม่จำกัดเพดานคลัง)</strong>
        <p>เหรียญใช้สร้างและอัปเกรดสิ่งก่อสร้าง · เสบียงใช้จ้างกองกำลัง · มานาใช้ร่ายเวทมนตร์และเสกการ์ดเพิ่ม ทรัพยากรหายากขึ้นและไม่มีขีดจำกัดสูงสุด</p>
      </div>
      <div>
        <strong className="text-[#f2c66d]">5. การ์ดเปลี่ยนกติกาและฝ่ายข้ามสำรับ</strong>
        <p>เมื่อชนะศัตรู คุณจะปลดล็อกการ์ดจากฝ่ายคู่แข่งมาสร้างสำรับผสมได้ การ์ดบางใบและผู้นำบางคนเปลี่ยนกติกาเกมได้ เช่น สร้างบนป่าได้ แปลงมานาเป็นโล่ หรือแลก HP เมืองเป็นพลังโจมตี</p>
      </div>
    </div>
    <div className="mt-5 flex justify-end">
      <button type="button" onClick={onClose} className="ornate-btn-primary px-5 py-2 rounded-lg font-display font-bold text-sm cursor-pointer">
        เข้าใจแล้ว
      </button>
    </div>
  </ModalShell>
);

export const SaveConflictModal: React.FC<{
  localGame: GameState | null;
  localSavedAtMs: number;
  cloudGame: GameState | null;
  cloudSavedAtMs: number;
  onPickLocal: () => void;
  onPickCloud: () => void;
}> = ({ localGame, localSavedAtMs, cloudGame, cloudSavedAtMs, onPickLocal, onPickCloud }) => {
  const cloudIsNewer = cloudSavedAtMs >= localSavedAtMs;
  const renderSummary = (gs: GameState | null, savedAtMs: number) => {
    const leader = gs ? LEADER_MAP[gs.leaderId] : null;
    if (!gs) {
      return (
        <div className="space-y-1 text-xs text-[#c9bfd8]">
          <div className="text-sm font-semibold text-[#f6efe2]">ไม่มีรอบที่กำลังเล่น</div>
          <div>บันทึกล่าสุด: {formatSavedTimeThai(savedAtMs)}</div>
        </div>
      );
    }
    return (
      <div className="flex items-start gap-2.5">
        {leader && (
          <LeaderPortrait leader={leader} className="w-12 h-12 rounded-lg shrink-0 border border-white/15" />
        )}
        <div className="min-w-0 text-xs space-y-0.5 text-[#d8cfe6]">
          <div className="font-display font-bold text-sm text-[#f8eed7] truncate">
            {leader?.name ?? 'อาณาจักรของคุณ'}
          </div>
          <div className="tabular-nums">
            รอบที่ <strong className="text-[#f2c66d]">{gs.round}</strong> · HP{' '}
            <strong className="text-[#8ee6b5]">{gs.cityHp}/{gs.cityMaxHp}</strong>
          </div>
          <div className="text-[11px] text-[#b9afc8]">
            บันทึก: {formatSavedTimeThai(savedAtMs || gs.lastSavedAt)}
          </div>
        </div>
      </div>
    );
  };

  return (
    <ModalShell
      title="พบข้อมูลเซฟทั้งบนเครื่องและบนคลาวด์"
      subtitle="เลือกชุดข้อมูลที่ต้องการเล่นต่อ ระบบจะไม่เขียนทับโดยอัตโนมัติ"
      maxWidth="max-w-xl"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onPickLocal}
          className={`text-left p-4 rounded-2xl border transition-transform hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-3 ${
            !cloudIsNewer
              ? 'bg-[#261f38] border-[#f2c66d] shadow-[0_0_20px_rgba(242,198,109,0.16)]'
              : 'bg-[#1c1828] border-white/15 hover:border-[#f2c66d]/55'
          }`}
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#cbe6ff]">
              <span className="inline-flex items-center gap-1.5">
                <HardDrive className="w-4 h-4" />
                เซฟบนเครื่อง
              </span>
              {!cloudIsNewer && <span className="text-[11px] text-[#f2c66d]">ใหม่กว่า</span>}
            </div>
            {renderSummary(localGame, localSavedAtMs)}
          </div>
          <div className="text-xs font-display font-bold text-[#f8eed7] text-center py-2 rounded-lg bg-white/10">
            ใช้เซฟบนเครื่อง
          </div>
        </button>

        <button
          type="button"
          onClick={onPickCloud}
          className={`text-left p-4 rounded-2xl border transition-transform hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-3 ${
            cloudIsNewer
              ? 'bg-[#1c2b2c] border-[#3fb07a] shadow-[0_0_20px_rgba(61,179,122,0.18)]'
              : 'bg-[#1c1828] border-white/15 hover:border-[#3fb07a]/55'
          }`}
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#8ee6b5]">
              <span className="inline-flex items-center gap-1.5">
                <Cloud className="w-4 h-4" />
                เซฟบนคลาวด์
              </span>
              {cloudIsNewer && <span className="text-[11px] text-[#8ee6b5]">ใหม่กว่า</span>}
            </div>
            {renderSummary(cloudGame, cloudSavedAtMs)}
          </div>
          <div className="text-xs font-display font-bold text-[#e6fff2] text-center py-2 rounded-lg bg-[#23543e]">
            ใช้เซฟบนคลาวด์
          </div>
        </button>
      </div>
    </ModalShell>
  );
};

export const SettingsModal: React.FC<{
  settings: GameSettings;
  hasSave: boolean;
  lastSavedAt?: string | null;
  cloudUserEmail?: string | null;
  cloudSyncStatus?: 'idle' | 'syncing' | 'synced' | 'error' | 'offline';
  cloudMessage?: string | null;
  onSignInCloud?: () => void;
  onSignOutCloud?: () => void;
  onSyncNow?: () => void;
  onExportBackup?: () => void;
  onImportBackup?: (jsonText: string) => void;
  onToggleSound: () => void;
  onToggleSpeed: () => void;
  onClearSave: () => void;
  onClose: () => void;
}> = ({
  settings,
  hasSave,
  lastSavedAt,
  cloudUserEmail,
  cloudSyncStatus = 'idle',
  cloudMessage,
  onSignInCloud,
  onSignOutCloud,
  onSyncNow,
  onExportBackup,
  onImportBackup,
  onToggleSound,
  onToggleSpeed,
  onClearSave,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportBackup) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      onImportBackup(text);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <ModalShell title="ตั้งค่าเกม" subtitle="ค่าที่ปรับจะถูกบันทึกไว้ในเครื่องอัตโนมัติ" onClose={onClose} maxWidth="max-w-md">
      <div className="space-y-3">
        {/* Cloud Save & Backup */}
        <div className="p-3.5 rounded-xl bg-[#181524] border border-[#f2c66d]/25 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              {cloudUserEmail ? (
                cloudSyncStatus === 'error' || cloudSyncStatus === 'offline' ? (
                  <CloudOff className="w-5 h-5 text-[#f7d88b] shrink-0 mt-0.5" />
                ) : (
                  <Cloud className="w-5 h-5 text-[#57cf92] shrink-0 mt-0.5" />
                )
              ) : (
                <HardDrive className="w-5 h-5 text-[#f2c66d] shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#f6efe2]">การบันทึกและคลาวด์</div>
                <div className="text-xs text-[#b9afc8] truncate">
                  {cloudUserEmail
                    ? cloudUserEmail
                    : `บันทึกบนเครื่องอัตโนมัติ · ${formatSavedTimeThai(lastSavedAt)}`}
                </div>
                {cloudUserEmail && (
                  <div className="text-[11px] text-[#9ec9b8] mt-0.5">
                    {cloudSyncStatus === 'syncing'
                      ? 'กำลังซิงก์ข้อมูลขึ้นคลาวด์...'
                      : cloudSyncStatus === 'synced'
                        ? `ซิงก์คลาวด์ล่าสุด · ${formatSavedTimeThai(lastSavedAt)}`
                        : 'เก็บสำเนาบนเครื่องเรียบร้อย (พร้อมซิงก์เมื่อออนไลน์)'}
                  </div>
                )}
              </div>
            </div>
          </div>

          {cloudMessage && (
            <div className="text-xs px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[#f7d88b]">
              {cloudMessage}
            </div>
          )}

          {!cloudUserEmail ? (
            onSignInCloud && (
              <button
                type="button"
                onClick={onSignInCloud}
                className="w-full py-2 px-3 rounded-lg bg-[#2a233d] hover:bg-[#382f52] border border-[#f2c66d]/35 text-xs font-semibold text-[#f8eed7] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Cloud className="w-4 h-4 text-[#f2c66d]" />
                <span>เชื่อมต่อบัญชี Google เพื่อซิงก์คลาวด์</span>
              </button>
            )
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {onSyncNow && (
                <button
                  type="button"
                  onClick={onSyncNow}
                  disabled={cloudSyncStatus === 'syncing'}
                  className="py-2 px-3 rounded-lg bg-[#1d4034] hover:bg-[#255242] disabled:opacity-50 text-xs font-semibold text-[#c7ffe2] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${cloudSyncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  <span>ซิงก์ตอนนี้</span>
                </button>
              )}
              {onSignOutCloud && (
                <button
                  type="button"
                  onClick={onSignOutCloud}
                  className="py-2 px-3 rounded-lg bg-[#2a233d] hover:bg-[#382f52] text-xs font-semibold text-[#e0d8ea] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>ออกจากระบบ</span>
                </button>
              )}
            </div>
          )}

          {(onExportBackup || onImportBackup) && (
            <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-white/10">
              {onExportBackup && (
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="py-1.5 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-[#e6dfd1] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#f2c66d]" />
                  <span>สำรองไฟล์ (.json)</span>
                </button>
              )}
              {onImportBackup && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="py-1.5 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-[#e6dfd1] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#8ee6b5]" />
                    <span>นำเข้าไฟล์เซฟ</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
          <div className="flex items-center gap-2.5">
            {settings.soundEnabled ? (
              <Volume2 className="w-5 h-5 text-[#57cf92]" />
            ) : (
              <VolumeX className="w-5 h-5 text-[#a89eb8]" />
            )}
            <div>
              <div className="text-sm font-semibold text-[#f6efe2]">เสียงเอฟเฟกต์</div>
              <div className="text-xs text-[#b9afc8]">{settings.soundEnabled ? 'เปิดใช้งาน' : 'ปิดเสียง'}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={settings.soundEnabled}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              settings.soundEnabled ? 'bg-[#2a6349] text-[#c7ffe2]' : 'bg-[#2a233d] text-[#c8bfd6]'
            }`}
          >
            {settings.soundEnabled ? 'เปิดอยู่' : 'ปิดอยู่'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
          <div className="flex items-center gap-2.5">
            <FastForward className="w-5 h-5 text-[#f2c66d]" />
            <div>
              <div className="text-sm font-semibold text-[#f6efe2]">ความเร็วบันทึกการรบ</div>
              <div className="text-xs text-[#b9afc8]">{settings.battleSpeed === 'fast' ? 'เร็ว' : 'ปกติ'}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleSpeed}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#2a233d] hover:bg-[#382f52] text-[#f6efe2] cursor-pointer"
          >
            สลับเป็น {settings.battleSpeed === 'fast' ? 'ปกติ' : 'เร็ว'}
          </button>
        </div>

        <div className="pt-2 border-t border-white/10">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#331a21] hover:bg-[#47222d] border border-[#d94a54]/40 text-xs font-semibold text-[#ffb4ba] flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{hasSave ? 'ล้างข้อมูลบันทึกทั้งหมด' : 'รีเซ็ตสถิติและความคืบหน้า'}</span>
            </button>
          ) : (
            <div className="p-3 rounded-xl bg-[#381820] border border-[#d94a54] space-y-2.5">
              <div className="flex items-start gap-2 text-xs text-[#ffd2d6]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#ff8f99]" />
                <span>
                  ยืนยันการล้างข้อมูลบันทึกทั้งหมด?{' '}
                  {cloudUserEmail
                    ? 'ข้อมูลบนเครื่องและบนคลาวด์ที่เชื่อมอยู่จะถูกลบถาวร'
                    : 'ข้อมูลรอบที่เล่นอยู่ ผู้นำที่ปลดล็อก และสถิติจะถูกลบถาวร'}
                </span>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-lg bg-[#251f36] text-xs text-[#e0d8ea] cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearSave();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#d94a54] hover:bg-[#eb5963] text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  ยืนยันล้างข้อมูล
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2 rounded-lg bg-[#2a233d] hover:bg-[#382f52] text-sm text-[#f6efe2] cursor-pointer"
        >
          ปิด
        </button>
      </div>
    </ModalShell>
  );
};
