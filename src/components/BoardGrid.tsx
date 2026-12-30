import React from 'react';
import { Lock } from 'lucide-react';
import { CARD_MAP } from '../game/data/cards';
import { FACTIONS, TERRAIN_META } from '../game/data/factions';
import { getCardCategory, validatePlacement } from '../game/rules';
import { BoardCell, ComputedCardStats, GameState, PlacedCard } from '../game/types';
import { CATEGORY_META } from './CardVisual';
import { PixelSprite } from './PixelSprite';
import { KingdomBoardBackdrop, TerrainTileBg } from './RealmArt';

interface BoardGridProps {
  state: GameState;
  cardStats: Record<string, ComputedCardStats>;
  selectedDraftCardId: string | null;
  lastPlacedPos: { row: number; col: number } | null;
  upgradablePositions?: Set<string>;
  onCellClick: (cell: BoardCell) => void;
  onInspectPlaced: (placed: PlacedCard, cell: BoardCell) => void;
}

export const BoardGrid: React.FC<BoardGridProps> = ({
  state,
  cardStats,
  selectedDraftCardId,
  lastPlacedPos,
  upgradablePositions,
  onCellClick,
  onInspectPlaced,
}) => {
  const isSpellSelected = selectedDraftCardId
    ? CARD_MAP[selectedDraftCardId]?.type === 'spell'
    : false;

  return (
    <div className="realm-board-frame relative rounded-2xl p-2 sm:p-3 w-full overflow-hidden">
      <KingdomBoardBackdrop />
      <div className="relative z-10 flex items-center justify-between gap-2 mb-2 px-1">
        <div className="text-xs sm:text-sm font-display font-bold text-[#f4e4bc] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          แผนที่อาณาจักร (5×5) · เปิดพื้นที่ {state.unlockedCardsCount}/25 ช่อง
        </div>
        <div className="text-[11px] text-[#dcd2e8] hidden sm:flex items-center gap-2.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
          <span>ป่า: พฤกษา+</span>
          <span aria-hidden="true">·</span>
          <span>เนินสูง: ยิงไกล/หอคอย+</span>
          <span aria-hidden="true">·</span>
          <span>ลุ่มน้ำ: สร้าง+</span>
          <span aria-hidden="true">·</span>
          <span>ซาก: มานา+</span>
        </div>
      </div>

      <div
        className="relative z-10 grid grid-cols-5 gap-1.5 sm:gap-1.5 min-w-[300px] max-w-[700px] mx-auto"
        role="grid"
        aria-label="กระดานอาณาจักร 5 คูณ 5"
      >
        {state.board.map((row, rIdx) =>
          row.map((cell, cIdx) => {
            const terrain = TERRAIN_META[cell.terrain];
            const placed = cell.card;
            const cardDef = placed ? CARD_MAP[placed.cardId] : null;
            const faction = cardDef ? FACTIONS[cardDef.faction] : null;
            const stats = placed ? cardStats[placed.instanceId] : null;
            const isJustPlaced =
              lastPlacedPos && lastPlacedPos.row === rIdx && lastPlacedPos.col === cIdx;
            const isUpgradable = Boolean(upgradablePositions?.has(`${rIdx}-${cIdx}`));
            const catMeta = cardDef ? CATEGORY_META[getCardCategory(cardDef)] : null;

            let isPlaceable = false;
            let placeReason = '';
            if (selectedDraftCardId && !isSpellSelected) {
              const check = validatePlacement(state, selectedDraftCardId, rIdx, cIdx);
              isPlaceable = check.ok;
              placeReason = check.reason ?? '';
            }

            const hasCombo = stats && (stats.comboNotes.length > 0 || stats.auraNotes.length > 0);

            return (
              <button
                key={`${rIdx}-${cIdx}`}
                type="button"
                role="gridcell"
                aria-label={
                  !cell.unlocked
                    ? `ช่อง ${rIdx + 1},${cIdx + 1} ยังไม่เปิดใช้งาน (${terrain.label})`
                    : placed && cardDef
                      ? `ช่อง ${rIdx + 1},${cIdx + 1} ${cardDef.name} ระดับ ${placed.level} บน${terrain.label}`
                      : `ช่องว่าง ${rIdx + 1},${cIdx + 1} ${terrain.label}${isPlaceable ? ' วางได้' : ''}`
                }
                title={
                  !cell.unlocked
                    ? `ยังไม่เปิดใช้งาน · ${terrain.label}`
                    : selectedDraftCardId && !isSpellSelected && !isPlaceable
                      ? placeReason
                      : `${terrain.label}: ${terrain.desc}`
                }
                onClick={() => {
                  if (placed && !selectedDraftCardId) {
                    onInspectPlaced(placed, cell);
                  } else {
                    onCellClick(cell);
                  }
                }}
                className={`relative aspect-square sm:aspect-[1.28/1] lg:aspect-[1.68/1] rounded-lg sm:rounded-xl overflow-hidden transition-all duration-150 flex flex-col items-center justify-center p-0.5 sm:p-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f2c66d] ${
                  isJustPlaced ? 'animate-place-burst' : ''
                } ${
                  !cell.unlocked
                    ? 'bg-[#12101a]/75 border border-dashed border-white/12 opacity-48 hover:opacity-72'
                    : isPlaceable
                      ? 'ring-2 ring-[#5ad496] bg-[#1e3b2e] border border-[#7ce8b0] border-b-[3px] border-b-[#174d33] shadow-[0_4px_10px_rgba(0,0,0,0.42)]'
                      : placed
                        ? 'border border-[#f2c66d]/60 border-b-[3px] border-b-[#2c2118] shadow-[0_5px_12px_rgba(0,0,0,0.48)] hover:border-[#f2c66d]'
                        : 'border border-white/20 border-b-[3px] border-b-black/45 shadow-[0_4px_9px_rgba(0,0,0,0.36)] hover:border-[#f2c66d]/65 hover:-translate-y-[1px]'
                }`}
                style={{
                  backgroundColor: cell.unlocked && !isPlaceable ? terrain.color : undefined,
                }}
              >
                <TerrainTileBg terrain={cell.terrain} />

                {isJustPlaced && (
                  <span
                    className="animate-shockwave absolute inset-1 rounded-lg border-2 border-[#f7d88b] pointer-events-none z-20"
                    aria-hidden="true"
                  />
                )}

                {!cell.unlocked && (
                  <div className="relative z-10 flex flex-col items-center gap-0.5 text-[#9a8fae]">
                    <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span className="text-[9px] hidden sm:inline leading-none">{terrain.label}</span>
                  </div>
                )}

                {cell.unlocked && !placed && (
                  <div className="relative z-10 flex flex-col items-center justify-center text-center px-0.5">
                    <span
                      className={`text-[9px] sm:text-[10px] font-semibold leading-tight px-1 py-0.5 rounded bg-black/52 ${
                        isPlaceable ? 'text-[#baffdb]' : ''
                      }`}
                      style={{ color: isPlaceable ? undefined : terrain.accent }}
                    >
                      {isPlaceable ? 'วางที่นี่' : terrain.label}
                    </span>
                  </div>
                )}

                {cell.unlocked && placed && cardDef && faction && (
                  <div
                    className="relative z-10 w-full h-full flex flex-col items-center justify-between rounded-md p-0.5 sm:p-1"
                    style={{
                      background: `radial-gradient(ellipse 90% 65% at 50% 58%, ${faction.color}32 0%, rgba(12,10,19,0.22) 72%)`,
                      boxShadow: `inset 0 0 0 1.5px ${catMeta ? catMeta.border : faction.border}`,
                    }}
                  >
                    <div className="w-full flex items-center justify-between text-[8px] sm:text-[10px] font-bold leading-none px-0.5 gap-0.5">
                      <span
                        className={`px-1 py-0.5 rounded bg-black/68 text-[#f2c66d] ${
                          placed.level === 1 && !isUpgradable ? 'hidden sm:inline' : ''
                        }`}
                      >
                        Lv{placed.level}
                      </span>
                      <div className="ml-auto flex items-center gap-0.5">
                        {isUpgradable && (
                          <span
                            className="px-1 rounded bg-[#143d2b]/90 border border-[#7ef2b6]/60 text-[9px] sm:text-[10px] font-bold text-[#7ef2b6] animate-pulse"
                            title="อัปเกรดสิ่งก่อสร้างได้ (คลิกเพื่อเปิดหน้าต่างอัปเกรด)"
                          >
                            ▲
                          </span>
                        )}
                        {hasCombo && (
                          <span
                            className="px-1 rounded bg-black/68 text-[#7ef2b6]"
                            title="มีโบนัสคอมโบทำงาน"
                          >
                            +
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 2D/Pixel figure standing directly on the terrain tile */}
                    <div
                      className={`flex items-center justify-center my-auto drop-shadow-[0_3px_4px_rgba(0,0,0,0.85)] ${
                        isJustPlaced ? 'animate-sprite-drop' : ''
                      }`}
                    >
                      <PixelSprite
                        iconKey={cardDef.iconKey}
                        category={getCardCategory(cardDef)}
                        color={faction.color}
                        accent={faction.accent}
                        level={placed.level}
                        className="w-8 h-8 sm:w-10 sm:h-10 lg:w-11 lg:h-11"
                      />
                    </div>

                    <div className="w-full text-center bg-black/62 backdrop-blur-[1px] rounded px-1 py-0.5">
                      <div className="text-[8px] sm:text-[10px] font-semibold text-[#f8f1e2] truncate leading-tight">
                        {cardDef.name}
                      </div>
                      {stats && (
                        <div className="hidden sm:flex items-center justify-center gap-1.5 text-[9px] font-semibold tabular-nums leading-tight">
                          {stats.atk > 0 && <span className="text-[#ffb58a]">⚔{stats.atk}</span>}
                          {stats.def > 0 && <span className="text-[#a8cff5]">🛡{stats.def}</span>}
                          {stats.goldIncome > 0 && <span className="text-[#f7d88b]">+{stats.goldIncome}</span>}
                          {stats.foodIncome > 0 && stats.goldIncome === 0 && (
                            <span className="text-[#8ee6b5]">+{stats.foodIncome}</span>
                          )}
                          {stats.manaIncome > 0 && stats.goldIncome === 0 && stats.foodIncome === 0 && (
                            <span className="text-[#c9b5ff]">+{stats.manaIncome}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
