import React from 'react';
import { WaifuDef } from '../types';

export const WaifuPortrait: React.FC<{ waifu: WaifuDef; size?: number; className?: string }> = ({
  waifu,
  size = 86,
  className = '',
}) => {
  const borderCls =
    waifu.rarity === 'UR'
      ? 'border-2 border-[#7dff9b] shadow-[0_0_16px_rgba(0,255,65,0.45)]'
      : waifu.rarity === 'SSR'
      ? 'border border-[#00ff41] shadow-[0_0_10px_rgba(0,255,65,0.28)]'
      : 'border border-[#00ff41]/55';

  const renderHair = () => {
    switch (waifu.hairStyle) {
      case 'hat':
        return (
          <>
            {/* Iconic witch / mage hat (Megumin / Roxy) */}
            <polygon points="14,34 50,4 86,34" fill="#06290c" stroke="#00ff41" strokeWidth="2" />
            <ellipse cx="50" cy="34" rx="38" ry="7" fill="#041e08" stroke="#00ff41" strokeWidth="2" />
            <path d="M26 36 L22 76 L34 68 L34 56 L66 56 L66 68 L78 76 L74 36 Z" fill="#031806" stroke="#00ff41" strokeWidth="1.8" />
          </>
        );
      case 'maid':
        return (
          <>
            <path d="M24 28 Q50 14 76 28 L72 34 Q50 22 28 34 Z" fill="#00ff41" fillOpacity="0.28" stroke="#00ff41" strokeWidth="1.8" />
            <path d="M26 34 Q26 22 50 22 Q74 22 74 34 L76 66 L66 62 L66 56 L34 56 L34 62 L24 66 Z" fill="#042209" stroke="#00ff41" strokeWidth="1.8" />
          </>
        );
      case 'horns':
        return (
          <>
            {/* Zero Two / Power horns */}
            <polygon points="30,28 22,10 38,24" fill="#00ff41" fillOpacity="0.45" stroke="#00ff41" strokeWidth="1.8" />
            <polygon points="70,28 78,10 62,24" fill="#00ff41" fillOpacity="0.45" stroke="#00ff41" strokeWidth="1.8" />
            <path d="M24 38 Q24 20 50 20 Q76 20 76 38 L80 82 L66 74 L66 58 L34 58 L34 74 L20 82 Z" fill="#042008" stroke="#00ff41" strokeWidth="1.8" />
          </>
        );
      case 'twintails':
        return (
          <>
            {/* Frieren / Rin twintails */}
            <path d="M24 34 Q10 46 14 82 Q24 72 28 54" fill="#05240a" stroke="#00ff41" strokeWidth="1.8" />
            <path d="M76 34 Q90 46 86 82 Q76 72 72 54" fill="#05240a" stroke="#00ff41" strokeWidth="1.8" />
            <path d="M28 42 Q28 20 50 20 Q72 20 72 42 L68 58 L32 58 Z" fill="#042008" stroke="#00ff41" strokeWidth="1.8" />
          </>
        );
      case 'ponytail':
        return (
          <>
            <path d="M62 20 Q84 22 86 64 Q76 58 70 40" fill="#05240a" stroke="#00ff41" strokeWidth="1.8" />
            <path d="M28 42 Q28 20 50 20 Q72 20 72 42 L70 62 L30 62 Z" fill="#042008" stroke="#00ff41" strokeWidth="1.8" />
          </>
        );
      case 'short':
        return (
          <path d="M26 44 Q26 20 50 20 Q74 20 74 44 L72 62 L64 56 L36 56 L28 62 Z" fill="#042008" stroke="#00ff41" strokeWidth="1.8" />
        );
      case 'bob':
        return (
          <path d="M24 44 Q24 20 50 20 Q76 20 76 44 L78 68 Q68 68 66 58 L34 58 Q32 68 22 68 Z" fill="#042008" stroke="#00ff41" strokeWidth="1.8" />
        );
      default:
        return (
          <path d="M24 42 Q24 18 50 18 Q76 18 76 42 L82 84 L66 74 L66 58 L34 58 L34 74 L18 84 Z" fill="#042008" stroke="#00ff41" strokeWidth="1.8" />
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`shrink-0 bg-[#020b02] ${borderCls} ${className}`}
      role="img"
      aria-label={waifu.name}
    >
      <defs>
        <pattern id={`wgrid_${waifu.id}`} width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M 8 0 L 0 0 0 8" fill="none" stroke="#00ff41" strokeOpacity="0.09" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect width="100" height="100" fill={`url(#wgrid_${waifu.id})`} />

      {/* Background Iconic Kanji Watermark */}
      <text
        x="82"
        y="24"
        textAnchor="middle"
        fill="#00ff41"
        fillOpacity="0.28"
        fontSize="18"
        fontWeight="bold"
        className="font-jp"
      >
        {waifu.symbol}
      </text>

      {renderHair()}

      {/* Anime Face */}
      <rect x="34" y="34" width="32" height="30" rx="11" fill="#020b02" stroke="#00ff41" strokeWidth="1.8" />
      {/* Expressive Anime Eyes */}
      <rect x="40" y="44" width="6" height="8" rx="1.5" fill="#00ff41" />
      <rect x="54" y="44" width="6" height="8" rx="1.5" fill="#00ff41" />
      <circle cx="42" cy="46" r="1.4" fill="#020b02" />
      <circle cx="56" cy="46" r="1.4" fill="#020b02" />
      {/* Smile */}
      <path d="M46 57 Q50 61 54 57" stroke="#00ff41" strokeWidth="1.6" fill="none" />
      {/* Shoulders */}
      <path d="M30 92 L38 72 L50 80 L62 72 L70 92 Z" fill="#06290c" stroke="#00ff41" strokeWidth="1.8" />

      {/* Rarity tag bottom-left */}
      <rect x="2" y="83" width="28" height="15" fill={waifu.rarity === 'UR' ? '#00ff41' : '#042208'} stroke="#00ff41" strokeWidth="1" />
      <text
        x="16"
        y="94"
        textAnchor="middle"
        fill={waifu.rarity === 'UR' ? '#020802' : '#7dff9b'}
        fontSize="9"
        fontWeight="bold"
        fontFamily="monospace"
      >
        {waifu.rarity}
      </text>
    </svg>
  );
};
