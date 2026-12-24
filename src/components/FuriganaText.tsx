import React, { useRef, useState } from 'react';
import { Trash2, Eye, EyeOff } from 'lucide-react';

interface FuriganaProps {
  text: string; // e.g. "{日本語|にほんご}を{勉強|べんきょう}します"
  showFurigana?: boolean;
  className?: string;
}

export const FuriganaText: React.FC<FuriganaProps> = ({ text, showFurigana = true, className = '' }) => {
  if (!text) return null;
  const parts: React.ReactNode[] = [];
  const regex = /\{([^|{}]+)\|([^|{}]+)\}/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push(<span key={key++}>{text.slice(lastIdx, match.index)}</span>);
    }
    const base = match[1];
    const ruby = match[2];
    if (showFurigana) {
      parts.push(
        <ruby key={key++}>
          {base}
          <rt>{ruby}</rt>
        </ruby>
      );
    } else {
      parts.push(<span key={key++}>{base}</span>);
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < text.length) {
    parts.push(<span key={key++}>{text.slice(lastIdx)}</span>);
  }

  return <span className={`font-jp ${className}`}>{parts}</span>;
};

export const KanjiDrawCanvas: React.FC<{ kanji: string; size?: number }> = ({ kanji, size = 180 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const [showGuide, setShowGuide] = useState(true);
  const [strokesCount, setStrokesCount] = useState(0);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * size,
      y: ((e.clientY - rect.top) / rect.height) * size,
    };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.strokeStyle = '#00ff41';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(0,255,65,0.5)';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const onUp = () => {
    if (drawing.current) {
      drawing.current = false;
      setStrokesCount((n) => n + 1);
    }
  };

  const clear = () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, size, size);
    setStrokesCount(0);
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="relative border border-[#00ff41]/70 bg-[#020a02] select-none touch-none"
        style={{ width: size, height: size }}
      >
        {/* Crosshair grid */}
        <svg className="absolute inset-0 pointer-events-none" width={size} height={size}>
          <line x1={size / 2} y1={0} x2={size / 2} y2={size} stroke="#00ff41" strokeOpacity="0.22" strokeDasharray="4 4" />
          <line x1={0} y1={size / 2} x2={size} y2={size / 2} stroke="#00ff41" strokeOpacity="0.22" strokeDasharray="4 4" />
        </svg>
        {/* Faint Kanji trace guide */}
        {showGuide && (
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none font-jp text-[#00ff41]/15 select-none"
            style={{ fontSize: size * 0.72 }}
          >
            {kanji}
          </div>
        )}
        <canvas
          ref={canvasRef}
          width={size}
          height={size}
          className="relative z-10 cursor-crosshair"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={onUp}
        />
      </div>
      <div className="flex items-center gap-2 text-xs">
        <span className="text-[#00ff41]/70">Traços: {strokesCount}</span>
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="matrix-btn px-2 py-1 flex items-center gap-1"
          title="Mostrar/ocultar guia"
        >
          {showGuide ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          Guia
        </button>
        <button
          type="button"
          onClick={clear}
          className="matrix-btn px-2 py-1 flex items-center gap-1"
          title="Limpar lousa"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Limpar
        </button>
      </div>
    </div>
  );
};
