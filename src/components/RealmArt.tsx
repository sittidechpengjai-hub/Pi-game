import React, { useId } from 'react';
import { FACTIONS } from '../game/data/factions';
import { FactionId, LeaderDef, TerrainType } from '../game/types';

export const TitleEmblem: React.FC<{ className?: string }> = ({ className = 'w-44 h-44' }) => (
  <svg viewBox="0 0 240 200" className={className} fill="none" aria-hidden="true">
    <defs>
      <radialGradient id="titleGlow" cx="50%" cy="48%" r="48%">
        <stop offset="0%" stopColor="#f2c66d" stopOpacity="0.38" />
        <stop offset="65%" stopColor="#d9a441" stopOpacity="0.09" />
        <stop offset="100%" stopColor="#100e17" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffe8a3" />
        <stop offset="50%" stopColor="#d9a441" />
        <stop offset="100%" stopColor="#8d6219" />
      </linearGradient>
    </defs>
    <circle cx="120" cy="100" r="88" fill="url(#titleGlow)" />
    <circle cx="120" cy="100" r="76" stroke="#d9a441" strokeOpacity="0.34" strokeWidth="1.5" strokeDasharray="4 6" />
    <circle cx="120" cy="100" r="64" stroke="#f2c66d" strokeOpacity="0.24" strokeWidth="1" />
    {/* Nine realm stars orbiting the crown */}
    {[
      [120, 22, '#f2c66d'],
      [169, 41, '#e06d3b'],
      [195, 88, '#38a8e8'],
      [184, 141, '#3fb07a'],
      [146, 174, '#d6689b'],
      [94, 174, '#a364d8'],
      [56, 141, '#6ca0dc'],
      [45, 88, '#d9a441'],
      [71, 41, '#8ee6b5'],
    ].map(([cx, cy, col], i) => (
      <g key={i}>
        <circle cx={cx as number} cy={cy as number} r="5.5" fill={col as string} stroke="#100e17" strokeWidth="2" />
        <circle cx={cx as number} cy={cy as number} r="2" fill="#fff7e2" />
      </g>
    ))}
    {/* Subtle crossed halberds behind shield */}
    <path d="M58 148 L182 52 M182 148 L58 52" stroke="#d9a441" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
    {/* Heraldic shield backdrop */}
    <path
      d="M120 44 L168 63 L159 124 L120 152 L81 124 L72 63 Z"
      fill="#1e182d"
      stroke="url(#goldGrad)"
      strokeWidth="3.2"
    />
    <path
      d="M120 54 L158 70 L150 117 L120 141 L90 117 L82 70 Z"
      fill="#151120"
      stroke="#d9a441"
      strokeOpacity="0.4"
      strokeWidth="1.2"
    />
    {/* Stylized hand-drawn crown */}
    <path
      d="M88 110 L84 77 L104 94 L120 67 L136 94 L156 77 L152 110 Z"
      fill="url(#goldGrad)"
      stroke="#23170b"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <rect x="87" y="110" width="66" height="10" rx="3" fill="url(#goldGrad)" stroke="#23170b" strokeWidth="2" />
    <circle cx="120" cy="96" r="5" fill="#d94a54" stroke="#23170b" strokeWidth="1.5" />
    <circle cx="101" cy="100" r="3.2" fill="#38a8e8" stroke="#23170b" strokeWidth="1.2" />
    <circle cx="139" cy="100" r="3.2" fill="#3fb07a" stroke="#23170b" strokeWidth="1.2" />
    <path d="M98 129 L120 123 L142 129 L138 135 L120 130 L102 135 Z" fill="#d9a441" fillOpacity="0.88" />
  </svg>
);

export const FactionCrestMark: React.FC<{ faction: FactionId; className?: string }> = ({
  faction,
  className = 'w-4 h-4',
}) => {
  const f = FACTIONS[faction];
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill={f.bgDark} stroke={f.accent} strokeWidth="1.4" />
      <g fill={f.color} stroke={f.accent} strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round">
        {faction === 'forge' && <path d="M6 10 H18 L16 14 H10 Z M10 14 H14 V18 H10 Z" />}
        {faction === 'verdant' && <path d="M12 5 C17 9 17 15 12 19 C7 15 7 9 12 5 Z" />}
        {faction === 'tempest' && <polygon points="13,4 7,13 12,13 10,20 17,11 12,11" fill={f.accent} />}
        {faction === 'umbra' && <path d="M15 6 A6 6 0 1 0 15 18 A4.8 4.8 0 1 1 15 6 Z" fill={f.accent} />}
        {faction === 'merchant' && <polygon points="12,5 18,12 12,19 6,12" />}
        {faction === 'guardian' && <path d="M12 5 L18 8 L17 14 C16 17 14 18.5 12 19.5 C10 18.5 8 17 7 14 L6 8 Z" />}
        {faction === 'arcane' && (
          <>
            <polygon points="12,4 14.2,9.8 20,12 14.2,14.2 12,20 9.8,14.2 4,12 9.8,9.8" fill={f.accent} />
          </>
        )}
      </g>
    </svg>
  );
};

