import React from 'react';
import { FACTIONS, RARITY_META } from '../game/data/factions';
import { getCardCategory } from '../game/rules';
import { CardCategory, CardDef, Resources } from '../game/types';
import { CardSceneArt, FactionCrestMark, ResourceIcon } from './RealmArt';

export const CATEGORY_META: Record<
  CardCategory,
  { label: string; color: string; bg: string; border: string; short: string }
> = {
  building: {
    label: 'สิ่งก่อสร้าง',
    short: 'ก่อสร้าง',
    color: '#f7d88b',
    bg: 'rgba(138, 98, 25, 0.38)',
    border: 'rgba(247, 216, 139, 0.65)',
  },
  troop: {
    label: 'กองกำลัง',
    short: 'กองกำลัง',
    color: '#ffb58a',
    bg: 'rgba(168, 66, 38, 0.42)',
    border: 'rgba(255, 181, 138, 0.65)',
  },
  spell: {
    label: 'เวทมนตร์',
    short: 'เวทมนตร์',
    color: '#d4bdff',
    bg: 'rgba(98, 60, 173, 0.44)',
    border: 'rgba(212, 189, 255, 0.68)',
  },
  relic: {
    label: 'เครื่องราง',
    short: 'เครื่องราง',
    color: '#8ee6b5',
    bg: 'rgba(32, 112, 78, 0.42)',
    border: 'rgba(142, 230, 181, 0.65)',
  },
};

export const TYPE_LABELS: Record<string, string> = {
  building: 'สิ่งก่อสร้าง',
  melee: 'ทหารประชิด',
  ranged: 'ทหารระยะไกล',
  special: 'หน่วยพิเศษ',
  spell: 'เวทมนตร์',
  defense: 'ป้องกัน/รักษา',
  upgrade: 'เครื่องราง/กติกา',
};

export const TIMING_LABELS: Record<string, string> = {
  permanent: 'ผลถาวร',
  turn_start: 'ผลต้นรอบ',
  battle: 'เฉพาะต่อสู้',
  instant: 'ใช้ครั้งเดียว',
};

interface CardBadgeRowProps {
  cost: Resources;
  hpCost?: number;
}

export const CostChips: React.FC<CardBadgeRowProps> = ({ cost, hpCost }) => (
  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold tabular-nums">
    {cost.gold > 0 && (
      <span className="inline-flex items-center gap-0.5 text-[#f7d88b]">
        <ResourceIcon kind="gold" className="w-3.5 h-3.5" />
        {cost.gold}
      </span>
    )}
    {cost.food > 0 && (
      <span className="inline-flex items-center gap-0.5 text-[#8ee6b5]">
        <ResourceIcon kind="food" className="w-3.5 h-3.5" />
        {cost.food}
      </span>
    )}
    {cost.mana > 0 && (
      <span className="inline-flex items-center gap-0.5 text-[#c9b5ff]">
        <ResourceIcon kind="mana" className="w-3.5 h-3.5" />
        {cost.mana}
      </span>
    )}
    {hpCost && hpCost > 0 ? (
      <span className="inline-flex items-center gap-0.5 text-[#ff9ea5]">
        <ResourceIcon kind="hp" className="w-3.5 h-3.5" />
        -{hpCost}
      </span>
    ) : null}
  </div>
);

interface DraftCardProps {
  card: CardDef;
  cost: Resources;
  selected: boolean;
  affordable: boolean;
  sellValue?: number;
  compact?: boolean;
  onSelect: () => void;
  onInspect: () => void;
  onSell?: () => void;
}

