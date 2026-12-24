import React, { useEffect, useState } from 'react';
import { Volume2, ChevronRight, FastForward } from 'lucide-react';
import { DialogueLine } from '../types';
import { CharacterPortrait } from './CharacterPortrait';
import { audioEngine } from '../services/audioEngine';

interface Props {
  lines: DialogueLine[];
  onFinish: () => void;
}

export const DialogueModal: React.FC<Props> = ({ lines, onFinish }) => {
  const [idx, setIdx] = useState(0);
  const [typedLen, setTypedLen] = useState(0);

  const line = lines[idx];

  useEffect(() => {
    setTypedLen(0);
    if (!line) return;
    if (line.jpQuote) {
      audioEngine.speakJapanese(line.jpQuote);
    }
    const timer = window.setInterval(() => {
      setTypedLen((prev) => {
        if (prev >= line.text.length) {
          clearInterval(timer);
          return prev;
        }
        if (prev % 3 === 0) audioEngine.playBlip(line.mood === 'glitch' ? 320 : 660);
        return prev + 2;
      });
    }, 24);
    return () => clearInterval(timer);
  }, [idx, line]);

  if (!line) return null;

  const isComplete = typedLen >= line.text.length;

  const handleNext = () => {
    audioEngine.playClick();
    if (!isComplete) {
      setTypedLen(line.text.length);
      return;
    }
    if (idx + 1 < lines.length) {
      setIdx(idx + 1);
    } else {
      onFinish();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-2xl matrix-panel-bright p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#00ff41]/30 pb-2 text-xs">
          <span className="tracking-widest uppercase text-[#7dff9b]">
            [ TRANSMISSION // {idx + 1} / {lines.length} ]
          </span>
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              onFinish();
            }}
            className="matrix-btn px-2 py-0.5 text-[11px] flex items-center gap-1"
          >
            <FastForward className="w-3 h-3" /> PULAR
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-start">
          <CharacterPortrait id={line.speaker} size={96} glitch={line.mood === 'glitch'} />
          <div className="flex-1 space-y-2 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 bg-[#00ff41] text-[#020802] font-bold text-xs uppercase tracking-wider">
                {line.speakerName}
              </span>
              {line.mood && line.mood !== 'normal' && (
                <span className="text-[11px] border border-[#00ff41]/40 px-1.5 py-0.5 uppercase text-[#7dff9b]">
                  MODE:{line.mood}
                </span>
              )}
            </div>

            {line.jpQuote && (
              <div className="border-l-2 border-[#00ff41] pl-3 py-1 bg-[#00ff41]/5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-jp text-base sm:text-lg text-[#7dff9b] font-bold">
                    「{line.jpQuote}」
                  </span>
                  <button
                    type="button"
                    onClick={() => audioEngine.speakJapanese(line.jpQuote!)}
                    className="matrix-btn p-1"
                    title="Ouvir em japonês"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {line.jpTranslation && (
                  <p className="text-xs text-[#00ff41]/70 mt-0.5">{line.jpTranslation}</p>
                )}
              </div>
            )}

            <p className="text-sm sm:text-base leading-relaxed text-[#00ff41] min-h-[3.5rem]">
              {line.text.slice(0, typedLen)}
              {!isComplete && <span className="animate-blink">▌</span>}
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-[#00ff41]/25">
          <button
            type="button"
            onClick={handleNext}
            className="matrix-btn-solid px-5 py-2 text-sm flex items-center gap-1.5 uppercase tracking-wider"
          >
            {idx + 1 < lines.length ? 'CONTINUAR' : 'INICIAR OPERAÇÃO'}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
