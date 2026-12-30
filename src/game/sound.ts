let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      try {
        audioCtx = new Ctx();
      } catch {
        return null;
      }
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export type SfxKind = 'click' | 'place' | 'spell' | 'error' | 'coin' | 'hit' | 'victory' | 'defeat' | 'unlock';

export function playSfx(kind: SfxKind, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const tone = (freq: number, dur: number, type: OscillatorType, gainVal: number, delay = 0, endFreq?: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + delay);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + delay + dur);
    gain.gain.setValueAtTime(0.0001, now + delay);
    gain.gain.linearRampToValueAtTime(gainVal, now + delay + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + dur + 0.02);
  };

  switch (kind) {
    case 'click':
      tone(520, 0.06, 'triangle', 0.04, 0, 620);
      break;
    case 'place':
      tone(220, 0.14, 'triangle', 0.09, 0, 320);
      tone(440, 0.18, 'sine', 0.05, 0.04, 587);
      break;
    case 'spell':
      tone(380, 0.22, 'sine', 0.07, 0, 760);
      tone(570, 0.25, 'triangle', 0.05, 0.07, 880);
      break;
    case 'error':
      tone(190, 0.16, 'sawtooth', 0.045, 0, 120);
      break;
    case 'coin':
      tone(740, 0.09, 'sine', 0.05, 0);
      tone(988, 0.15, 'sine', 0.05, 0.06);
      break;
    case 'hit':
      tone(150, 0.12, 'square', 0.05, 0, 70);
      break;
    case 'victory':
      tone(392, 0.18, 'triangle', 0.07, 0);
      tone(494, 0.18, 'triangle', 0.07, 0.1);
      tone(587, 0.22, 'triangle', 0.08, 0.2);
      tone(784, 0.36, 'sine', 0.09, 0.32);
      break;
    case 'defeat':
      tone(294, 0.24, 'sawtooth', 0.05, 0, 220);
      tone(220, 0.35, 'triangle', 0.06, 0.18, 130);
      break;
    case 'unlock':
      tone(523, 0.14, 'sine', 0.07, 0);
      tone(659, 0.14, 'sine', 0.07, 0.08);
      tone(784, 0.16, 'sine', 0.08, 0.16);
      tone(1046, 0.32, 'triangle', 0.08, 0.24);
      break;
  }
}
