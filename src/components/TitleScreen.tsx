import React from 'react';
import { BookOpen, Cloud, CloudOff, Play, RefreshCw, RotateCw, Settings, Trophy } from 'lucide-react';
import { formatSavedTimeThai } from '../game/storage';
import { MetaProgress } from '../game/types';
import { TitleEmblem } from './RealmArt';

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'error' | 'offline';

interface TitleScreenProps {
  hasSave: boolean;
  saveCorrupted: boolean;
  saveRound?: number;
  lastSavedAt?: string | null;
  cloudUserEmail?: string | null;
  cloudSyncStatus?: CloudSyncStatus;
  meta: MetaProgress;
  onStartNew: () => void;
  onContinue: () => void;
  onSignInCloud?: () => void;
  onOpenHowTo: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  saveCorrupted,
  saveRound,
  lastSavedAt,
  cloudUserEmail,
  cloudSyncStatus = 'idle',
  meta,
  onStartNew,
  onContinue,
  onSignInCloud,
  onOpenHowTo,
  onOpenSettings,
}) => {
  return (
    <main className="storybook-bg min-h-screen w-full flex flex-col items-center justify-center px-4 py-8 relative overflow-hidden">
      {/* Subtle decorative map corner lines */}
      <svg
        viewBox="0 0 1200 720"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-15"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path d="M60 120 Q300 40 520 150 T1140 110" stroke="#d9a441" strokeWidth="1" fill="none" strokeDasharray="6 8" />
        <path d="M80 610 Q420 520 680 620 T1120 570" stroke="#d9a441" strokeWidth="1" fill="none" strokeDasharray="6 8" />
        <circle cx="220" cy="540" r="85" stroke="#3fb07a" strokeWidth="1" fill="none" opacity="0.5" />
        <circle cx="990" cy="190" r="105" stroke="#38a8e8" strokeWidth="1" fill="none" opacity="0.45" />
      </svg>

      <div className="relative z-10 w-full max-w-xl flex flex-col items-center text-center animate-fade-in">
        <div className="animate-float-slow mb-2">
          <TitleEmblem className="w-40 h-32 sm:w-52 sm:h-42" />
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#f8eed7] [text-wrap:balance] drop-shadow-[0_4px_18px_rgba(0,0,0,0.6)]">
          บัลลังก์เก้าอาณาจักร
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#c6bdd6] max-w-md [text-wrap:balance]">
          วางแผนสร้างเมือง จัดวางการ์ดบนแผนที่ 5×5 สร้างคอมโบข้ามฝ่าย และนำกองทัพพิชิตศึก 24 รอบ
        </p>

        {saveCorrupted && (
          <div
            role="status"
            className="mt-4 w-full max-w-md px-4 py-2.5 rounded-lg border border-[#d9a441]/50 bg-[#2b1f14]/90 text-xs text-[#f7d88b]"
          >
            พบข้อมูลบันทึกเดิมเสียหาย ระบบได้ล้างข้อมูลอย่างปลอดภัยแล้ว คุณสามารถเริ่มเกมใหม่ได้ทันที
          </div>
        )}

        <div className="mt-7 w-full max-w-xs flex flex-col gap-3">
          {hasSave && (
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={onContinue}
                className="ornate-btn-primary w-full py-3.5 px-6 rounded-xl font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <RotateCw className="w-4 h-4 shrink-0" />
                <span>เล่นต่อจากรอบที่ {saveRound ?? 1}</span>
              </button>
              {lastSavedAt && (
                <div className="text-[11px] text-[#b9afc8]">
                  บันทึกบนเครื่องล่าสุด: {formatSavedTimeThai(lastSavedAt)}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            data-start="true"
            onClick={onStartNew}
            className={`${
              hasSave
                ? 'bg-[#28213a] hover:bg-[#332a4a] text-[#f6efe2] border border-[#f2c66d]/40'
                : 'ornate-btn-primary'
            } w-full py-3.5 px-6 rounded-xl font-display font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap`}
          >
            <Play className="w-4 h-4 shrink-0" />
            <span>เริ่มเกมใหม่</span>
          </button>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenHowTo}
              className="py-2.5 px-4 rounded-xl bg-[#1f1a2e] hover:bg-[#2a233d] border border-white/15 text-[#e2d8ee] text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>วิธีเล่น</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="py-2.5 px-4 rounded-xl bg-[#1f1a2e] hover:bg-[#2a233d] border border-white/15 text-[#e2d8ee] text-sm font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>ตั้งค่า</span>
            </button>
          </div>

          {/* Subtle Cloud Save action */}
          {cloudUserEmail ? (
            <button
              type="button"
              onClick={onOpenSettings}
              className="mt-1 py-2 px-3 rounded-lg bg-[#172326]/80 hover:bg-[#1e2f33] border border-[#3fb07a]/30 text-[11px] text-[#a9e8c6] flex items-center justify-center gap-1.5 cursor-pointer truncate"
            >
              {cloudSyncStatus === 'syncing' ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : cloudSyncStatus === 'error' || cloudSyncStatus === 'offline' ? (
                <CloudOff className="w-3.5 h-3.5 text-[#f7d88b] shrink-0" />
              ) : (
                <Cloud className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">
                {cloudSyncStatus === 'syncing'
                  ? 'กำลังซิงก์คลาวด์...'
                  : cloudSyncStatus === 'error' || cloudSyncStatus === 'offline'
                    ? `คลาวด์ขัดข้อง · เก็บบนเครื่องแล้ว`
                    : `ซิงก์คลาวด์แล้ว · ${cloudUserEmail}`}
              </span>
            </button>
          ) : (
            onSignInCloud && (
              <button
                type="button"
                onClick={onSignInCloud}
                className="mt-1 py-2 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-[#d6cde3] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5 text-[#f2c66d] shrink-0" />
                <span>ซิงก์เซฟขึ้นคลาวด์ด้วย Google</span>
              </button>
            )
          )}
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#a99fc0] tabular-nums">
          <span>ผู้นำปลดล็อก {meta.unlockedLeaderIds.length}/9</span>
          <span aria-hidden="true">·</span>
          <span>สถิติสูงสุด รอบ {meta.bestRound}</span>
          {meta.unlockedEndless && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#f2c66d]">
                <Trophy className="w-3.5 h-3.5" />
                ปลดล็อก Endless แล้ว
              </span>
            </>
          )}
        </div>
      </div>
    </main>
  );
};

