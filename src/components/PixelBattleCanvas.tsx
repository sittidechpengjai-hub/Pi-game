import React, { useEffect, useRef } from 'react';
import { BattleStep } from '../game/types';

interface PixelBattleCanvasProps {
  playerColor: string;
  playerAccent: string;
  enemyColor: string;
  enemyAccent: string;
  enemyIsBoss: boolean;
  currentStep: BattleStep;
  stepIndex: number;
  done: boolean;
  won: boolean;
}

interface FloatingNum {
  text: string;
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

interface Projectile {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  color: string;
  trail: string;
  active: boolean;
}

/** Crisp 16x16-style pixel warrior drawn onto low-res offscreen coordinates (160x68 logical canvas) */
function drawPixelHero(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bodyColor: string,
  accent: string,
  flipX: boolean,
  flash: boolean,
  isBoss: boolean,
  bob: number
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));
  if (flipX) {
    ctx.scale(-1, 1);
  }
  const s = isBoss ? 1.35 : 1;
  ctx.scale(s, s);

  const px = (gx: number, gy: number, w: number, h: number, col: string) => {
    ctx.fillStyle = flash ? '#fff9e8' : col;
    ctx.fillRect(Math.round(gx), Math.round(gy), Math.round(w), Math.round(h));
  };

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(-7, 13, 14, 3);

  // Legs / boots
  px(-4, 9, 3, 4, '#241b2e');
  px(2, 9, 3, 4, '#241b2e');
  px(-4, 12, 4, 2, '#140f1c');
  px(2, 12, 4, 2, '#140f1c');

  // Cloak / cape
  px(-7, -2, 3, 11, accent);
  px(-8, 1, 2, 7, bodyColor);

  // Armor torso
  px(-5, -2, 10, 11, bodyColor);
  px(-3, 0, 6, 4, accent); // chestplate highlight
  px(-5, 6, 10, 2, '#1e1624'); // belt
  px(-1, 6, 2, 2, '#f7d47c'); // buckle

  // Head / helm
  px(-4, -10, 8, 8, '#f0d4b8');
  px(-5, -11, 10, 4, bodyColor);
  px(-5, -12, 10, 2, accent);
  // Boss crown / plume
  if (isBoss) {
    px(-5, -15, 2, 4, '#f7c552');
    px(-1, -17, 2, 6, '#f7c552');
    px(3, -15, 2, 4, '#f7c552');
    px(-4, -12, 8, 2, '#d94a54');
  } else {
    px(-2, -14, 4, 2, accent);
  }

  // Eye
  px(1, -6, 2, 2, flash ? '#fff' : isBoss ? '#ff616d' : '#1b1626');

  // Shield on off-hand (player vibe) or claw guard
  px(4, 0, 4, 7, accent);
  px(5, 1, 2, 5, bodyColor);

  // Sword / weapon
  px(6, -6, 2, 9, '#d9e4f2');
  px(7, -8, 1, 3, '#ffffff');
  px(4, 2, 6, 2, '#f2c66d');

  ctx.restore();
}