export const DraftCard: React.FC<DraftCardProps> = ({
  card,
  cost,
  selected,
  affordable,
  sellValue,
  compact = false,
  onSelect,
  onInspect,
  onSell,
}) => {
  const faction = FACTIONS[card.faction];
  const rarity = RARITY_META[card.rarity];
  const category = getCardCategory(card);
  const catMeta = CATEGORY_META[category];

  return (
    <div
      className={`animate-card-enter relative rounded-xl overflow-hidden transition-all duration-150 flex flex-col select-none ${
        compact ? 'w-[186px] sm:w-[196px] shrink-0' : 'w-full'
      } ${
        selected
          ? 'ring-2 ring-[#f2c66d] shadow-[0_14px_30px_rgba(242,198,109,0.42)]'
          : 'shadow-[0_10px_22px_rgba(0,0,0,0.52)] hover:shadow-[0_14px_26px_rgba(0,0,0,0.65)]'
      } ${!affordable ? 'opacity-82' : ''}`}
      style={{
        background: `linear-gradient(175deg, ${faction.bgDark} 0%, #14111e 76%)`,
        border: `1.5px solid ${selected ? '#f2c66d' : rarity.border}`,
      }}
    >
      <button
        type="button"
        onClick={onSelect}
        className="w-full text-left flex flex-col flex-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2c66d]"
      >
        {/* Illustrated miniature scene header */}
        <div className={`relative w-full overflow-hidden border-b border-white/10 ${compact ? 'h-17' : 'h-20 sm:h-22'}`}>
          <CardSceneArt iconKey={card.iconKey} faction={card.faction} className="w-full h-full" />
          {/* Top left faction emblem */}
          <div className="absolute top-1 left-1.5 flex items-center gap-1">
            <FactionCrestMark faction={card.faction} className="w-4.5 h-4.5" />
            {!compact && (
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-black/60" style={{ color: faction.accent }}>
                {faction.shortName}
              </span>
            )}
          </div>
          {/* Top right rarity */}
          <span
            className="absolute top-1 right-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/65"
            style={{ color: rarity.color }}
          >
            {rarity.label}
          </span>
          {/* Bottom left category label */}
          <span
            className="absolute bottom-1 left-1.5 text-[9.5px] font-bold px-1.5 py-0.5 rounded border backdrop-blur-xs leading-none"
            style={{
              color: catMeta.color,
              backgroundColor: catMeta.bg,
              borderColor: catMeta.border,
            }}
          >
            {catMeta.label}
          </span>
          {card.effects.drawCards ? (
            <span className="absolute bottom-1 right-1.5 text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[#2e1e52]/90 border border-[#cbb5ff]/60 text-[#efe5ff] leading-none">
              เสกการ์ด +{card.effects.drawCards}
            </span>
          ) : null}
        </div>

        {/* Body */}
        <div className={`${compact ? 'p-2 gap-1' : 'p-2.5 gap-1.5'} flex flex-col flex-1`}>
          <div className="flex items-baseline justify-between gap-1.5">
            <span className={`font-display font-bold text-[#f8eed7] truncate ${compact ? 'text-[13px]' : 'text-sm'}`}>
              {card.name}
            </span>
          </div>
          <div className="text-[10px] text-[#bfb5cf] flex items-center gap-1 truncate">
            <span>{TYPE_LABELS[card.type]}</span>
            <span aria-hidden="true">·</span>
            <span>{TIMING_LABELS[card.timing]}</span>
          </div>

          <p className={`text-[#e6dfd1] leading-snug line-clamp-2 ${compact ? 'text-[11px] min-h-[2.45em]' : 'text-xs'}`}>
            {card.description}
          </p>

          <div className="flex items-center justify-between gap-1.5 pt-1 mt-auto border-t border-white/10">
            <CostChips cost={cost} hpCost={card.effects.hpCost} />
            <div className="flex items-center gap-1 text-[10.5px] font-semibold tabular-nums shrink-0">
              {card.effects.atk ? <span className="text-[#ffb58a]">⚔{card.effects.atk}</span> : null}
              {card.effects.def ? <span className="text-[#a8cff5]">🛡{card.effects.def}</span> : null}
              {card.effects.goldIncome ? <span className="text-[#f7d88b]">+{card.effects.goldIncome}</span> : null}
              {card.effects.foodIncome ? <span className="text-[#8ee6b5]">+{card.effects.foodIncome}</span> : null}
              {card.effects.manaIncome ? <span className="text-[#c9b5ff]">+{card.effects.manaIncome}</span> : null}
            </div>
          </div>

          {!affordable && (
            <div className="text-[10px] text-[#ff9ea5] font-medium truncate">
              ทรัพยากรไม่พอ · ขายหรือเลือกใบอื่น
            </div>
          )}
          {card.effects.specialEffectLabel && (
            <div className="text-[9.5px] text-[#ffe1a8] bg-[#36244f]/80 border border-[#d4bdff]/45 rounded px-1.5 py-0.5 font-semibold truncate">
              ✦ {card.effects.specialEffectLabel}
            </div>
          )}
          {card.isRuleChanger && (
            <div className="text-[10px] text-[#f7c552] font-medium truncate">
              เปลี่ยนกติกาสนามรบ
            </div>
          )}
        </div>
      </button>

      <div className="px-2 pb-1.5 pt-1 flex items-center justify-between gap-1 border-t border-white/5 bg-black/28">
        <button
          type="button"
          onClick={onInspect}
          aria-label={`ดูรายละเอียดการ์ด ${card.name}`}
          className="px-2 py-0.5 text-[10.5px] text-[#e4d7b7] hover:text-[#19120a] hover:bg-[#f2c66d] bg-black/45 rounded border border-[#f2c66d]/35 transition-colors cursor-pointer whitespace-nowrap"
        >
          รายละเอียด
        </button>
        {onSell && typeof sellValue === 'number' && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSell();
            }}
            aria-label={`ขายการ์ด ${card.name} รับ ${sellValue} เหรียญ`}
            className="px-2 py-0.5 text-[10.5px] font-semibold text-[#ffe08a] hover:text-[#1a1204] hover:bg-[#f2c66d] bg-[#362711]/90 rounded border border-[#d9a441]/55 transition-colors cursor-pointer whitespace-nowrap tabular-nums"
          >
            ขาย +{sellValue}
          </button>
        )}
      </div>
    </div>
  );
};