export const ResourceIcon: React.FC<{ kind: 'gold' | 'food' | 'mana' | 'hp' | 'shield' | 'atk' | 'def'; className?: string }> = ({
  kind,
  className = 'w-5 h-5',
}) => {
  switch (kind) {
    case 'gold':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#d9a441" stroke="#3a2508" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="6.3" fill="#f7d47c" stroke="#9e6d1c" strokeWidth="1" />
          <path d="M12 7.5 L14.5 12 L12 16.5 L9.5 12 Z" fill="#b87d1a" />
        </svg>
      );
    case 'food':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 3 C9 7 7 11 7 15 C7 18.5 9.2 21 12 21 C14.8 21 17 18.5 17 15 C17 11 15 7 12 3 Z" fill="#46bd7f" stroke="#123020" strokeWidth="1.8" />
          <path d="M12 5 L12 20" stroke="#1e5437" strokeWidth="1.5" />
          <path d="M12 10 L15.5 8.5 M12 14 L8.5 12.2 M12 15 L15.5 13.5" stroke="#baf2d2" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'mana':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <polygon points="12,2 19,10 15,21 9,21 5,10" fill="#8b68f2" stroke="#221447" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="12,4 16.5,10 12,18 7.5,10" fill="#bca4ff" opacity="0.65" />
          <circle cx="12" cy="10" r="2" fill="#f7f2ff" />
        </svg>
      );
    case 'hp':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 20.5 C6 16.2 3 12.8 3 8.8 C3 5.8 5.2 3.5 8.2 3.5 C10 3.5 11.3 4.5 12 5.8 C12.7 4.5 14 3.5 15.8 3.5 C18.8 3.5 21 5.8 21 8.8 C21 12.8 18 16.2 12 20.5 Z" fill="#d94a54" stroke="#3b0f14" strokeWidth="1.8" />
          <path d="M7.5 7 C6.5 7.5 6 8.6 6.2 9.8" stroke="#ffbac0" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 2.5 L20 5.8 L18.5 14 C17.6 17.5 15 19.8 12 21.5 C9 19.8 6.4 17.5 5.5 14 L4 5.8 Z" fill="#5da8e8" stroke="#132a42" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 5.5 L12 18.5" stroke="#d9f0ff" strokeWidth="1.5" opacity="0.7" />
        </svg>
      );
    case 'atk':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M5 19 L18 6 M14 6 L18 6 L18 10" stroke="#f0784f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 19 L6 6 M10 6 L6 6 L6 10" stroke="#ffd29b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6 14 L10 18 M14 18 L18 14" stroke="#8a441e" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'def':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 3 L19 6.5 L18 13.5 C17.2 17 14.8 19.3 12 21 C9.2 19.3 6.8 17 6 13.5 L5 6.5 Z" fill="#9fb6d4" stroke="#1d2838" strokeWidth="1.8" />
          <path d="M12 6 L15.5 7.8 L14.8 12.8 L12 16 L9.2 12.8 L8.5 7.8 Z" fill="#4f6d94" />
        </svg>
      );
  }
};

/** Original miniature kingdom landscape scenery layered around the 5x5 board */
export const KingdomBoardBackdrop: React.FC = () => (
  <svg
    viewBox="0 0 760 400"
    className="absolute inset-0 w-full h-full pointer-events-none opacity-42"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="kbMoss" cx="50%" cy="50%" r="55%">
        <stop offset="0%" stopColor="#2e5947" stopOpacity="0.38" />
        <stop offset="70%" stopColor="#1b2b2c" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#12101a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="kbWater" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#2a6f97" stopOpacity="0.5" />
        <stop offset="100%" stopColor="#18435e" stopOpacity="0.2" />
      </linearGradient>
    </defs>
    <rect width="760" height="400" fill="url(#kbMoss)" />
    {/* Outer stone rampart hints along top edge */}
    <path d="M0 18 H760 M0 28 H760" stroke="#7c7388" strokeOpacity="0.22" strokeWidth="2" />
    {[30, 90, 150, 210, 270, 330, 390, 450, 510, 570, 630, 690].map((x) => (
      <rect key={x} x={x} y="6" width="24" height="10" rx="1" fill="#464054" opacity="0.45" />
    ))}
    {/* Stylized pond corner bottom-left */}
    <path d="M-10 315 Q68 292 108 338 T165 415 L-10 415 Z" fill="url(#kbWater)" />
    <path d="M12 342 Q58 326 92 358" stroke="#8fd2ed" strokeOpacity="0.4" strokeWidth="2" fill="none" />
    {/* Subtle pine clusters in corners (completely original geometric storybook pines) */}
    {[
      [34, 62, 1.0],
      [68, 92, 0.85],
      [716, 68, 1.0],
      [686, 108, 0.8],
      [726, 304, 0.95],
      [674, 344, 0.82],
      [42, 232, 0.78],
      [720, 200, 0.84],
    ].map(([tx, ty, sc], i) => (
      <g key={i} transform={`translate(${tx}, ${ty}) scale(${sc})`} opacity="0.62">
        <ellipse cx="0" cy="18" rx="12" ry="4" fill="#0d1216" opacity="0.5" />
        <polygon points="0,-24 -16,4 16,4" fill="#214d3d" />
        <polygon points="0,-12 -18,14 18,14" fill="#1a3d31" />
        <polygon points="0,-24 -10,-6 10,-6" fill="#327358" />
        <rect x="-2.5" y="13" width="5" height="6" fill="#3b261d" />
      </g>
    ))}
    {/* Compass lines & ancient stone corner markers */}
    <path d="M22 36 H56 M39 19 V53" stroke="#d9a441" strokeOpacity="0.28" strokeWidth="1.2" />
    <path d="M704 36 H738 M721 19 V53" stroke="#d9a441" strokeOpacity="0.28" strokeWidth="1.2" />
    <circle cx="39" cy="36" r="10" stroke="#d9a441" strokeOpacity="0.22" strokeWidth="1" fill="none" />
    <circle cx="721" cy="36" r="10" stroke="#d9a441" strokeOpacity="0.22" strokeWidth="1" fill="none" />
  </svg>
);

