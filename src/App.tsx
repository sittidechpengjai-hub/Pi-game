import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  BattleModal,
  CardDetailModal,
  ConfirmPlacementModal,
  EventModal,
  HowToPlayModal,
  OutcomeModal,
  RewardModal,
  SaveConflictModal,
  SettingsModal,
  UnlockModal,
} from './components/GameModals';
import { GameView } from './components/GameView';
import { LeaderSelectScreen } from './components/LeaderSelectScreen';
import { CloudSyncStatus, TitleScreen } from './components/TitleScreen';
import {
  deleteCloudSave,
  fetchCloudSave,
  isQuotaError,
  pushCloudSave,
  signInWithGoogle,
  signOutGoogle,
  subscribeAuth,
} from './game/cloudSync';
import { CARD_MAP } from './game/data/cards';
import { TERRAIN_META } from './game/data/factions';
import {
  MAX_BUILDING_LEVEL,
  advanceAfterBattle,
  applyEventChoice,
  canStartBattle,
  canUpgradePlacedCard,
  claimRewardAndProceed,
  computeKingdomSnapshot,
  continueIntoEndless,
  createNewGame,
  evaluateUnlocks,
  getEffectiveCardCost,
  placeCardFromDraft,
  resolveBattle,
  sellCardFromHand,
  skipDraftForBonus,
  upgradePlacedCard,
  validatePlacement,
} from './game/rules';
import { playSfx } from './game/sound';
import {
  clearAllData,
  exportSaveBundle,
  getLatestLocalTimestampMs,
  loadGameState,
  loadMetaProgress,
  loadSettings,
  parseSaveBundle,
  saveGameState,
  saveMetaProgress,
  saveSettings,
} from './game/storage';
import {
  BoardCell,
  DifficultyId,
  GameSettings,
  GameState,
  MetaProgress,
  PendingPlacement,
  PlacedCard,
  UnlockNotification,
} from './game/types';

type Screen = 'title' | 'select' | 'game';

