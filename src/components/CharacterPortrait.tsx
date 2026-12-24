import React from 'react';
import { CharacterId } from '../types';

interface Props {
  id: CharacterId;
  size?: number;
  className?: string;
  glitch?: boolean;
}

export const CharacterPortrait: React.FC<Props> = ({ id, size = 84, className = '', glitch = false }) => {
  const common = `shrink-0 border border-[#00ff41]/60 bg-[#020b02] ${glitch ? 'animate-glitch' : ''} ${className}`;

  const renderArt = () => {
    switch (id) {
      case 'mira':
        // AI Maid-Idol with cat-ear headphones & maid headband
        return (
          <g stroke="#00ff41" strokeWidth="2" fill="none">
            <path d="M22 28 L30 14 L38 24" fill="#042208" />
            <path d="M78 28 L70 14 L62 24" fill="#042208" />
            <path d="M28 28 Q50 18 72 28" strokeDasharray="3 2" />
            {/* Hair */}
            <path d="M26 42 Q26 22 50 22 Q74 22 74 42 L78 78 L66 72 L66 56 L34 56 L34 72 L22 78 Z" fill="#031906" />
            {/* Face */}
            <rect x="34" y="34" width="32" height="30" rx="10" fill="#020b02" />
            {/* Anime Eyes */}
            <rect x="40" y="44" width="6" height="8" rx="1" fill="#00ff41" />
            <rect x="54" y="44" width="6" height="8" rx="1" fill="#00ff41" />
            <circle cx="42" cy="46" r="1.2" fill="#020b02" stroke="none" />
            <circle cx="56" cy="46" r="1.2" fill="#020b02" stroke="none" />
            {/* Tsundere blush & mouth */}
            <line x1="36" y1="54" x2="40" y2="54" strokeOpacity="0.6" />
            <line x1="60" y1="54" x2="64" y2="54" strokeOpacity="0.6" />
            <path d="M46 57 Q50 60 54 57" />
            {/* Maid collar */}
            <path d="M36 74 L50 84 L64 74 L74 92 L26 92 Z" fill="#06260b" />
            <polygon points="50,76 44,82 56,82" fill="#00ff41" />
          </g>
        );
      case 'ren':
        // Chuunibyou Senpai with cyber sunglasses & spiky anime hair
        return (
          <g stroke="#00ff41" strokeWidth="2" fill="none">
            <polygon points="20,44 26,20 38,28 50,12 62,28 74,20 80,44 70,38 50,34 30,38" fill="#042208" />
            <rect x="32" y="34" width="36" height="34" rx="8" fill="#020b02" />
            {/* Cool Cyber Visor */}
            <polygon points="33,44 67,44 64,53 52,53 50,49 48,53 36,53" fill="#00ff41" fillOpacity="0.85" />
            <line x1="38" y1="47" x2="46" y2="47" stroke="#020b02" strokeWidth="1.5" />
            {/* Confident smirk */}
            <path d="M45 60 Q52 62 58 58" />
            {/* High collar jacket */}
            <path d="M24 92 L34 68 L50 78 L66 68 L76 92 Z" fill="#05240a" />
            <line x1="50" y1="78" x2="50" y2="92" />
          </g>
        );
      case 'tako':
        // Master Tako: wise old calligraphy sensei with hachimaki headband & beard
        return (
          <g stroke="#00ff41" strokeWidth="2" fill="none">
            <circle cx="50" cy="46" r="22" fill="#031705" />
            {/* Hachimaki headband */}
            <rect x="28" y="28" width="44" height="8" fill="#00ff41" fillOpacity="0.25" />
            <text x="50" y="34.5" textAnchor="middle" fill="#00ff41" fontSize="7" stroke="none" fontWeight="bold">漢字</text>
            {/* Wise closed eyes */}
            <path d="M38 46 Q42 42 46 46" />
            <path d="M54 46 Q58 42 62 46" />
            {/* Mustache & Beard */}
            <path d="M36 56 Q50 52 64 56 L58 76 L50 82 L42 76 Z" fill="#04250a" />
            <path d="M22 92 L36 74 L50 84 L64 74 L78 92 Z" fill="#031906" />
          </g>
        );
      case 'nyan':
        // Nyan-Bot: Cute ASCII Cyber Cat managing Anki
        return (
          <g stroke="#00ff41" strokeWidth="2" fill="none">
            <polygon points="24,38 28,16 44,30" fill="#042208" />
            <polygon points="76,38 72,16 56,30" fill="#042208" />
            <rect x="22" y="30" width="56" height="44" rx="10" fill="#021004" />
            <rect x="28" y="36" width="44" height="32" rx="4" fill="#042008" />
            {/* Screen face: ^ w ^ */}
            <path d="M35 49 L39 44 L43 49" />
            <path d="M57 49 L61 44 L65 49" />
            <path d="M44 56 Q47 60 50 56 Q53 60 56 56" />
            {/* Whiskers */}
            <line x1="12" y1="50" x2="22" y2="52" />
            <line x1="12" y1="58" x2="22" y2="57" />
            <line x1="78" y1="52" x2="88" y2="50" />
            <line x1="78" y1="57" x2="88" y2="58" />
            <text x="50" y="88" textAnchor="middle" fill="#00ff41" fontSize="9" stroke="none" fontFamily="monospace">ANKI.EXE</text>
          </g>
        );
      case 'boss_mojibake':
        return (
          <g stroke="#00ff41" strokeWidth="2" fill="none">
            <path d="M22 78 L22 36 Q22 14 50 14 Q78 14 78 36 L78 78 L68 68 L58 78 L50 68 L42 78 L32 68 Z" fill="#06280c" />
            <text x="36" y="46" fill="#00ff41" fontSize="14" stroke="none" fontWeight="bold">化</text>
            <text x="54" y="46" fill="#00ff41" fontSize="14" stroke="none" fontWeight="bold">け</text>
            <path d="M34 58 L42 54 L50 60 L58 54 L66 58" />
            <line x1="14" y1="26" x2="30" y2="26" strokeDasharray="4 2" />
            <line x1="70" y1="62" x2="88" y2="62" strokeDasharray="3 2" />
          </g>
        );
      case 'boss_neko':
        return (
          <g stroke="#00ff41" strokeWidth="2" fill="none">
            <polygon points="18,34 26,10 42,26" fill="#062a0d" />
            <polygon points="82,34 74,10 58,26" fill="#062a0d" />
            <polygon points="20,30 80,30 86,74 14,74" fill="#031705" />
            {/* Angry glowing visor */}
            <polygon points="28,42 46,48 28,52" fill="#00ff41" />
            <polygon points="72,42 54,48 72,52" fill="#00ff41" />
            <text x="50" y="68" textAnchor="middle" fill="#00ff41" fontSize="12" stroke="none" fontWeight="bold">は⇄が</text>
            <rect x="26" y="76" width="48" height="12" fill="#05240a" />
          </g>
        );
      case 'boss_meido':
        return (
          <g stroke="#00ff41" strokeWidth="2" fill="none">
            <path d="M20 30 Q50 10 80 30 L74 36 Q50 22 26 36 Z" fill="#00ff41" fillOpacity="0.25" />
            <circle cx="50" cy="48" r="20" fill="#031906" />
            <polygon points="38,44 46,48 38,50" fill="#00ff41" />
            <polygon points="62,44 54,48 62,50" fill="#00ff41" />
            <path d="M44 58 L50 55 L56 58" />
            <path d="M22 90 L38 68 L62 68 L78 90 Z" fill="#062a0d" />
            <text x="50" y="84" textAnchor="middle" fill="#00ff41" fontSize="10" stroke="none" fontWeight="bold">零二</text>
          </g>
        );
      case 'boss_shogun':
        return (
          <g stroke="#00ff41" strokeWidth="2" fill="none">
            {/* Kabuto crescent horns */}
            <path d="M50 26 L20 10 L32 30" fill="#00ff41" fillOpacity="0.3" />
            <path d="M50 26 L80 10 L68 30" fill="#00ff41" fillOpacity="0.3" />
            <rect x="28" y="28" width="44" height="40" fill="#031906" />
            <rect x="34" y="42" width="12" height="6" fill="#00ff41" />
            <rect x="54" y="42" width="12" height="6" fill="#00ff41" />
            <path d="M34 58 L66 58 M38 64 L62 64" />
            <rect x="18" y="70" width="64" height="20" fill="#05240a" />
            <text x="50" y="84" textAnchor="middle" fill="#00ff41" fontSize="10" stroke="none">8-BIT 将軍</text>
          </g>
        );
      case 'boss_mangaka':
        return (
          <g stroke="#00ff41" strokeWidth="2" fill="none">
            {/* Beret */}
            <ellipse cx="50" cy="24" rx="28" ry="11" fill="#05240a" />
            <line x1="50" y1="13" x2="54" y2="8" />
            <rect x="30" y="32" width="40" height="36" rx="6" fill="#020e03" />
            {/* Spiral sleepless eyes */}
            <circle cx="41" cy="47" r="6" />
            <circle cx="41" cy="47" r="2" fill="#00ff41" />
            <circle cx="59" cy="47" r="6" />
            <circle cx="59" cy="47" r="2" fill="#00ff41" />
            <path d="M40 60 L60 60" strokeDasharray="3 2" />
            {/* Giant G-Pen */}
            <polygon points="78,18 88,28 72,82 64,78" fill="#00ff41" fillOpacity="0.25" />
          </g>
        );
      case 'boss_tengu':
        return (
          <g stroke="#00ff41" strokeWidth="2" fill="none">
            <polygon points="10,40 28,22 28,60" fill="#05240a" />
            <polygon points="90,40 72,22 72,60" fill="#05240a" />
            <polygon points="50,14 74,34 68,74 32,74 26,34" fill="#031705" />
            <circle cx="40" cy="42" r="5" fill="#00ff41" />
            <circle cx="60" cy="42" r="5" fill="#00ff41" />
            {/* Iconic Tengu Cyber Nose */}
            <polygon points="46,48 54,48 52,68 48,68" fill="#00ff41" fillOpacity="0.5" />
            <text x="50" y="88" textAnchor="middle" fill="#00ff41" fontSize="10" stroke="none">神田・天狗</text>
          </g>
        );
      case 'boss_architect':
        return (
          <g stroke="#00ff41" strokeWidth="2" fill="none">
            {/* Sacred Matrix Geometry + Core Kanji 零 */}
            <polygon points="50,8 88,50 50,92 12,50" fill="#042208" />
            <rect x="24" y="24" width="52" height="52" strokeDasharray="4 2" />
            <circle cx="50" cy="50" r="20" fill="#020b02" />
            <text x="50" y="59" textAnchor="middle" fill="#00ff41" fontSize="24" stroke="none" fontWeight="bold" className="font-jp">零</text>
            <circle cx="50" cy="14" r="3" fill="#00ff41" />
            <circle cx="86" cy="50" r="3" fill="#00ff41" />
            <circle cx="50" cy="86" r="3" fill="#00ff41" />
            <circle cx="14" cy="50" r="3" fill="#00ff41" />
          </g>
        );
      default:
        // Player avatar
        return (
          <g stroke="#00ff41" strokeWidth="2" fill="none">
            <rect x="24" y="20" width="52" height="52" rx="8" fill="#041e07" />
            <rect x="33" y="38" width="12" height="8" fill="#00ff41" />
            <rect x="55" y="38" width="12" height="8" fill="#00ff41" />
            <path d="M40 58 Q50 64 60 58" />
            <text x="50" y="88" textAnchor="middle" fill="#00ff41" fontSize="9" stroke="none">KOUHAI</text>
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={common}
      role="img"
      aria-label={id}
    >
      {/* Subtle CRT grid lines inside portrait */}
      <defs>
        <pattern id={`grid_${id}`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#00ff41" strokeOpacity="0.08" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect width="100" height="100" fill={`url(#grid_${id})`} />
      {renderArt()}
    </svg>
  );
};