export const TerrainTileBg: React.FC<{ terrain: TerrainType }> = ({ terrain }) => {
  if (terrain === 'forest') {
    return (
      <svg
        viewBox="0 0 32 24"
        className="absolute inset-0 w-full h-full opacity-82 pointer-events-none"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        {/* 2.5D mossy elevation gradient */}
        <rect x="0" y="0" width="32" height="24" fill="#173828" opacity="0.45" />
        <rect x="0" y="19" width="32" height="5" fill="#0d2118" opacity="0.6" />
        <rect x="0" y="0" width="32" height="2" fill="#46966b" opacity="0.22" />
        {/* Pixel ground tufts */}
        <rect x="2" y="18" width="4" height="1" fill="#3da36c" opacity="0.65" className="animate-grass-breeze" />
        <rect x="14" y="20" width="4" height="1" fill="#49ba7e" opacity="0.6" className="animate-grass-breeze" />
        <rect x="25" y="18" width="4" height="1" fill="#3da36c" opacity="0.65" />
        {/* Back swaying pine */}
        <rect x="13" y="15" width="5" height="2" fill="#0b1c14" opacity="0.55" />
        <g className="animate-sway-tree" style={{ transformOrigin: '15px 15px', animationDelay: '-1.4s' }}>
          <rect x="15" y="12" width="1" height="4" fill="#4d311c" />
          <rect x="13" y="10" width="5" height="2" fill="#184729" />
          <rect x="14" y="8" width="3" height="2" fill="#256b3e" />
          <rect x="15" y="6" width="1" height="2" fill="#49b574" />
        </g>
        {/* Left pixel pine tree */}
        <rect x="5" y="17" width="7" height="2" fill="#0b1c14" opacity="0.68" />
        <rect x="8" y="14" width="2" height="4" fill="#5c3a21" />
        <g className="animate-sway-tree" style={{ transformOrigin: '9px 15px' }}>
          <rect x="4" y="11" width="9" height="3" fill="#194c2c" />
          <rect x="5" y="8" width="7" height="3" fill="#2d8659" />
          <rect x="6" y="5" width="5" height="3" fill="#44bd7c" />
          <rect x="7" y="3" width="3" height="2" fill="#7be5ab" />
          <rect x="8" y="2" width="1" height="1" fill="#d3ffe6" />
        </g>
        {/* Right pixel pine tree */}
        <rect x="19" y="18" width="9" height="2" fill="#0b1c14" opacity="0.68" />
        <rect x="22" y="15" width="2" height="4" fill="#4a2e1a" />
        <g className="animate-sway-tree" style={{ transformOrigin: '23px 16px', animationDelay: '-0.8s' }}>
          <rect x="18" y="12" width="10" height="3" fill="#163f26" />
          <rect x="19" y="9" width="8" height="3" fill="#287347" />
          <rect x="20" y="6" width="6" height="3" fill="#3da368" />
          <rect x="21" y="4" width="4" height="2" fill="#6ad697" />
          <rect x="22" y="2" width="2" height="2" fill="#9ff0c1" />
        </g>
        {/* Firefly pixel */}
        <rect x="11" y="6" width="1" height="1" fill="#fff2a6" className="animate-rune-pulse" />
      </svg>
    );
  }
  if (terrain === 'hill') {
    return (
      <svg
        viewBox="0 0 32 24"
        className="absolute inset-0 w-full h-full opacity-82 pointer-events-none"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        {/* 2.5D rocky shelf shadow */}
        <rect x="0" y="19" width="32" height="5" fill="#3d2719" opacity="0.72" />
        <rect x="0" y="0" width="32" height="2" fill="#e6be98" opacity="0.18" />
        {/* Drifting mountain mist */}
        <g className="animate-cloud-drift">
          <rect x="14" y="4" width="7" height="2" fill="#f7e8d8" opacity="0.55" />
          <rect x="16" y="3" width="4" height="1" fill="#ffffff" opacity="0.5" />
        </g>
        {/* Back peak with sunlit left facet */}
        <rect x="16" y="13" width="14" height="7" fill="#5e3e29" />
        <rect x="16" y="13" width="6" height="7" fill="#7c5439" />
        <rect x="18" y="10" width="10" height="3" fill="#8c6244" />
        <rect x="20" y="7" width="6" height="3" fill="#ad805d" />
        <rect x="21" y="5" width="3" height="2" fill="#f0d9c2" />
        {/* Front stepped 2.5D peak */}
        <rect x="2" y="15" width="18" height="6" fill="#4f3321" />
        <rect x="2" y="15" width="8" height="6" fill="#704a31" />
        <rect x="4" y="12" width="14" height="3" fill="#85583a" />
        <rect x="6" y="9" width="10" height="3" fill="#a87551" />
        <rect x="8" y="6" width="6" height="3" fill="#cca078" />
        <rect x="9" y="4" width="4" height="2" fill="#f2decb" />
        <rect x="10" y="3" width="2" height="1" fill="#fff7ed" />
        {/* Rock ledge highlights */}
        <rect x="24" y="17" width="3" height="2" fill="#c99c77" opacity="0.7" />
        <rect x="5" y="18" width="2" height="2" fill="#be8d66" opacity="0.72" />
      </svg>
    );
  }
  if (terrain === 'ruin') {
    return (
      <svg
        viewBox="0 0 32 24"
        className="absolute inset-0 w-full h-full opacity-80 pointer-events-none"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        {/* 2.5D sunken stone dais */}
        <rect x="0" y="19" width="32" height="5" fill="#231636" opacity="0.72" />
        <rect x="3" y="17" width="26" height="4" fill="#3a2852" opacity="0.88" />
        <rect x="5" y="18" width="5" height="1" fill="#7b5ba6" />
        <rect x="18" y="18" width="6" height="1" fill="#7b5ba6" />
        {/* Left & right beveled pillars */}
        <rect x="5" y="7" width="5" height="11" fill="#49316b" />
        <rect x="5" y="7" width="2" height="11" fill="#8261b0" />
        <rect x="22" y="9" width="5" height="9" fill="#49316b" />
        <rect x="22" y="9" width="2" height="9" fill="#8261b0" />
        {/* Broken top lintel */}
        <rect x="4" y="5" width="16" height="3" fill="#8f6dc0" />
        <rect x="4" y="5" width="14" height="1" fill="#d2b5fa" />
        {/* Living moss pixels */}
        <rect x="6" y="14" width="2" height="2" fill="#409e73" />
        <rect x="24" y="12" width="2" height="2" fill="#409e73" />
        {/* Pulsing floating arcane crystal */}
        <g className="animate-relic-float">
          <rect x="13" y="10" width="6" height="6" fill="#a868f5" opacity="0.28" className="animate-rune-pulse" />
          <rect x="15" y="10" width="2" height="5" fill="#e0b8ff" />
          <rect x="14" y="11" width="4" height="3" fill="#b475f0" />
          <rect x="15" y="12" width="2" height="1" fill="#ffffff" />
        </g>
        {/* Tiny arcane sparks */}
        <rect x="11" y="9" width="1" height="1" fill="#e9d5ff" className="animate-rune-pulse" />
        <rect x="20" y="7" width="1" height="1" fill="#e9d5ff" className="animate-rune-pulse" />
      </svg>
    );
  }
  if (terrain === 'river') {
    return (
      <svg
        viewBox="0 0 32 24"
        className="absolute inset-0 w-full h-full opacity-85 pointer-events-none"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        {/* Raised lush riverbanks (2.5D depth) */}
        <rect x="0" y="6" width="32" height="2" fill="#4f9970" opacity="0.82" />
        <rect x="0" y="8" width="32" height="1" fill="#17384d" opacity="0.8" />
        <rect x="0" y="19" width="32" height="2" fill="#3a7554" opacity="0.82" />
        {/* River water volume */}
        <rect x="0" y="9" width="32" height="10" fill="#1b5478" />
        <rect x="0" y="12" width="32" height="5" fill="#236c96" />
        {/* Animated pixel wave highlights */}
        <g className="animate-wave-shift">
          <rect x="1" y="10" width="6" height="1" fill="#82cef0" />
          <rect x="13" y="13" width="7" height="1" fill="#a8e2fa" />
          <rect x="24" y="11" width="5" height="1" fill="#82cef0" />
        </g>
        <g className="animate-wave-shift" style={{ animationDelay: '-1.6s' }}>
          <rect x="4" y="16" width="6" height="1" fill="#63b3d6" />
          <rect x="19" y="17" width="7" height="1" fill="#9cdbf5" />
        </g>
        {/* Twinkling water sparkles */}
        <rect x="10" y="11" width="1" height="1" fill="#ffffff" className="animate-rune-pulse" />
        <rect x="26" y="14" width="1" height="1" fill="#e6faff" className="animate-rune-pulse" />
        {/* Tiny shoreline reed */}
        <rect x="4" y="4" width="1" height="3" fill="#6bd197" className="animate-grass-breeze" />
        <rect x="28" y="19" width="1" height="3" fill="#59b882" className="animate-grass-breeze" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 32 24"
      className="absolute inset-0 w-full h-full opacity-58 pointer-events-none"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Subtle 2.5D meadow bevel */}
      <rect x="0" y="0" width="32" height="2" fill="#b4db9e" opacity="0.16" />
      <rect x="0" y="21" width="32" height="3" fill="#182b1d" opacity="0.32" />
      {/* Gently swaying grass tufts */}
      <g className="animate-grass-breeze">
        <rect x="4" y="6" width="2" height="2" fill="#688f64" />
        <rect x="5" y="5" width="1" height="1" fill="#a8d194" />
      </g>
      <g className="animate-grass-breeze" style={{ animationDelay: '-1.1s' }}>
        <rect x="22" y="9" width="2" height="2" fill="#688f64" />
        <rect x="23" y="8" width="1" height="1" fill="#a8d194" />
      </g>
      <g className="animate-grass-breeze" style={{ animationDelay: '-0.5s' }}>
        <rect x="13" y="17" width="3" height="2" fill="#5e7f5a" />
        <rect x="14" y="16" width="1" height="1" fill="#b6dba6" />
      </g>
      {/* Pebble & wildflower */}
      <rect x="26" y="19" width="2" height="1" fill="#a8a08c" opacity="0.7" />
      <rect x="7" y="15" width="1" height="1" fill="#ffe17d" className="animate-rune-pulse" />
      <rect x="19" y="14" width="1" height="1" fill="#ffb8c6" opacity="0.75" />
    </svg>
  );
};