export default function App() {
  const [meta, setMeta] = useState<MetaProgress>(() => loadMetaProgress());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [savedBoot] = useState(() => loadGameState());
  const [gameState, setGameState] = useState<GameState | null>(savedBoot.state);
  const [screen, setScreen] = useState<Screen>('title');
  const [saveCorrupted, setSaveCorrupted] = useState(savedBoot.corrupted);

  // UI overlays & interaction state
  const [selectedDraftIndex, setSelectedDraftIndex] = useState<number | null>(null);
  const [pendingPlacement, setPendingPlacement] = useState<PendingPlacement | null>(null);
  const [inspectCard, setInspectCard] = useState<{
    cardId: string;
    placed?: PlacedCard;
    cell?: BoardCell;
  } | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    kind: 'error' | 'info' | 'success';
    text: string;
    suggestion?: string;
  } | null>(null);
  const [eventError, setEventError] = useState<string | null>(null);
  const [lastPlacedPos, setLastPlacedPos] = useState<{ row: number; col: number } | null>(null);
  const [resourcePop, setResourcePop] = useState<string | null>(null);
  const [showHowTo, setShowHowTo] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [unlockQueue, setUnlockQueue] = useState<UnlockNotification[]>([]);

  // Cloud save & sync state
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('idle');
  const [cloudMessage, setCloudMessage] = useState<string | null>(null);
  const [saveConflict, setSaveConflict] = useState<{
    localGame: GameState | null;
    localSavedAtMs: number;
    cloudGame: GameState | null;
    cloudMeta: MetaProgress | null;
    cloudSettings: GameSettings | null;
    cloudSavedAtMs: number;
  } | null>(null);

  const cloudDocExistsRef = useRef<boolean | undefined>(undefined);
  const lastSyncedFingerprintRef = useRef<string>('');
  const latestDataRef = useRef({ gameState, meta, settings });
  const initialCloudPullDoneRef = useRef<string | null>(null);

  useEffect(() => {
    latestDataRef.current = { gameState, meta, settings };
  }, [gameState, meta, settings]);

  // Mirror state machine to document.body.dataset.state
  useEffect(() => {
    if (screen === 'title' || screen === 'select') {
      document.body.dataset.state = 'title';
    } else if (gameState?.phase === 'victory' || gameState?.phase === 'defeat') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [screen, gameState?.phase]);

  // Support ?autostart=1 to jump directly into playable game view
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      if (savedBoot.state && savedBoot.state.phase !== 'defeat' && savedBoot.state.phase !== 'victory') {
        setGameState(savedBoot.state);
        setScreen('game');
      } else {
        const fresh = createNewGame('merchant_alara', 'conqueror', false);
        saveGameState(fresh);
        setGameState(fresh);
        setScreen('game');
      }
    }
  }, [savedBoot.state]);

  // Keyboard Enter/Space on title screen starts new flow
  useEffect(() => {
    if (screen !== 'title' || showHowTo || showSettings) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setScreen('select');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, showHowTo, showSettings]);

  const snapshot = useMemo(
    () => (gameState ? computeKingdomSnapshot(gameState) : null),
    [gameState]
  );

  const upgradablePositions = useMemo(() => {
    const set = new Set<string>();
    if (!gameState || gameState.phase !== 'playing') return set;
    for (let r = 0; r < gameState.board.length; r++) {
      for (let c = 0; c < gameState.board[r].length; c++) {
        if (gameState.board[r][c].card && canUpgradePlacedCard(gameState, r, c).ok) {
          set.add(`${r}-${c}`);
        }
      }
    }
    return set;
  }, [gameState]);

  const persistState = useCallback((next: GameState) => {
    const savedAt = saveGameState(next);
    setGameState({ ...next, lastSavedAt: savedAt });
  }, []);

  const syncPushToCloud = useCallback(
    async (
      uid: string,
      data: { gameState: GameState | null; meta: MetaProgress; settings: GameSettings },
      force = false
    ) => {
      const fingerprint = JSON.stringify({
        r: data.gameState?.round ?? 0,
        p: data.gameState?.phase ?? 'none',
        hp: data.gameState?.cityHp ?? 0,
        l: data.gameState?.leaderId ?? '',
        ts: data.gameState?.lastSavedAt ?? '',
        g: data.gameState?.resources.gold ?? 0,
        f: data.gameState?.resources.food ?? 0,
        m: data.gameState?.resources.mana ?? 0,
        meta: data.meta,
        settings: data.settings,
      });
      if (!force && fingerprint === lastSyncedFingerprintRef.current) {
        return;
      }

      setCloudSyncStatus('syncing');
      try {
        await pushCloudSave(
          uid,
          {
            gameState: data.gameState,
            meta: data.meta,
            settings: data.settings,
            clientSavedAtMs: Math.max(Date.now(), getLatestLocalTimestampMs(data.gameState)),
          },
          cloudDocExistsRef.current
        );
        cloudDocExistsRef.current = true;
        lastSyncedFingerprintRef.current = fingerprint;
        setCloudSyncStatus('synced');
        setCloudMessage(null);
      } catch (err) {
        if (isQuotaError(err)) {
          setCloudSyncStatus('error');
          setCloudMessage('โควต้าคลาวด์วันนี้เต็มแล้ว แต่ข้อมูลยังคงบันทึกไว้บนเครื่องอย่างปลอดภัย');
        } else {
          setCloudSyncStatus('offline');
          setCloudMessage('ซิงก์คลาวด์ไม่สำเร็จชั่วคราว ข้อมูลยังถูกบันทึกไว้บนเครื่องแล้ว');
        }
      }
    },
    []
  );

  // Pull cloud save once per signed-in user session
  const pullAndReconcileCloud = useCallback(
    async (uid: string) => {
      setCloudSyncStatus('syncing');
      try {
        const snap = await fetchCloudSave(uid);
        cloudDocExistsRef.current = snap.exists;
        const { gameState: localGame, meta: localMeta, settings: localSettings } = latestDataRef.current;
        const localTs = getLatestLocalTimestampMs(localGame);

        if (!snap.exists) {
          await syncPushToCloud(uid, { gameState: localGame, meta: localMeta, settings: localSettings }, true);
          return;
        }

        // If local has no run but cloud has one -> silently restore cloud
        if (!localGame && snap.gameState) {
          saveGameState(snap.gameState);
          if (snap.meta) {
            saveMetaProgress(snap.meta);
            setMeta(snap.meta);
          }
          if (snap.settings) {
            saveSettings(snap.settings);
            setSettings(snap.settings);
          }
          setGameState(snap.gameState);
          setCloudSyncStatus('synced');
          setCloudMessage('กู้คืนเซฟจากคลาวด์เรียบร้อยแล้ว');
          return;
        }

        // If cloud has no run and local has one -> upload local
        if (localGame && !snap.gameState) {
          await syncPushToCloud(uid, { gameState: localGame, meta: localMeta, settings: localSettings }, true);
          return;
        }

        // Both have saves -> detect meaningful divergence
        if (localGame && snap.gameState) {
          const sameRun =
            localGame.leaderId === snap.gameState.leaderId &&
            localGame.round === snap.gameState.round &&
            localGame.cityHp === snap.gameState.cityHp &&
            localGame.phase === snap.gameState.phase;

          if (!sameRun) {
            setCloudSyncStatus('idle');
            setSaveConflict({
              localGame,
              localSavedAtMs: localTs,
              cloudGame: snap.gameState,
              cloudMeta: snap.meta,
              cloudSettings: snap.settings,
              cloudSavedAtMs: snap.clientSavedAtMs,
            });
            return;
          }
        }

        // Otherwise keep whichever side is newer silently
        if (snap.clientSavedAtMs > localTs + 2000 && snap.gameState) {
          saveGameState(snap.gameState);
          if (snap.meta) {
            saveMetaProgress(snap.meta);
            setMeta(snap.meta);
          }
          if (snap.settings) {
            saveSettings(snap.settings);
            setSettings(snap.settings);
          }
          setGameState(snap.gameState);
          setCloudSyncStatus('synced');
        } else {
          await syncPushToCloud(uid, { gameState: localGame, meta: localMeta, settings: localSettings }, true);
        }
      } catch (err) {
        if (isQuotaError(err)) {
          setCloudSyncStatus('error');
          setCloudMessage('โควต้าคลาวด์วันนี้เต็มแล้ว แต่ข้อมูลบนเครื่องยังใช้งานได้ปกติ');
        } else {
          setCloudSyncStatus('offline');
          setCloudMessage('ไม่สามารถเชื่อมต่อคลาวด์ได้ชั่วคราว เล่นต่อจากเซฟบนเครื่องได้เลย');
        }
      }
    },
    [syncPushToCloud]
  );

  // Subscribe to Firebase Auth readiness
  useEffect(() => {
    const unsubscribe = subscribeAuth((user, ready) => {
      setCloudUser(user);
      setAuthReady(ready);
      if (!user) {
        initialCloudPullDoneRef.current = null;
        cloudDocExistsRef.current = undefined;
        setCloudSyncStatus('idle');
      } else if (initialCloudPullDoneRef.current !== user.uid) {
        initialCloudPullDoneRef.current = user.uid;
        void pullAndReconcileCloud(user.uid);
      }
    });
    return unsubscribe;
  }, [pullAndReconcileCloud]);

  // Debounced cloud auto-sync on meaningful state changes (never writes during conflict prompt)
  useEffect(() => {
    if (!authReady || !cloudUser || saveConflict) return;
    if (initialCloudPullDoneRef.current !== cloudUser.uid) return;
    const timer = window.setTimeout(() => {
      void syncPushToCloud(cloudUser.uid, { gameState, meta, settings });
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [authReady, cloudUser, gameState, meta, settings, saveConflict, syncPushToCloud]);

  const handleSignInCloud = async () => {
    setCloudMessage(null);
    try {
      await signInWithGoogle();
    } catch {
      setCloudSyncStatus('error');
      setCloudMessage('ยกเลิกหรือไม่สามารถเข้าสู่ระบบด้วย Google ได้ กรุณาลองใหม่อีกครั้ง');
    }
  };

  const handleSignOutCloud = async () => {
    try {
      await signOutGoogle();
      setCloudMessage('ออกจากระบบคลาวด์แล้ว เซฟบนเครื่องยังคงอยู่ครบถ้วน');
    } catch {
      setCloudMessage('ไม่สามารถออกจากระบบได้ชั่วคราว');
    }
  };

  const handleSyncNow = async () => {
    if (!cloudUser) return;
    setCloudMessage(null);
    await syncPushToCloud(cloudUser.uid, { gameState, meta, settings }, true);
  };

  const handlePickLocalConflict = () => {
    if (!saveConflict || !cloudUser) {
      setSaveConflict(null);
      return;
    }
    const chosen = saveConflict;
    setSaveConflict(null);
    void syncPushToCloud(
      cloudUser.uid,
      { gameState: chosen.localGame, meta, settings },
      true
    );
    setCloudMessage('เลือกใช้เซฟบนเครื่องและอัปเดตขึ้นคลาวด์เรียบร้อยแล้ว');
  };

  const handlePickCloudConflict = () => {
    if (!saveConflict) return;
    const chosen = saveConflict;
    setSaveConflict(null);
    if (chosen.cloudGame) {
      saveGameState(chosen.cloudGame);
      setGameState(chosen.cloudGame);
    } else {
      setGameState(null);
    }
    if (chosen.cloudMeta) {
      saveMetaProgress(chosen.cloudMeta);
      setMeta(chosen.cloudMeta);
    }
    if (chosen.cloudSettings) {
      saveSettings(chosen.cloudSettings);
      setSettings(chosen.cloudSettings);
    }
    setCloudSyncStatus('synced');
    setCloudMessage('กู้คืนเซฟจากคลาวด์เรียบร้อยแล้ว');
  };

  const handleExportBackup = () => {
    const json = exportSaveBundle(gameState, meta, settings);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nine-realms-save-r${gameState?.round ?? 0}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setCloudMessage('ดาวน์โหลดไฟล์สำรอง (.json) เรียบร้อยแล้ว');
  };

  const handleImportBackup = (jsonText: string) => {
    const res = parseSaveBundle(jsonText);
    if (!res.ok) {
      setCloudMessage(res.error);
      return;
    }
    if (res.gameState) {
      saveGameState(res.gameState);
      setGameState(res.gameState);
    } else {
      setGameState(null);
    }
    saveMetaProgress(res.meta);
    setMeta(res.meta);
    saveSettings(res.settings);
    setSettings(res.settings);
    setSaveCorrupted(false);
    setCloudMessage('นำเข้าไฟล์เซฟเรียบร้อยแล้ว');
    if (cloudUser) {
      void syncPushToCloud(
        cloudUser.uid,
        { gameState: res.gameState, meta: res.meta, settings: res.settings },
        true
      );
    }
  };

  const checkAndRecordUnlocks = useCallback(
    (nextState: GameState) => {
      const { meta: nextMeta, notifications } = evaluateUnlocks(meta, nextState);
      setMeta(nextMeta);
      saveMetaProgress(nextMeta);
      if (notifications.length > 0) {
        playSfx('unlock', settings.soundEnabled);
        setUnlockQueue((prev) => [...prev, ...notifications]);
      }
    },
    [meta, settings.soundEnabled]
  );

  const triggerResourcePop = (text: string) => {
    setResourcePop(text);
    window.setTimeout(() => setResourcePop(null), 950);
  };

  const handleStartNewGame = (leaderId: string, difficulty: DifficultyId, isEndless: boolean) => {
    playSfx('click', settings.soundEnabled);
    const fresh = createNewGame(leaderId, difficulty, isEndless);
    setSaveCorrupted(false);
    setSelectedDraftIndex(null);
    setPendingPlacement(null);
    setFeedbackBanner({
      kind: 'info',
      text: 'เริ่มต้นอาณาจักรใหม่เรียบร้อย เล่นหรือขายการ์ดบนมือให้เหลือ ≤ 2 ใบเพื่อเริ่มสู้',
    });
    persistState(fresh);
    setScreen('game');
  };

  const handleContinue = () => {
    if (!gameState) return;
    playSfx('click', settings.soundEnabled);
    setScreen('game');
  };

  const handleToggleSound = () => {
    const next = { ...settings, soundEnabled: !settings.soundEnabled };
    setSettings(next);
    saveSettings(next);
    if (next.soundEnabled) playSfx('click', true);
  };

  const handleToggleSpeed = () => {
    const next: GameSettings = {
      ...settings,
      battleSpeed: settings.battleSpeed === 'fast' ? 'normal' : 'fast',
    };
    setSettings(next);
    saveSettings(next);
    playSfx('click', settings.soundEnabled);
  };

  const handleClearSave = () => {
    clearAllData();
    if (cloudUser) {
      cloudDocExistsRef.current = false;
      lastSyncedFingerprintRef.current = '';
      void deleteCloudSave(cloudUser.uid).catch(() => {
        setCloudMessage('ล้างข้อมูลบนเครื่องแล้ว แต่ลบสำเนาคลาวด์ไม่สำเร็จชั่วคราว');
      });
    }
    setGameState(null);
    setMeta(loadMetaProgress());
    setSaveCorrupted(false);
    setShowSettings(false);
    setScreen('title');
    setFeedbackBanner(null);
  };

  const handleCellClick = (cell: BoardCell) => {
    if (!gameState || selectedDraftIndex === null) return;
    const cardId = gameState.draftHand[selectedDraftIndex];
    if (!cardId) return;
    const card = CARD_MAP[cardId];
    if (!card) return;

    const check = validatePlacement(gameState, cardId, cell.row, cell.col);
    if (!check.ok) {
      playSfx('error', settings.soundEnabled);
      setFeedbackBanner({
        kind: 'error',
        text: check.reason ?? 'ไม่สามารถวางการ์ดที่ช่องนี้ได้',
        suggestion: check.suggestion,
      });
      return;
    }

    playSfx('click', settings.soundEnabled);
    setPendingPlacement({
      cardId,
      draftIndex: selectedDraftIndex,
      row: cell.row,
      col: cell.col,
      cost: check.cost,
      hpCost: check.hpCost,
      isSpell: card.type === 'spell',
    });
  };

  const handleCastSelectedSpell = () => {
    if (!gameState || selectedDraftIndex === null) return;
    const cardId = gameState.draftHand[selectedDraftIndex];
    if (!cardId) return;
    const card = CARD_MAP[cardId];
    if (!card || card.type !== 'spell') return;

    const check = validatePlacement(gameState, cardId, 0, 0);
    if (!check.ok) {
      playSfx('error', settings.soundEnabled);
      setFeedbackBanner({
        kind: 'error',
        text: check.reason ?? 'ไม่สามารถใช้เวทมนตร์นี้ได้',
        suggestion: check.suggestion,
      });
      return;
    }
    setPendingPlacement({
      cardId,
      draftIndex: selectedDraftIndex,
      row: 0,
      col: 0,
      cost: check.cost,
      hpCost: check.hpCost,
      isSpell: true,
    });
  };

  const handleConfirmPlacement = () => {
    if (!gameState || !pendingPlacement) return;
    const res = placeCardFromDraft(
      gameState,
      pendingPlacement.draftIndex,
      pendingPlacement.row,
      pendingPlacement.col
    );
    setPendingPlacement(null);
    if (res.error) {
      playSfx('error', settings.soundEnabled);
      setFeedbackBanner({ kind: 'error', text: res.error, suggestion: res.suggestion });
      return;
    }

    playSfx(pendingPlacement.isSpell ? 'spell' : 'place', settings.soundEnabled);
    setSelectedDraftIndex(null);
    if (!pendingPlacement.isSpell) {
      setLastPlacedPos({ row: pendingPlacement.row, col: pendingPlacement.col });
      window.setTimeout(() => setLastPlacedPos(null), 420);
    }
    setFeedbackBanner({ kind: 'success', text: res.message ?? 'วางการ์ดสำเร็จ' });
    persistState(res.state);
  };

  const handleSellCard = (draftIndex: number) => {
    if (!gameState) return;
    const res = sellCardFromHand(gameState, draftIndex);
    if (res.error) {
      playSfx('error', settings.soundEnabled);
      setFeedbackBanner({ kind: 'error', text: res.error });
      return;
    }
    playSfx('coin', settings.soundEnabled);
    setSelectedDraftIndex((prev) => {
      if (prev === null) return null;
      if (prev === draftIndex) return null;
      return prev > draftIndex ? prev - 1 : prev;
    });
    triggerResourcePop(`+${res.goldEarned} เหรียญ`);
    setFeedbackBanner({
      kind: 'success',
      text: res.message ?? `ขายการ์ดรับ +${res.goldEarned} เหรียญ`,
    });
    persistState(res.state);
  };

  const handleUpgradePlaced = (row: number, col: number) => {
    if (!gameState) return;
    const res = upgradePlacedCard(gameState, row, col);
    if (res.error) {
      playSfx('error', settings.soundEnabled);
      setFeedbackBanner({ kind: 'error', text: res.error });
      return;
    }
    playSfx('unlock', settings.soundEnabled);
    const updatedCell = res.state.board[row]?.[col];
    if (updatedCell?.card) {
      setInspectCard({
        cardId: updatedCell.card.cardId,
        placed: updatedCell.card,
        cell: updatedCell,
      });
    }
    setFeedbackBanner({
      kind: 'success',
      text: res.message ?? 'อัปเกรดสิ่งก่อสร้างสำเร็จ',
    });
    persistState(res.state);
  };

  const handleSkipDraft = () => {
    if (!gameState) return;
    playSfx('coin', settings.soundEnabled);
    const next = skipDraftForBonus(gameState);
    setSelectedDraftIndex(null);
    triggerResourcePop('+4 เหรียญ +3 เสบียง');
    setFeedbackBanner({
      kind: 'success',
      text: 'ข้ามการเลือกการ์ดและรับทรัพยากรเสริมเรียบร้อย พร้อมเริ่มการต่อสู้!',
    });
    persistState(next);
  };

  const handleStartBattle = () => {
    if (!gameState) return;
    const gate = canStartBattle(gameState);
    if (!gate.ok) {
      playSfx('error', settings.soundEnabled);
      setFeedbackBanner({
        kind: 'error',
        text: gate.reason ?? 'ยังไม่สามารถเริ่มต่อสู้ได้ กรุณาลดการ์ดบนมือเหลือไม่เกิน 2 ใบ',
      });
      return;
    }
    playSfx('hit', settings.soundEnabled);
    setSelectedDraftIndex(null);
    setPendingPlacement(null);
    const { state: afterBattle, summary } = resolveBattle(gameState);
    persistState(afterBattle);
    checkAndRecordUnlocks(afterBattle);
    if (summary.won) {
      playSfx('victory', settings.soundEnabled);
    } else {
      playSfx('defeat', settings.soundEnabled);
    }
  };

  const handleBattleProceed = () => {
    if (!gameState) return;
    const next = advanceAfterBattle(gameState);
    persistState(next);
    checkAndRecordUnlocks(next);
  };

  const handleClaimReward = (rewardId: string) => {
    if (!gameState) return;
    playSfx('coin', settings.soundEnabled);
    const next = claimRewardAndProceed(gameState, rewardId);
    setFeedbackBanner(
      next.pendingEvent
        ? null
        : { kind: 'info', text: `เข้าสู่รอบที่ ${next.round} แล้ว! เลือกการ์ดใบถัดไปได้เลย` }
    );
    persistState(next);
  };

  const handleEventChoice = (choiceId: string) => {
    if (!gameState) return;
    const res = applyEventChoice(gameState, choiceId);
    if (res.error) {
      playSfx('error', settings.soundEnabled);
      setEventError(res.error);
      return;
    }
    setEventError(null);
    playSfx('place', settings.soundEnabled);
    setFeedbackBanner({
      kind: 'success',
      text: res.resultText ?? 'ดำเนินการสำเร็จ',
    });
    persistState(res.state);
  };

  const handleEnterEndless = () => {
    if (!gameState) return;
    playSfx('unlock', settings.soundEnabled);
    const next = continueIntoEndless(gameState);
    setFeedbackBanner({
      kind: 'info',
      text: 'เข้าสู่โหมดไร้ขีดจำกัด (Endless)! ทดสอบอาณาจักรของคุณจนกว่าจะพ่ายแพ้',
    });
    persistState(next);
  };

  return (
    <>
      {screen === 'title' && (
        <TitleScreen
          hasSave={Boolean(gameState && gameState.phase !== 'defeat')}
          saveCorrupted={saveCorrupted}
          saveRound={gameState?.round}
          lastSavedAt={gameState?.lastSavedAt}
          cloudUserEmail={cloudUser?.email}
          cloudSyncStatus={cloudSyncStatus}
          meta={meta}
          onStartNew={() => {
            playSfx('click', settings.soundEnabled);
            setScreen('select');
          }}
          onContinue={handleContinue}
          onSignInCloud={handleSignInCloud}
          onOpenHowTo={() => setShowHowTo(true)}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {screen === 'select' && (
        <LeaderSelectScreen
          meta={meta}
          onBack={() => setScreen('title')}
          onStartGame={handleStartNewGame}
        />
      )}

      {screen === 'game' && gameState && snapshot && (
        <GameView
          state={gameState}
          snapshot={snapshot}
          selectedDraftIndex={selectedDraftIndex}
          feedbackBanner={feedbackBanner}
          lastPlacedPos={lastPlacedPos}
          upgradablePositions={upgradablePositions}
          resourcePop={resourcePop}
          onSelectDraft={setSelectedDraftIndex}
          onInspectCardId={(cardId) => setInspectCard({ cardId })}
          onInspectPlaced={(placed, cell) => setInspectCard({ cardId: placed.cardId, placed, cell })}
          onCellClick={handleCellClick}
          onCastSelectedSpell={handleCastSelectedSpell}
          onSellCard={handleSellCard}
          onSkipDraft={handleSkipDraft}
          onStartBattle={handleStartBattle}
          onOpenHowTo={() => setShowHowTo(true)}
          onOpenSettings={() => setShowSettings(true)}
          onBackTitle={() => setScreen('title')}
          onDismissBanner={() => setFeedbackBanner(null)}
        />
      )}

      {/* Modals */}
      {inspectCard && gameState && snapshot && CARD_MAP[inspectCard.cardId] && (
        <CardDetailModal
          card={CARD_MAP[inspectCard.cardId]}
          effectiveCost={getEffectiveCardCost(gameState, CARD_MAP[inspectCard.cardId])}
          placed={inspectCard.placed}
          cell={inspectCard.cell}
          computed={inspectCard.placed ? snapshot.cardStats[inspectCard.placed.instanceId] : undefined}
          upgradeInfo={
            inspectCard.placed && inspectCard.cell
              ? (() => {
                  const check = canUpgradePlacedCard(gameState, inspectCard.cell.row, inspectCard.cell.col);
                  return {
                    canUpgrade: check.ok,
                    cost: check.cost,
                    reason: check.reason,
                    maxLevel: inspectCard.placed.level >= MAX_BUILDING_LEVEL,
                  };
                })()
              : undefined
          }
          onUpgrade={
            inspectCard.cell
              ? () => handleUpgradePlaced(inspectCard.cell!.row, inspectCard.cell!.col)
              : undefined
          }
          onClose={() => setInspectCard(null)}
        />
      )}

      {pendingPlacement && gameState && (
        <ConfirmPlacementModal
          pending={pendingPlacement}
          currentResources={gameState.resources}
          currentHp={gameState.cityHp}
          terrainLabel={
            pendingPlacement.isSpell
              ? undefined
              : TERRAIN_META[gameState.board[pendingPlacement.row][pendingPlacement.col].terrain].label
          }
          onConfirm={handleConfirmPlacement}
          onCancel={() => setPendingPlacement(null)}
        />
      )}

      {screen === 'game' && gameState?.phase === 'event' && gameState.pendingEvent && (
        <EventModal
          event={gameState.pendingEvent}
          resources={gameState.resources}
          cityHp={gameState.cityHp}
          errorMsg={eventError}
          onChoose={handleEventChoice}
        />
      )}

      {screen === 'game' && gameState?.phase === 'battle' && gameState.lastBattle && (
        <BattleModal
          summary={gameState.lastBattle}
          speed={settings.battleSpeed}
          leaderId={gameState.leaderId}
          onProceed={handleBattleProceed}
        />
      )}

      {screen === 'game' && gameState?.phase === 'reward' && gameState.pendingRewards.length > 0 && (
        <RewardModal
          rewards={gameState.pendingRewards}
          round={gameState.round}
          onClaim={handleClaimReward}
        />
      )}

      {screen === 'game' &&
        (gameState?.phase === 'victory' || gameState?.phase === 'defeat') && (
          <OutcomeModal
            state={gameState}
            onEnterEndless={handleEnterEndless}
            onPlayAgain={() => setScreen('select')}
            onBackTitle={() => setScreen('title')}
          />
        )}

      {unlockQueue.length > 0 && gameState?.phase !== 'battle' && (
        <UnlockModal unlocks={unlockQueue} onClose={() => setUnlockQueue([])} />
      )}

      {showHowTo && <HowToPlayModal onClose={() => setShowHowTo(false)} />}

      {saveConflict && (
        <SaveConflictModal
          localGame={saveConflict.localGame}
          localSavedAtMs={saveConflict.localSavedAtMs}
          cloudGame={saveConflict.cloudGame}
          cloudSavedAtMs={saveConflict.cloudSavedAtMs}
          onPickLocal={handlePickLocalConflict}
          onPickCloud={handlePickCloudConflict}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          hasSave={Boolean(gameState)}
          lastSavedAt={gameState?.lastSavedAt}
          cloudUserEmail={cloudUser?.email}
          cloudSyncStatus={cloudSyncStatus}
          cloudMessage={cloudMessage}
          onSignInCloud={handleSignInCloud}
          onSignOutCloud={handleSignOutCloud}
          onSyncNow={handleSyncNow}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onToggleSound={handleToggleSound}
          onToggleSpeed={handleToggleSpeed}
          onClearSave={handleClearSave}
          onClose={() => setShowSettings(false)}
        />
      )}
    </>
  );
}
