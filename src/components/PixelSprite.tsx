import React from 'react';
import { CardCategory } from '../game/types';

interface PixelSpriteProps {
  iconKey: string;
  category: CardCategory;
  color: string;
  accent: string;
  level?: number;
  className?: string;
}

/**
 * Crisp 20x20 pixel-art 2D/2.5D miniature sprites rendered directly on board tiles.
 * Every building, troop, and relic gets a recognizable animated pixel silhouette.
 */
export const PixelSprite: React.FC<PixelSpriteProps> = ({
  iconKey,
  category,
  color,
  accent,
  level = 1,
  className = 'w-11 h-11 sm:w-12 sm:h-12',
}) => {
  const k = iconKey;
  const isFortress =
    k === 'tower' || k === 'bastion' || k === 'citadel' || k === 'sun_fort' || k === 'eternal_gate' || k === 'wall';
  const isSpire = k === 'spire' || k === 'obelisk' || k === 'beacon' || k === 'prism';
  const isSmithy = k === 'anvil' || k === 'sun_anvil' || k === 'hammer' || k === 'furnace' || k === 'volcano' || k === 'cannon' || k === 'bomb' || k === 'flame';
  const isMarket = k === 'market' || k === 'coin_hall' || k === 'vault' || k === 'treasure' || k === 'bazaar' || k === 'chapel' || k === 'ship' || k === 'cart' || k === 'crate';
  const isNature = k === 'berry' || k === 'tree' || k === 'sprout' || k === 'world_seed' || k === 'treant' || k === 'stag' || k === 'windmill' || k === 'spore';
  const isArcher = k === 'bow' || k === 'arrow_wind' || k === 'ballista' || k === 'crossbow' || k === 'feather';
  const isSpear = k === 'spear' || k === 'dagger' || k === 'dark_blade' || k === 'eclipse' || k === 'paladin' || k === 'gold_knight';
  const isArcaneUnit = k === 'lightning' || k === 'bolt_chain' || k === 'spark' || k === 'comet' || k === 'cyclone' || k === 'dragon_wind' || k === 'altar' || k === 'blood_drop' || k === 'skull' || k === 'wraith' || k === 'soul' || k === 'moon_crown' || k === 'crow';
  const isBook = k === 'book' || k === 'codex' || k === 'blood_book' || k === 'scroll_leaf' || k === 'map' || k === 'edict';
  const isRelic = category === 'relic' || k === 'mirror' || k === 'portal' || k === 'hourglass' || k === 'star_throne';

  const tierGold = level >= 3 ? '#ffe07d' : level === 2 ? '#e6c565' : accent;

  return (
    <svg
      viewBox="0 0 20 20"
      className={`${className} overflow-visible select-none`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Grounded pixel contact shadow */}
      <rect x="4" y="17" width="12" height="2" fill="#09070f" opacity="0.62" />
      <rect x="5" y="16" width="10" height="1" fill="#09070f" opacity="0.4" />

      {/* Level aura sparkle for upgraded buildings */}
      {level >= 2 && (
        <g className="animate-rune-pulse">
          <rect x="2" y="15" width="1" height="1" fill={tierGold} />
          <rect x="17" y="15" width="1" height="1" fill={tierGold} />
          {level >= 3 && (
            <>
              <rect x="1" y="11" width="1" height="1" fill={tierGold} />
              <rect x="18" y="11" width="1" height="1" fill={tierGold} />
            </>
          )}
        </g>
      )}

      {/* === BUILDINGS === */}
      {isFortress && (
        <g>
          {/* Base stone wall */}
          <rect x="4" y="7" width="12" height="10" fill="#2e2a3a" />
          <rect x="5" y="8" width="10" height="9" fill={color} />
          <rect x="5" y="8" width="4" height="9" fill="#ffffff" opacity="0.16" />
          <rect x="12" y="8" width="3" height="9" fill="#000000" opacity="0.22" />
          {/* Battlements */}
          <rect x="3" y="4" width="3" height="4" fill={color} />
          <rect x="8" y="4" width="4" height="4" fill={color} />
          <rect x="14" y="4" width="3" height="4" fill={color} />
          <rect x="3" y="4" width="3" height="1" fill={tierGold} />
          <rect x="8" y="4" width="4" height="1" fill={tierGold} />
          <rect x="14" y="4" width="3" height="1" fill={tierGold} />
          {/* Arched gate */}
          <rect x="8" y="12" width="4" height="5" fill="#140f1c" />
          <rect x="9" y="11" width="2" height="1" fill="#140f1c" />
          {/* Blinking beacon window */}
          <rect x="9" y="8" width="2" height="2" fill="#ffe68a" className="animate-flame-flicker" />
          {/* Banner */}
          <rect x="10" y="1" width="1" height="3" fill="#e6dfd1" />
          <rect x="11" y="1" width="3" height="2" fill={accent} className="animate-grass-breeze" />
        </g>
      )}

      {isSpire && (
        <g>
          <rect x="5" y="14" width="10" height="3" fill="#2a223b" />
          <rect x="6" y="11" width="8" height="4" fill={color} />
          <rect x="7" y="7" width="6" height="5" fill={color} />
          <rect x="8" y="4" width="4" height="4" fill={accent} />
          <rect x="7" y="7" width="2" height="7" fill="#ffffff" opacity="0.2" />
          {/* Floating crystal orb */}
          <g className="animate-relic-float">
            <rect x="9" y="1" width="2" height="3" fill="#fff0a8" />
            <rect x="8" y="2" width="4" height="1" fill={accent} />
          </g>
          {/* Glowing slit */}
          <rect x="9" y="8" width="2" height="4" fill="#d9c6ff" className="animate-rune-pulse" />
        </g>
      )}

      {isSmithy && (
        <g>
          {/* Stone forge building */}
          <rect x="3" y="9" width="14" height="8" fill="#3a2824" />
          <rect x="4" y="10" width="12" height="7" fill={color} />
          <rect x="4" y="10" width="5" height="7" fill="#ffffff" opacity="0.12" />
          {/* Roof & chimney */}
          <rect x="2" y="8" width="16" height="2" fill="#261816" />
          <rect x="4" y="6" width="12" height="2" fill={tierGold} />
          <rect x="12" y="3" width="3" height="5" fill="#4f3e3b" />
          {/* Rising pixel ember/smoke */}
          <rect x="13" y="1" width="2" height="2" fill="#ffe1a8" opacity="0.7" className="animate-cloud-drift" />
          {/* Glowing furnace mouth */}
          <rect x="6" y="12" width="5" height="5" fill="#1c0d09" />
          <g className="animate-flame-flicker">
            <rect x="7" y="14" width="3" height="3" fill="#ff7a2f" />
            <rect x="8" y="13" width="1" height="2" fill="#ffe66d" />
          </g>
          {/* Tiny anvil outside */}
          <rect x="12" y="14" width="4" height="1" fill="#cbd5e1" />
          <rect x="13" y="15" width="2" height="2" fill="#64748b" />
        </g>
      )}

      {isMarket && (
        <g>
          {/* Timber walls */}
          <rect x="3" y="9" width="14" height="8" fill="#3d2817" />
          <rect x="4" y="10" width="12" height="7" fill="#f2e4c7" opacity="0.88" />
          {/* Striped awning */}
          <rect x="2" y="6" width="16" height="3" fill={color} />
          <rect x="4" y="6" width="2" height="3" fill="#fff3d1" />
          <rect x="8" y="6" width="2" height="3" fill="#fff3d1" />
          <rect x="12" y="6" width="2" height="3" fill="#fff3d1" />
          <rect x="16" y="6" width="2" height="3" fill="#fff3d1" />
          <rect x="3" y="4" width="14" height="2" fill={tierGold} />
          {/* Door & warm lamp */}
          <rect x="6" y="12" width="4" height="5" fill="#593518" />
          <rect x="12" y="11" width="3" height="3" fill="#ffe17d" className="animate-flame-flicker" />
          {/* Gold coin sign */}
          <rect x="9" y="2" width="2" height="2" fill="#ffd95a" />
        </g>
      )}

      {isNature && (
        <g>
          <rect x="8" y="11" width="4" height="6" fill="#5c3820" />
          <rect x="9" y="11" width="1" height="6" fill="#7d4f2f" />
          <g className="animate-sway-tree" style={{ transformOrigin: '10px 14px' }}>
            <rect x="4" y="8" width="12" height="4" fill="#1e5631" />
            <rect x="5" y="5" width="10" height="4" fill={color} />
            <rect x="6" y="3" width="8" height="3" fill={accent} />
            <rect x="8" y="2" width="4" height="2" fill="#b7f5cf" />
            {/* Berries / blossoms */}
            <rect x="6" y="9" width="1" height="1" fill="#ffd966" />
            <rect x="13" y="7" width="1" height="1" fill="#ff9e80" />
          </g>
        </g>
      )}

      {/* === RELICS / BOOKS === */}
      {!isFortress && !isSpire && !isSmithy && !isMarket && !isNature && (isRelic || isBook) && (
        <g className="animate-relic-float">
          {/* Outer glow diamond */}
          <rect x="7" y="4" width="6" height="10" fill={accent} opacity="0.28" />
          <rect x="5" y="6" width="10" height="6" fill={accent} opacity="0.28" />
          {isBook ? (
            <>
              <rect x="5" y="5" width="10" height="10" fill={color} />
              <rect x="6" y="6" width="8" height="8" fill="#f7edd6" />
              <rect x="9" y="5" width="2" height="10" fill={color} />
              <rect x="7" y="8" width="1" height="1" fill={accent} />
              <rect x="12" y="8" width="1" height="1" fill={accent} />
              <rect x="7" y="10" width="1" height="1" fill="#7c634a" />
              <rect x="12" y="10" width="1" height="1" fill="#7c634a" />
            </>
          ) : (
            <>
              <rect x="8" y="3" width="4" height="12" fill={color} />
              <rect x="6" y="5" width="8" height="8" fill={color} />
              <rect x="8" y="5" width="4" height="8" fill={accent} />
              <rect x="9" y="7" width="2" height="4" fill="#ffffff" />
            </>
          )}
          <rect x="4" y="3" width="1" height="1" fill="#fff5cc" className="animate-rune-pulse" />
          <rect x="15" y="13" width="1" height="1" fill="#fff5cc" className="animate-rune-pulse" />
        </g>
      )}

      {/* === TROOPS (Animated Breathing Pixel Characters) === */}
      {!isFortress && !isSpire && !isSmithy && !isMarket && !isNature && !isRelic && !isBook && (
        <g className="animate-pixel-bob">
          {/* Legs / boots */}
          <rect x="7" y="14" width="2" height="3" fill="#241b2e" />
          <rect x="11" y="14" width="2" height="3" fill="#241b2e" />
          {/* Torso armor/tunic */}
          <rect x="6" y="9" width="8" height="5" fill={color} />
          <rect x="7" y="9" width="3" height="5" fill="#ffffff" opacity="0.16" />
          <rect x="7" y="12" width="6" height="1" fill={tierGold} />
          {/* Head / helmet */}
          <rect x="7" y="4" width="6" height="5" fill="#f3d2b3" />
          <rect x="6" y="3" width="8" height="3" fill={isArcaneUnit ? color : '#5b667a'} />
          <rect x="7" y="2" width="6" height="1" fill={accent} />
          {/* Eyes */}
          <rect x="8" y="6" width="1" height="1" fill={isArcaneUnit ? '#f5d0fe' : '#1b1424'} />
          <rect x="11" y="6" width="1" height="1" fill={isArcaneUnit ? '#f5d0fe' : '#1b1424'} />

          {/* Class weapon / shield */}
          {isArcher ? (
            <>
              {/* Bow */}
              <rect x="15" y="5" width="1" height="9" fill="#9c6644" />
              <rect x="14" y="4" width="1" height="2" fill="#9c6644" />
              <rect x="14" y="13" width="1" height="2" fill="#9c6644" />
              <rect x="13" y="9" width="5" height="1" fill="#fff0b8" />
            </>
          ) : isSpear ? (
            <>
              {/* Spear / Blade */}
              <rect x="15" y="2" width="1" height="14" fill="#cbd5e1" />
              <rect x="14" y="2" width="3" height="2" fill={accent} />
              <rect x="15" y="1" width="1" height="1" fill="#ffffff" />
              {/* Small buckler */}
              <rect x="3" y="9" width="3" height="5" fill={tierGold} />
              <rect x="4" y="10" width="1" height="3" fill={color} />
            </>
          ) : isArcaneUnit ? (
            <>
              {/* Mage staff */}
              <rect x="15" y="5" width="1" height="12" fill="#6b4423" />
              <rect x="14" y="2" width="3" height="3" fill={accent} className="animate-rune-pulse" />
              <rect x="15" y="3" width="1" height="1" fill="#ffffff" />
            </>
          ) : (
            <>
              {/* Knight Shield + Sword */}
              <rect x="3" y="9" width="4" height="5" fill={accent} />
              <rect x="4" y="10" width="2" height="3" fill={color} />
              <rect x="15" y="4" width="1" height="7" fill="#e2e8f0" />
              <rect x="14" y="10" width="3" height="1" fill={tierGold} />
              <rect x="15" y="11" width="1" height="2" fill="#5c3820" />
            </>
          )}
        </g>
      )}
    </svg>
  );
};