/** Detailed original storybook bust portrait for all 9 leaders */
export const LeaderPortrait: React.FC<{ leader: LeaderDef; className?: string }> = ({
  leader,
  className = 'w-16 h-16',
}) => {
  const sil = leader.silhouette;
  const f = FACTIONS[leader.faction];
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`lp-${leader.id}`} cx="50%" cy="32%" r="68%">
          <stop offset="0%" stopColor={leader.color} stopOpacity="0.88" />
          <stop offset="55%" stopColor={f.bgDark} stopOpacity="0.98" />
          <stop offset="100%" stopColor="#0f0b17" stopOpacity="1" />
        </radialGradient>
        <linearGradient id={`rim-${leader.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={leader.accent} />
          <stop offset="100%" stopColor={leader.color} />
        </linearGradient>
      </defs>
      {/* Ornate card frame */}
      <rect x="2" y="2" width="92" height="92" rx="14" fill={`url(#lp-${leader.id})`} stroke={`url(#rim-${leader.id})`} strokeWidth="3" />
      <rect x="7" y="7" width="82" height="82" rx="10" fill="none" stroke={leader.accent} strokeOpacity="0.32" strokeWidth="1" />
      {/* Atmospheric rays behind bust */}
      <g opacity="0.22" stroke={leader.accent} strokeWidth="1.5">
        <line x1="48" y1="48" x2="48" y2="10" />
        <line x1="48" y1="48" x2="20" y2="20" />
        <line x1="48" y1="48" x2="76" y2="20" />
      </g>
      <circle cx="48" cy="36" r="24" fill={leader.accent} opacity="0.14" />

      {/* Shoulder mantle / armor */}
      <g stroke={leader.accent} strokeWidth="1.6" strokeLinejoin="round">
        {sil === 'merchant' && (
          <>
            <path d="M14 88 C18 60 78 60 82 88 Z" fill="#2a1d12" />
            <path d="M32 62 L48 76 L64 62" fill={leader.color} />
            <circle cx="48" cy="44" r="13.5" fill="#18121f" />
            <path d="M27 32 Q48 16 69 32 L64 40 Q48 31 32 40 Z" fill={leader.color} />
            <circle cx="48" cy="28" r="3.5" fill="#fff0b8" />
            {/* Gold scales motif */}
            <path d="M40 76 H56 M48 69 V83" stroke="#fce29f" strokeWidth="1.8" />
          </>
        )}
        {sil === 'warrior' && (
          <>
            <path d="M12 88 L20 60 L34 54 L62 54 L76 60 L84 88 Z" fill="#261614" />
            <path d="M24 62 L34 74 L48 64 L62 74 L72 62" fill={leader.color} />
            <rect x="35" y="29" width="26" height="28" rx="10" fill="#191118" />
            <path d="M29 36 L37 21 L48 28 L59 21 L67 36" fill={leader.color} />
            <path d="M40 43 H56" stroke="#ffd29b" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M48 31 V43" stroke="#ff9d5c" strokeWidth="2" />
          </>
        )}
        {sil === 'mage' && (
          <>
            <path d="M14 88 L32 54 L64 54 L82 88 Z" fill="#132233" />
            <path d="M35 58 L48 74 L61 58" fill={leader.color} />
            <circle cx="48" cy="44" r="12.5" fill="#131020" />
            <path d="M24 37 L48 11 L72 37 Z" fill={leader.color} />
            <path d="M36 33 L48 22 L60 33" fill="none" stroke="#fff3c4" strokeWidth="1.4" />
            <polygon points="48,68 44,75 49,75 46,83 54,73 49,73" fill="#ffe680" stroke="none" />
          </>
        )}
        {sil === 'druid' && (
          <>
            <path d="M14 88 C22 57 74 57 82 88 Z" fill="#132b21" />
            <path d="M36 60 Q48 78 60 60" fill={leader.color} />
            <circle cx="48" cy="45" r="13" fill="#131b18" />
            {/* Antlered woodland crown */}
            <path d="M33 34 C22 18 32 10 38 24 M63 34 C74 18 64 10 58 24" fill="none" stroke={leader.accent} strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="48" cy="28" r="4" fill="#8ee6b5" />
          </>
        )}
        {sil === 'architect' && (
          <>
            <path d="M14 88 L22 59 L74 59 L82 88 Z" fill="#182230" />
            <path d="M36 61 L48 75 L60 61" fill="#6ca0dc" />
            <circle cx="48" cy="44" r="13" fill="#151924" />
            <path d="M31 32 V21 H39 V26 H44 V20 H52 V26 H57 V21 H65 V32 Z" fill={leader.color} />
            <rect x="42" y="72" width="12" height="10" rx="1" fill="#cfe4ff" />
          </>
        )}
        {sil === 'ranger' && (
          <>
            <path d="M14 88 L26 58 L70 58 L82 88 Z" fill="#132836" />
            <path d="M24 72 L72 56" stroke={leader.accent} strokeWidth="2.2" />
            <circle cx="48" cy="44" r="12.5" fill="#121a24" />
            <path d="M31 39 Q48 20 65 39 L74 26" fill="none" stroke={leader.accent} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M40 43 L56 41" stroke="#b0f2ff" strokeWidth="1.8" />
          </>
        )}
        {sil === 'assassin' && (
          <>
            <path d="M14 88 L32 54 L64 54 L82 88 Z" fill="#1f132b" />
            <path d="M30 46 C30 22 66 22 66 46 C59 56 37 56 30 46 Z" fill="#120b1a" />
            <path d="M37 42 L44 43.5 M59 42 L52 43.5" stroke="#e4baff" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M48 64 L40 78 L48 74 L56 78 Z" fill={leader.color} />
          </>
        )}
        {sil === 'oracle' && (
          <>
            <path d="M16 88 L30 56 L66 56 L80 88 Z" fill="#2b1627" />
            <circle cx="48" cy="45" r="12.5" fill="#19101d" />
            <circle cx="48" cy="20" r="6" fill={leader.color} />
            <path d="M26 28 Q48 10 70 28" fill="none" stroke={leader.accent} strokeWidth="2.2" />
            <polygon points="48,66 53,74 48,82 43,74" fill="#ffc4df" />
          </>
        )}
        {sil === 'emperor' && (
          <>
            <path d="M10 88 L22 57 L74 57 L86 88 Z" fill="#2e2212" />
            <path d="M34 58 L48 78 L62 58" fill="#d9a441" />
            <circle cx="48" cy="44" r="13" fill="#1c1412" />
            <path d="M28 32 L34 15 L42 26 L48 10 L54 26 L62 15 L68 32 Z" fill="#f2c66d" />
            <circle cx="48" cy="25" r="3" fill="#d94a54" />
          </>
        )}
      </g>
    </svg>
  );
};