export const PixelBattleCanvas: React.FC<PixelBattleCanvasProps> = ({
  playerColor,
  playerAccent,
  enemyColor,
  enemyAccent,
  enemyIsBoss,
  currentStep,
  stepIndex,
  done,
  won,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<{
    playerX: number;
    enemyX: number;
    playerFlash: number;
    enemyFlash: number;
    slashTimer: number;
    slashX: number;
    slashColor: string;
    shake: number;
    proj: Projectile;
    nums: FloatingNum[];
    sparks: Spark[];
    time: number;
  }>({
    playerX: 40,
    enemyX: 120,
    playerFlash: 0,
    enemyFlash: 0,
    slashTimer: 0,
    slashX: 80,
    slashColor: '#ffe89e',
    shake: 0,
    proj: { x: 0, y: 0, targetX: 0, targetY: 0, color: '#ffe89e', trail: '#f0784f', active: false },
    nums: [],
    sparks: [],
    time: 0,
  });

  // Trigger pixel attack / hit / heal animation whenever stepIndex advances
  useEffect(() => {
    const a = animRef.current;
    const spawnSparks = (cx: number, cy: number, color: string, count: number) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.6 + Math.random() * 1.9;
        a.sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          color,
          size: Math.random() > 0.5 ? 2 : 1,
          life: 18 + Math.floor(Math.random() * 14),
        });
      }
    };

    if (currentStep.actor === 'player' && currentStep.damageToEnemy) {
      a.playerX = 86;
      a.enemyFlash = 10;
      a.enemyX = 128;
      a.slashTimer = 14;
      a.slashX = 114;
      a.slashColor = playerAccent || '#ffe89e';
      a.shake = 4;
      a.proj = {
        x: 56,
        y: 42,
        targetX: 118,
        targetY: 42,
        color: '#fff3c4',
        trail: playerAccent,
        active: true,
      };
      spawnSparks(118, 42, playerAccent, 12);
      a.nums.push({
        text: `-${currentStep.damageToEnemy}`,
        x: 118,
        y: 24,
        color: '#ffe07a',
        life: 44,
        maxLife: 44,
      });
    } else if (currentStep.actor === 'enemy' && currentStep.damageToPlayer) {
      a.enemyX = 76;
      a.playerFlash = 10;
      a.playerX = 32;
      a.slashTimer = 14;
      a.slashX = 46;
      a.slashColor = '#ff8a96';
      a.shake = 5;
      a.proj = {
        x: 104,
        y: 42,
        targetX: 44,
        targetY: 42,
        color: '#ffc7cd',
        trail: enemyAccent,
        active: true,
      };
      spawnSparks(44, 42, '#ff616d', 12);
      a.nums.push({
        text: `-${currentStep.damageToPlayer}`,
        x: 42,
        y: 24,
        color: '#ff7d88',
        life: 44,
        maxLife: 44,
      });
    }

    if (currentStep.healPlayer) {
      spawnSparks(40, 42, '#57cf92', 10);
      a.nums.push({
        text: `+${currentStep.healPlayer}`,
        x: 34,
        y: 18,
        color: '#8ee6b5',
        life: 44,
        maxLife: 44,
      });
    }
  }, [stepIndex, currentStep, playerAccent, enemyAccent]);

  // 60fps crisp pixel render loop
  useEffect(() => {
    let rafId = 0;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 160;
    const H = 68;

    const render = () => {
      const a = animRef.current;
      a.time += 1;

      // Ease fighters back to home positions
      a.playerX += (40 - a.playerX) * 0.16;
      a.enemyX += (120 - a.enemyX) * 0.16;
      if (a.playerFlash > 0) a.playerFlash -= 1;
      if (a.enemyFlash > 0) a.enemyFlash -= 1;
      if (a.slashTimer > 0) a.slashTimer -= 1;
      if (a.shake > 0) a.shake *= 0.78;

      const shakeX = a.shake > 0.3 ? (Math.random() - 0.5) * a.shake : 0;
      const shakeY = a.shake > 0.3 ? (Math.random() - 0.5) * a.shake * 0.6 : 0;

      ctx.imageSmoothingEnabled = false;
      ctx.save();
      ctx.translate(Math.round(shakeX), Math.round(shakeY));

      // ---- 2D + Pixel Fantasy Sky Backdrop ----
      const sky = ctx.createLinearGradient(0, 0, 0, 48);
      sky.addColorStop(0, '#130f22');
      sky.addColorStop(0.65, '#251a36');
      sky.addColorStop(1, '#3b2434');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, 48);

      // Moon & pixel stars
      ctx.fillStyle = '#f9e7b2';
      ctx.fillRect(76, 8, 8, 8);
      ctx.fillStyle = '#fff9e6';
      ctx.fillRect(77, 9, 6, 6);
      ctx.fillStyle = '#251a36';
      ctx.fillRect(81, 8, 4, 4);

      const stars = [
        [14, 7], [28, 13], [46, 6], [62, 16], [100, 9], [118, 14], [136, 7], [148, 18],
      ];
      for (const [sx, sy] of stars) {
        const twinkle = (a.time + sx * 3) % 70 < 35 ? 0.85 : 0.35;
        ctx.fillStyle = `rgba(255,244,205,${twinkle})`;
        ctx.fillRect(sx, sy, 1, 1);
      }

      // Distant pixel mountain ridge + castle silhouettes
      ctx.fillStyle = '#1b1429';
      ctx.fillRect(0, 34, W, 16);
      ctx.beginPath();
      ctx.moveTo(0, 38);
      ctx.lineTo(18, 24);
      ctx.lineTo(36, 36);
      ctx.lineTo(58, 26);
      ctx.lineTo(80, 36);
      ctx.lineTo(106, 22);
      ctx.lineTo(132, 34);
      ctx.lineTo(160, 26);
      ctx.lineTo(160, 48);
      ctx.lineTo(0, 48);
      ctx.closePath();
      ctx.fill();

      // Tiny pixel watchtower left & fortress right
      ctx.fillStyle = '#2d243b';
      ctx.fillRect(6, 28, 8, 18);
      ctx.fillRect(5, 26, 2, 2);
      ctx.fillRect(9, 26, 2, 2);
      ctx.fillRect(13, 26, 2, 2);
      ctx.fillStyle = '#f2c66d';
      ctx.fillRect(9, 32, 2, 2);

      ctx.fillStyle = '#2e1a24';
      ctx.fillRect(145, 26, 10, 20);
      ctx.fillRect(144, 24, 2, 2);
      ctx.fillRect(149, 24, 2, 2);
      ctx.fillRect(154, 24, 2, 2);
      ctx.fillStyle = '#ff616d';
      ctx.fillRect(149, 31, 2, 3);

      // ---- Ground (layered pixel stone & meadow) ----
      ctx.fillStyle = '#1e3a2f';
      ctx.fillRect(0, 46, W, 6);
      ctx.fillStyle = '#2a5241';
      ctx.fillRect(0, 46, W, 2);
      ctx.fillStyle = '#1b1624';
      ctx.fillRect(0, 52, W, 16);
      // Pixel grass blades & cobblestone dots
      for (let gx = 4; gx < W; gx += 12) {
        ctx.fillStyle = '#407a5f';
        ctx.fillRect(gx, 45, 2, 2);
        ctx.fillStyle = '#2b2438';
        ctx.fillRect((gx + 5) % W, 55, 4, 2);
        ctx.fillRect((gx + 1) % W, 60, 5, 2);
      }

      // Banners in ground behind fighters
      ctx.fillStyle = '#4a3525';
      ctx.fillRect(20, 32, 1, 16);
      ctx.fillStyle = playerColor;
      ctx.fillRect(14, 33, 6, 4);
      ctx.fillStyle = playerAccent;
      ctx.fillRect(15, 34, 2, 2);

      ctx.fillStyle = '#4a3525';
      ctx.fillRect(139, 32, 1, 16);
      ctx.fillStyle = enemyColor;
      ctx.fillRect(140, 33, 6, 4);
      ctx.fillStyle = enemyAccent;
      ctx.fillRect(142, 34, 2, 2);

      // Small pixel ally archer behind player
      const bobAlly = Math.round(Math.sin(a.time * 0.08 + 1.2) * 1);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(18, 49, 8, 2);
      ctx.fillStyle = playerColor;
      ctx.fillRect(20, 40 + bobAlly, 5, 8);
      ctx.fillStyle = '#f0d4b8';
      ctx.fillRect(20, 36 + bobAlly, 4, 4);
      ctx.fillStyle = playerAccent;
      ctx.fillRect(25, 39 + bobAlly, 2, 7);

      // ---- Player & Enemy Hero Pixel Sprites ----
      const pBob = done && !won ? 0 : Math.round(Math.sin(a.time * 0.1) * 1.2);
      const eBob = done && won ? 0 : Math.round(Math.sin(a.time * 0.09 + 2.4) * 1.2);

      if (!(done && !won)) {
        drawPixelHero(
          ctx,
          a.playerX,
          36,
          playerColor,
          playerAccent,
          false,
          a.playerFlash > 0,
          false,
          pBob
        );
      } else {
        // Defeated faded silhouette
        ctx.globalAlpha = 0.35;
        drawPixelHero(ctx, a.playerX, 42, playerColor, playerAccent, false, false, false, 0);
        ctx.globalAlpha = 1;
      }

      if (!(done && won)) {
        drawPixelHero(
          ctx,
          a.enemyX,
          enemyIsBoss ? 32 : 36,
          enemyColor,
          enemyAccent,
          true,
          a.enemyFlash > 0,
          enemyIsBoss,
          eBob
        );
      } else {
        ctx.globalAlpha = 0.3;
        drawPixelHero(ctx, a.enemyX, 42, enemyColor, enemyAccent, true, false, enemyIsBoss, 0);
        ctx.globalAlpha = 1;
      }

      // ---- Projectile ----
      if (a.proj.active) {
        a.proj.x += (a.proj.targetX - a.proj.x) * 0.35;
        ctx.fillStyle = a.proj.trail;
        ctx.fillRect(Math.round(a.proj.x - 4), Math.round(a.proj.y - 1), 6, 3);
        ctx.fillStyle = a.proj.color;
        ctx.fillRect(Math.round(a.proj.x), Math.round(a.proj.y - 2), 4, 4);
        if (Math.abs(a.proj.targetX - a.proj.x) < 4) {
          a.proj.active = false;
        }
      }

      // ---- Slash impact arc ----
      if (a.slashTimer > 0) {
        ctx.fillStyle = a.slashColor;
        const t = a.slashTimer;
        ctx.fillRect(Math.round(a.slashX - 4), 30 + (14 - t), 2, 10);
        ctx.fillRect(Math.round(a.slashX - 1), 33 + Math.round((14 - t) * 0.6), 3, 8);
        ctx.fillRect(Math.round(a.slashX + 2), 36, 2, 6);
      }

      // ---- Pixel sparks ----
      for (let i = a.sparks.length - 1; i >= 0; i--) {
        const sp = a.sparks[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.1;
        sp.life -= 1;
        if (sp.life <= 0) {
          a.sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
      }

      // ---- Floating pixel damage numbers ----
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      for (let i = a.nums.length - 1; i >= 0; i--) {
        const fn = a.nums[i];
        fn.y -= 0.42;
        fn.life -= 1;
        if (fn.life <= 0) {
          a.nums.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.min(1, fn.life / 14);
        ctx.fillStyle = '#0f0c17';
        ctx.fillText(fn.text, Math.round(fn.x) + 1, Math.round(fn.y) + 1);
        ctx.fillStyle = fn.color;
        ctx.fillText(fn.text, Math.round(fn.x), Math.round(fn.y));
        ctx.globalAlpha = 1;
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [playerColor, playerAccent, enemyColor, enemyAccent, enemyIsBoss, done, won]);

  return (
    <canvas
      ref={canvasRef}
      width={160}
      height={68}
      className="w-full h-28 sm:h-36 rounded-xl border border-[#f2c66d]/35 bg-[#130f22] [image-rendering:pixelated] shadow-[inset_0_0_24px_rgba(0,0,0,0.45)]"
      aria-label="แอนิเมชันการต่อสู้แบบพิกเซล"
    />
  );
};
