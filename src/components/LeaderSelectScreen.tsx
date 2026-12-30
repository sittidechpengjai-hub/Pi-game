import React, { useState } from 'react';
import { ArrowLeft, Lock, Play, Shield } from 'lucide-react';
import { DIFFICULTY_LIST, FACTIONS } from '../game/data/factions';
import { LEADERS } from '../game/data/leaders';
import { DifficultyId, LeaderArchetype, MetaProgress } from '../game/types';
import { LeaderPortrait, ResourceIcon } from './RealmArt';

interface LeaderSelectScreenProps {
  meta: MetaProgress;
  onBack: () => void;
  onStartGame: (leaderId: string, difficulty: DifficultyId, isEndless: boolean) => void;
}

const ARCHETYPE_TABS: { id: 'all' | LeaderArchetype; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'economy', label: 'เศรษฐกิจ' },
  { id: 'military', label: 'การทหาร' },
  { id: 'magic', label: 'เวทมนตร์/กติกา' },
];

export const LeaderSelectScreen: React.FC<LeaderSelectScreenProps> = ({
  meta,
  onBack,
  onStartGame,
}) => {
  const [difficulty, setDifficulty] = useState<DifficultyId>('conqueror');
  const [selectedLeaderId, setSelectedLeaderId] = useState<string>(
    meta.unlockedLeaderIds[0] ?? LEADERS[0].id
  );
  const [filter, setFilter] = useState<'all' | LeaderArchetype>('all');
  const [isEndless, setIsEndless] = useState<boolean>(false);

  const visibleLeaders = filter === 'all' ? LEADERS : LEADERS.filter((l) => l.archetype === filter);
  const activeLeader = LEADERS.find((l) => l.id === selectedLeaderId) ?? LEADERS[0];
  const isActiveUnlocked = meta.unlockedLeaderIds.includes(activeLeader.id);

  return (
    <main className="storybook-bg min-h-screen w-full px-4 py-6 sm:py-8">
      <div className="max-w-6xl mx-auto flex flex-col gap-6 animate-fade-in">
        {/* Top row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="px-3.5 py-2 rounded-lg bg-[#201b30] hover:bg-[#2c2542] border border-white/15 text-sm text-[#e8dfee] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>กลับ</span>
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f8eed7]">
                เลือกระดับความยากและผู้นำ
              </h1>
              <p className="text-xs sm:text-sm text-[#b9afc8]">
                ปลดล็อกผู้นำแล้ว {meta.unlockedLeaderIds.length} จาก {LEADERS.length} คน
              </p>
            </div>
          </div>

          {meta.unlockedEndless && (
            <button
              type="button"
              onClick={() => setIsEndless((v) => !v)}
              aria-pressed={isEndless}
              className={`px-4 py-2 rounded-lg text-sm font-medium border cursor-pointer transition-colors whitespace-nowrap ${
                isEndless
                  ? 'bg-[#3d2d14] border-[#f2c66d] text-[#fce29f]'
                  : 'bg-[#1e192d] border-white/15 text-[#c7bdd6]'
              }`}
            >
              โหมดไร้ขีดจำกัด: {isEndless ? 'เปิดอยู่' : 'ปิด'}
            </button>
          )}
        </div>

        {/* Difficulty selector */}
        <section aria-label="เลือกระดับความยาก">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {DIFFICULTY_LIST.map((diff) => {
              const selected = difficulty === diff.id;
              return (
                <button
                  key={diff.id}
                  type="button"
                  onClick={() => setDifficulty(diff.id)}
                  className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#2a223d] ring-1 ring-[#f2c66d]'
                      : 'bg-[#1a1626] hover:bg-[#231d33]'
                  }`}
                  style={{ borderColor: selected ? diff.color : 'rgba(255,255,255,0.12)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-base" style={{ color: diff.color }}>
                      {diff.name}
                    </span>
                    <span className="text-xs text-[#cfc6dd] tabular-nums">
                      HP เมืองเริ่ม {diff.startingHp}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#dcd3e6] leading-snug">{diff.description}</p>
                  <p className="mt-1.5 text-[11px] text-[#f2c66d]">{diff.eventRiskNote}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Main split: Leader grid + Detail panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 flex flex-col gap-3">
            {/* Archetype filter tabs */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#181424] rounded-lg border border-white/10 w-fit">
              {ARCHETYPE_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    filter === tab.id
                      ? 'bg-[#d9a441] text-[#19120a]'
                      : 'text-[#c9bfd8] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {visibleLeaders.map((leader) => {
                const unlocked = meta.unlockedLeaderIds.includes(leader.id);
                const selected = selectedLeaderId === leader.id;
                const faction = FACTIONS[leader.faction];
                return (
                  <button
                    key={leader.id}
                    type="button"
                    onClick={() => setSelectedLeaderId(leader.id)}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex flex-col gap-2.5 ${
                      selected
                        ? 'bg-[#2b2340] ring-2 ring-[#f2c66d]'
                        : 'bg-[#1a1627] hover:bg-[#231d34]'
                    } ${!unlocked ? 'opacity-70' : ''}`}
                    style={{ borderColor: selected ? leader.accent : 'rgba(255,255,255,0.12)' }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative shrink-0">
                        <LeaderPortrait leader={leader} className="w-14 h-14" />
                        {!unlocked && (
                          <div className="absolute inset-0 rounded-[14px] bg-black/55 flex items-center justify-center">
                            <Lock className="w-5 h-5 text-[#f2c66d]" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm text-[#f6efe2] truncate">
                          {leader.name}
                        </div>
                        <div className="text-[11px] truncate" style={{ color: faction.accent }}>
                          {faction.shortName} · {leader.archetype === 'economy' ? 'เศรษฐกิจ' : leader.archetype === 'military' ? 'การทหาร' : 'เวทมนตร์'}
                        </div>
                        {!unlocked && (
                          <div className="text-[11px] text-[#f2c66d] truncate">
                            ยังไม่ปลดล็อก
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-[#d6cee2] line-clamp-2 leading-snug">
                      <strong className="text-[#f6efe2]">{leader.passiveName}:</strong> {leader.passiveDesc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Leader detail summary panel */}
          <aside className="lg:col-span-4 ornate-panel rounded-2xl p-5 flex flex-col gap-4 lg:sticky lg:top-6">
            <div className="flex items-center gap-4">
              <LeaderPortrait leader={activeLeader} className="w-20 h-20 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-medium" style={{ color: activeLeader.accent }}>
                  {activeLeader.archetypeLabel}
                </div>
                <h2 className="font-display text-xl font-bold text-[#f8eed7] truncate">
                  {activeLeader.name}
                </h2>
                <p className="text-xs text-[#bfb5cf]">{activeLeader.title}</p>
              </div>
            </div>

            <div className="space-y-3 text-sm border-t border-white/10 pt-3">
              <div>
                <div className="text-xs text-[#f2c66d] font-semibold">ความสามารถติดตัว · {activeLeader.passiveName}</div>
                <p className="text-xs text-[#e8e1ef] mt-1 leading-relaxed">{activeLeader.passiveDesc}</p>
              </div>

              {activeLeader.ruleChangeTag && (
                <div className="px-3 py-2 rounded-lg bg-[#2e2342] border border-[#d6689b]/40 text-xs text-[#ffd1e7]">
                  {activeLeader.ruleChangeTag}
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 text-xs">
                <div className="px-3 py-2 rounded-lg bg-[#162820] border border-[#3fb07a]/35 text-[#a9f0cb]">
                  จุดแข็ง: {activeLeader.bonusText}
                </div>
                <div className="px-3 py-2 rounded-lg bg-[#2b1920] border border-[#d94a54]/35 text-[#ffb4ba]">
                  ข้อจำกัด: {activeLeader.drawbackText}
                </div>
              </div>

              <div>
                <div className="text-xs text-[#b9afc8] mb-1.5">ทรัพยากรเริ่มต้นของผู้นำ</div>
                <div className="flex flex-wrap items-center gap-4 text-xs font-semibold tabular-nums">
                  <span className="inline-flex items-center gap-1 text-[#f7d88b]">
                    <ResourceIcon kind="gold" className="w-4 h-4" />
                    {activeLeader.startingResources.gold}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#8ee6b5]">
                    <ResourceIcon kind="food" className="w-4 h-4" />
                    {activeLeader.startingResources.food}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#c9b5ff]">
                    <ResourceIcon kind="mana" className="w-4 h-4" />
                    {activeLeader.startingResources.mana}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#a8cff5]">
                    <Shield className="w-4 h-4" />
                    HP {activeLeader.startingHpMod >= 0 ? `+${activeLeader.startingHpMod}` : activeLeader.startingHpMod}
                  </span>
                </div>
              </div>
            </div>

            {isActiveUnlocked ? (
              <button
                type="button"
                data-start="true"
                onClick={() => onStartGame(activeLeader.id, difficulty, isEndless)}
                className="ornate-btn-primary w-full py-3.5 px-5 rounded-xl font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4" />
                <span>ออกศึกด้วย{activeLeader.name}</span>
              </button>
            ) : (
              <div className="w-full py-3 px-4 rounded-xl bg-[#241f30] border border-[#f2c66d]/35 text-center text-xs text-[#f2c66d]">
                <Lock className="w-4 h-4 mx-auto mb-1" />
                เงื่อนไขปลดล็อก: {activeLeader.unlockHint}
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
};