/** Full miniature framed storybook scene illustration for every card */
export const CardSceneArt: React.FC<{
  iconKey: string;
  faction: FactionId;
  className?: string;
}> = ({ iconKey, faction, className = 'w-full h-24' }) => {
  const f = FACTIONS[faction];
  const uid = useId().replace(/:/g, '');
  return (
    <div className={`relative overflow-hidden ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 180 96"
        className="absolute inset-0 w-full h-full"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={f.color} stopOpacity="0.48" />
            <stop offset="52%" stopColor={f.bgDark} stopOpacity="0.96" />
            <stop offset="100%" stopColor="#0f0c17" stopOpacity="1" />
          </linearGradient>
          <radialGradient id={`spot-${uid}`} cx="50%" cy="46%" r="50%">
            <stop offset="0%" stopColor={f.accent} stopOpacity="0.44" />
            <stop offset="100%" stopColor={f.bgDark} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`fade-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f0c17" stopOpacity="0" />
            <stop offset="100%" stopColor="#0f0c17" stopOpacity="1" />
          </linearGradient>
        </defs>

        <rect width="180" height="96" fill={`url(#bg-${uid})`} />
        <rect width="180" height="96" fill={`url(#spot-${uid})`} />

        {/* Subtle faction-distinct horizon backdrop */}
        {faction === 'forge' && (
          <>
            <path d="M0 78 L38 52 L68 70 L112 42 L148 68 L180 54 V96 H0 Z" fill="#1e0d0a" opacity="0.68" />
            <circle cx="34" cy="24" r="2" fill={f.accent} opacity="0.55" />
            <circle cx="148" cy="28" r="1.8" fill="#ffe68a" opacity="0.5" />
          </>
        )}
        {faction === 'verdant' && (
          <>
            <path d="M0 76 Q45 48 90 74 T180 60 V96 H0 Z" fill="#0f261b" opacity="0.72" />
            <path d="M0 84 Q55 62 120 82 T180 72 V96 H0 Z" fill="#153526" opacity="0.6" />
          </>
        )}
        {faction === 'tempest' && (
          <g stroke={f.accent} strokeOpacity="0.32" strokeWidth="1.5" fill="none">
            <path d="M0 30 Q50 14 100 34 T180 24" />
            <path d="M0 54 Q60 38 120 56 T180 44" />
          </g>
        )}
        {faction === 'umbra' && (
          <>
            <circle cx="142" cy="24" r="14" fill={f.accent} opacity="0.28" />
            <circle cx="147" cy="21" r="12" fill={f.bgDark} opacity="0.92" />
            <path d="M0 80 L44 64 L96 76 L142 62 L180 78 V96 H0 Z" fill="#130a1c" opacity="0.7" />
          </>
        )}
        {faction === 'merchant' && (
          <>
            <path d="M0 74 L180 74" stroke={f.accent} strokeOpacity="0.32" strokeWidth="1.2" strokeDasharray="4 4" />
            <path d="M0 78 Q45 66 90 78 T180 72 V96 H0 Z" fill="#21180c" opacity="0.68" />
          </>
        )}
        {faction === 'guardian' && (
          <path d="M0 74 L24 56 L48 74 L132 74 L156 56 L180 74 V96 H0 Z" fill="#121d2b" opacity="0.72" />
        )}
        {faction === 'arcane' && (
          <g stroke={f.accent} strokeOpacity="0.32" fill="none">
            <circle cx="90" cy="48" r="36" strokeDasharray="3 5" />
            <circle cx="90" cy="48" r="24" />
          </g>
        )}

        {/* Bottom vignette so text beneath reads cleanly */}
        <rect x="0" y="72" width="180" height="24" fill={`url(#fade-${uid})`} opacity="0.62" />
      </svg>

      {/* Centered hero illustration icon */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <CardIconArt
          iconKey={iconKey}
          color={f.color}
          accent={f.accent}
          className="w-16 h-16 drop-shadow-[0_6px_14px_rgba(0,0,0,0.68)]"
        />
      </div>
    </div>
  );
};

export const CardIconArt: React.FC<{ iconKey: string; color: string; accent: string; className?: string }> = ({
  iconKey,
  color,
  accent,
  className = 'w-10 h-10',
}) => {
  const k = iconKey;
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="19.5" fill="#130f1e" fillOpacity="0.55" stroke={accent} strokeOpacity="0.55" strokeWidth="1.2" />
      <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill={color} fillOpacity="0.88">
        {(k === 'anvil' || k === 'sun_anvil' || k === 'hammer') && (
          <>
            <path d="M10 22 L38 22 L34 29 L16 29 Z" />
            <rect x="20" y="29" width="8" height="8" rx="1" />
            <path d="M13 37 L35 37" strokeWidth="3" />
            {k === 'sun_anvil' && <circle cx="24" cy="14" r="4.5" fill="#ffe68a" />}
            {k === 'hammer' && <path d="M24 11 L24 22 M17 14 L31 14" strokeWidth="3" />}
          </>
        )}
        {(k === 'shield_sword' || k === 'shield' || k === 'aegis' || k === 'leaf_shield' || k === 'coin_shield') && (
          <>
            <path d="M24 9 L36 14 L34 27 C32.5 32.5 28.5 36.5 24 39 C19.5 36.5 15.5 32.5 14 27 L12 14 Z" />
            {k === 'shield_sword' && <path d="M24 14 L24 32 M19 23 L29 23" stroke="#fff3d1" />}
            {k === 'leaf_shield' && <path d="M24 15 Q30 22 24 32 Q18 22 24 15 Z" fill="#9ef7c8" />}
            {k === 'coin_shield' && <circle cx="24" cy="23" r="5" fill="#ffe085" />}
            {k === 'aegis' && <circle cx="24" cy="22" r="4.5" fill="#e6f5ff" />}
          </>
        )}
        {(k === 'spear' || k === 'dagger' || k === 'dark_blade' || k === 'eclipse' || k === 'paladin' || k === 'gold_knight') && (
          <>
            <path d="M13 36 L34 14" strokeWidth="2.8" />
            <polygon points="36,11 27,15 32,21" fill={accent} />
            <path d="M16 26 L23 33" stroke="#ffe4ad" strokeWidth="2.6" />
            {k === 'eclipse' && <circle cx="24" cy="24" r="10.5" fill="none" stroke={accent} strokeDasharray="3 2" />}
          </>
        )}
        {(k === 'bow' || k === 'arrow_wind' || k === 'ballista' || k === 'crossbow' || k === 'feather') && (
          <>
            <path d="M16 11 Q33 24 16 37" fill="none" stroke={accent} strokeWidth="2.6" />
            <line x1="16" y1="11" x2="16" y2="37" stroke="#f5e6c8" strokeWidth="1.2" />
            <line x1="11" y1="24" x2="36" y2="24" stroke={accent} strokeWidth="2.2" />
            <polygon points="39,24 31,20 31,28" fill="#fff3d6" />
          </>
        )}
        {(k === 'tower' || k === 'bastion' || k === 'citadel' || k === 'sun_fort' || k === 'eternal_gate' || k === 'wall') && (
          <>
            <rect x="15" y="16" width="18" height="22" rx="1" />
            <path d="M12 16 L12 11 L17 11 L17 14 L22 14 L22 11 L26 11 L26 14 L31 14 L31 11 L36 11 L36 16 Z" />
            <rect x="21" y="29" width="6" height="9" rx="2" fill="#181322" />
            <circle cx="24" cy="22" r="2.2" fill="#ffeaa8" />
          </>
        )}
        {(k === 'spire' || k === 'obelisk' || k === 'beacon' || k === 'prism') && (
          <>
            <polygon points="24,7 31,37 17,37" />
            <circle cx="24" cy="14" r="4.5" fill="#fff1b8" />
            <path d="M14 23 L9 20 M34 23 L39 20" stroke={accent} />
          </>
        )}
        {(k === 'market' || k === 'coin_hall' || k === 'vault' || k === 'treasure' || k === 'bazaar' || k === 'chapel') && (
          <>
            <path d="M9 21 L24 10 L39 21 Z" />
            <rect x="13" y="21" width="22" height="16" rx="1" />
            <circle cx="24" cy="29" r="4.5" fill="#ffe28a" />
          </>
        )}
        {(k === 'berry' || k === 'tree' || k === 'sprout' || k === 'world_seed' || k === 'treant' || k === 'stag') && (
          <>
            <circle cx="24" cy="19" r="10.5" />
            <circle cx="17" cy="24" r="6" />
            <circle cx="31" cy="24" r="6" />
            <rect x="22" y="28" width="4" height="10" fill="#6b4423" />
          </>
        )}
        {(k === 'lightning' || k === 'bolt_chain' || k === 'spark' || k === 'comet' || k === 'cyclone' || k === 'dragon_wind') && (
          <polygon points="27,7 13,26 23,26 20,41 35,21 25,21" fill="#ffe98a" stroke={color} />
        )}
        {(k === 'flame' || k === 'bomb' || k === 'volcano' || k === 'furnace' || k === 'cannon') && (
          <>
            <path d="M24 9 C32 17 35 24 33 31 C31 36 28 38 24 38 C20 38 17 36 15 31 C13 24 16 17 24 9 Z" />
            <path d="M24 20 C27 24 28 28 26 32 C25 34 23 34 22 32 C20 28 21 24 24 20 Z" fill="#ffe89e" />
          </>
        )}
        {(k === 'altar' || k === 'blood_drop' || k === 'skull' || k === 'wraith' || k === 'soul' || k === 'moon_crown' || k === 'crow') && (
          <>
            <path d="M24 9 C34 9 38 18 34 28 C31 34 24 39 24 39 C24 39 17 34 14 28 C10 18 14 9 24 9 Z" />
            <circle cx="24" cy="21" r="4.5" fill="#1b1224" />
            <circle cx="24" cy="21" r="2.2" fill={accent} />
          </>
        )}
        {(k === 'book' || k === 'codex' || k === 'blood_book' || k === 'scroll_leaf' || k === 'map' || k === 'edict') && (
          <>
            <rect x="13" y="11" width="22" height="26" rx="2" />
            <path d="M18 18 L30 18 M18 24 L30 24 M18 30 L26 30" stroke="#fff0d4" strokeWidth="1.8" />
          </>
        )}
        {(k === 'mirror' || k === 'portal' || k === 'hourglass' || k === 'star_throne' || k === 'droplet' || k === 'spore' || k === 'windmill' || k === 'cart' || k === 'ship' || k === 'crate' || k === 'golem' || k === 'mercenary' || k === 'banner_wind') && (
          <>
            <polygon points="24,9 37,24 24,39 11,24" />
            <circle cx="24" cy="24" r="5" fill="#fff6dd" />
          </>
        )}
      </g>
    </svg>
  );
};

export const EnemyEmblem: React.FC<{ color: string; accent: string; isBoss?: boolean; className?: string }> = ({
  color,
  accent,
  isBoss,
  className = 'w-14 h-14',
}) => (
  <svg viewBox="0 0 72 72" className={className} aria-hidden="true">
    <defs>
      <radialGradient id={`ee-${color.replace('#', '')}-${isBoss ? 'b' : 'r'}`} cx="50%" cy="35%" r="65%">
        <stop offset="0%" stopColor={color} stopOpacity="0.82" />
        <stop offset="100%" stopColor="#140d1a" stopOpacity="1" />
      </radialGradient>
    </defs>
    <path
      d="M36 4 L64 16 L59 46 L36 67 L13 46 L8 16 Z"
      fill={`url(#ee-${color.replace('#', '')}-${isBoss ? 'b' : 'r'})`}
      stroke={isBoss ? '#f7c552' : accent}
      strokeWidth={isBoss ? '3.2' : '2.2'}
    />
    <path d="M36 11 L56 20 L52 44 L36 59 L20 44 L16 20 Z" fill="none" stroke={accent} strokeOpacity="0.35" strokeWidth="1.2" />
    {isBoss ? (
      <>
        <path d="M21 38 L19 21 L29 29 L36 15 L43 29 L53 21 L51 38 Z" fill="#f7c552" stroke="#261306" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M24 44 L31 46 M48 44 L41 46" stroke="#ffded4" strokeWidth="3" strokeLinecap="round" />
        <path d="M29 53 Q36 49 43 53" stroke="#ffae9e" strokeWidth="2" fill="none" />
      </>
    ) : (
      <>
        <path d="M23 23 L49 49 M49 23 L23 49" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="36" cy="36" r="7" fill="#18111f" stroke={accent} strokeWidth="2.2" />
        <circle cx="36" cy="36" r="2.5" fill="#fff0d4" />
      </>
    )}
  </svg>
);
