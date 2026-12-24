import React, { useMemo, useState } from 'react';
import { Volume2, Terminal, ShieldCheck, ArrowRight, SkipForward, CheckCircle2, XCircle, Cpu } from 'lucide-react';
import { PLACEMENT_QUESTIONS } from '../data/placementTest';
import { PlacementResult, PlayerRankLevel } from '../types';
import { CharacterPortrait } from '../components/CharacterPortrait';
import { audioEngine } from '../services/audioEngine';
import { useGame } from '../store/GameContext';

const RANK_INFO: Record<
  PlayerRankLevel,
  { title: string; jp: string; desc: string; unlocked: string }
> = {
  ZERO: {
    title: 'NÍVEL ZERO // DESPERTAR KANA',
    jp: '初級・仮名から開始',
    desc: 'Perfeito! Você começará do absoluto zero pela Estação Akihabara dominando Hiragana, Katakana e os sons essenciais antes das partículas e kanjis.',
    unlocked: 'Setor 00 (Estação Akihabara — Kana)',
  },
  N5: {
    title: 'NÍVEL JLPT N5 // EXPLORADOR DE AKIBA',
    jp: 'JLPT N5 レベル',
    desc: 'Você já lê Kana! Liberamos a Estação Akihabara, o Beco das Partículas (Radio Kaikan) e o Maid Café N5 para fortalecer base, 674 palavras e 84 kanjis.',
    unlocked: 'Setores 00, 01 (Partículas) e 02 (JLPT N5)',
  },
  N4: {
    title: 'NÍVEL JLPT N4 // GUERREIRO 8-BIT',
    jp: 'JLPT N4 レベル',
    desc: 'Ótima base de N5 e partículas! Liberamos até a Torre Super Potato (JLPT N4) com conjugações, partículas intermediárias e 169 novos kanjis.',
    unlocked: 'Setores 00 até 03 (JLPT N4)',
  },
  N3: {
    title: 'NÍVEL JLPT N3 // MESTRE DO LABIRINTO',
    jp: 'JLPT N3 レベル',
    desc: 'Nível intermediário detectado! Você já pode encarar Animate & Mandarake (JLPT N3), partículas compostas, 1.659 palavras e 387 kanjis N3.',
    unlocked: 'Setores 00 até 04 (JLPT N3)',
  },
  N2: {
    title: 'NÍVEL JLPT N2 // GUARDIÃO DE KANDA',
    jp: 'JLPT N2 レベル',
    desc: 'Impressionante, Senpai! Liberamos até o Santuário Kanda Myojin (JLPT N2) com vocabulário avançado, gramática formal e 398 kanjis N2.',
    unlocked: 'Setores 00 até 05 (JLPT N2)',
  },
  N1: {
    title: 'NÍVEL JLPT N1 // ARQUITETO KOTODAMA',
    jp: 'JLPT N1 達人レベル',
    desc: 'Nível de elite detectado! Todos os 7 setores de Akihabara — incluindo o Akiba Mainframe (N1) e o Chefe Final — estão liberados para você!',
    unlocked: 'TODOS OS 7 SETORES (N5 até N1 + Final Boss)',
  },
};

export const PlacementTestPage: React.FC = () => {
  const { state, applyPlacementResult } = useGame();
  const [phase, setPhase] = useState<'intro' | 'testing' | 'result'>('intro');
  const [codename, setCodename] = useState(state.playerName || 'KOUHAI_01');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [computedResult, setComputedResult] = useState<PlacementResult | null>(null);

  const q = PLACEMENT_QUESTIONS[currentIdx];

  const computeAndFinish = (finalAnswers: Record<string, boolean>) => {
    const scoreOf = (tier: string) => {
      const qs = PLACEMENT_QUESTIONS.filter((x) => x.tier === tier);
      if (!qs.length) return 0;
      const ok = qs.filter((x) => finalAnswers[x.id]).length;
      return Math.round((ok / qs.length) * 100);
    };

    const breakdown = {
      kana: scoreOf('kana'),
      particles: scoreOf('particles'),
      n5: scoreOf('n5'),
      n4: scoreOf('n4'),
      n3: scoreOf('n3'),
      n2n1: scoreOf('n2n1'),
    };

    const totalCorrect = Object.values(finalAnswers).filter(Boolean).length;

    let rank: PlayerRankLevel = 'ZERO';
    if (breakdown.kana >= 66) {
      rank = 'N5';
      if (breakdown.particles >= 50 && breakdown.n5 >= 50) {
        rank = 'N4';
        if (breakdown.n4 >= 50) {
          rank = 'N3';
          if (breakdown.n3 >= 50 && breakdown.n2n1 >= 50) {
            rank = breakdown.n2n1 === 100 && totalCorrect >= 11 ? 'N1' : 'N2';
          }
        }
      }
    }

    const res: PlacementResult = {
      completedAt: Date.now(),
      rank,
      score: totalCorrect,
      maxScore: PLACEMENT_QUESTIONS.length,
      breakdown,
    };
    setComputedResult(res);
    setPhase('result');
    audioEngine.playVictory();
  };

  const handleSelectOption = (optIdx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(optIdx);
    const isCorrect = optIdx === q.correctIndex;
    if (isCorrect) audioEngine.playHit(2);
    else audioEngine.playDamage();
    setAnswers((prev) => ({ ...prev, [q.id]: isCorrect }));
  };

  const handleNext = () => {
    audioEngine.playClick();
    const updated = { ...answers };
    // Adaptive early-exit: if player missed all 3 Kana questions, finish cleanly at ZERO instead of frustrating them with N1 kanji!
    if (currentIdx === 2) {
      const kanaCorrect = ['pt_k1', 'pt_k2', 'pt_k3'].filter((id) => updated[id]).length;
      if (kanaCorrect === 0) {
        computeAndFinish(updated);
        return;
      }
    }
    // Adaptive early-exit after N5 if player struggled with both particles & N5
    if (currentIdx === 6) {
      const pOk = ['pt_p1', 'pt_p2'].filter((id) => updated[id]).length;
      const n5Ok = ['pt_n5_1', 'pt_n5_2'].filter((id) => updated[id]).length;
      if (pOk === 0 && n5Ok === 0) {
        computeAndFinish(updated);
        return;
      }
    }

    if (currentIdx + 1 < PLACEMENT_QUESTIONS.length) {
      setCurrentIdx(currentIdx + 1);
      setSelectedOpt(null);
    } else {
      computeAndFinish(updated);
    }
  };

  const handleQuickRank = (rank: PlayerRankLevel) => {
    audioEngine.playSkill();
    const preset: Record<PlayerRankLevel, PlacementResult['breakdown']> = {
      ZERO: { kana: 0, particles: 0, n5: 0, n4: 0, n3: 0, n2n1: 0 },
      N5: { kana: 100, particles: 40, n5: 30, n4: 0, n3: 0, n2n1: 0 },
      N4: { kana: 100, particles: 80, n5: 90, n4: 40, n3: 0, n2n1: 0 },
      N3: { kana: 100, particles: 90, n5: 100, n4: 85, n3: 45, n2n1: 0 },
      N2: { kana: 100, particles: 100, n5: 100, n4: 100, n3: 85, n2n1: 50 },
      N1: { kana: 100, particles: 100, n5: 100, n4: 100, n3: 100, n2n1: 100 },
    };
    const res: PlacementResult = {
      completedAt: Date.now(),
      rank,
      score: 0,
      maxScore: PLACEMENT_QUESTIONS.length,
      breakdown: preset[rank],
    };
    applyPlacementResult(res, codename);
  };

  const progressPct = useMemo(
    () => Math.round(((currentIdx + (selectedOpt !== null ? 1 : 0)) / PLACEMENT_QUESTIONS.length) * 100),
    [currentIdx, selectedOpt]
  );

  return (
    <div className="min-h-screen relative z-10 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-3xl">
        {/* Top System Banner */}
        <div className="flex items-center justify-between text-xs border-b border-[#00ff41]/40 pb-2 mb-5 tracking-widest">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4" />
            <span>AKIBA://MATRIX — NIHONGO PROTOCOL v2.0</span>
          </div>
          <span className="text-[#7dff9b]">CALIBRATION_MODULE</span>
        </div>

        {phase === 'intro' && (
          <div className="matrix-panel-bright p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start">
              <CharacterPortrait id="mira" size={112} />
              <div className="space-y-3 text-center sm:text-left">
                <div className="inline-block px-2 py-0.5 bg-[#00ff41] text-[#020802] text-xs font-bold tracking-wider">
                  TRANSMISSÃO DE EMERGÊNCIA // AKIHABARA
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold glow-text tracking-tight">
                  ACORDE, KOUHAI... A MATRIX PRECISA DE VOCÊ!
                </h1>
                <p className="font-jp text-sm text-[#7dff9b]">
                  「秋葉原マトリックスが文字化けウイルスに感染したよ！」
                </p>
                <p className="text-sm text-[#00ff41]/85 leading-relaxed">
                  Eu sou <strong className="text-[#7dff9b]">MIRA-01</strong>! O vírus{' '}
                  <strong className="text-[#7dff9b]">MOJIBAKE (文字化け)</strong> corrompeu os servidores de
                  Akihabara — embaralhando 12.600+ kanjis, 23.800+ palavras e todas as partículas! Antes de
                  entrar no campo de batalha, vamos rodar um{' '}
                  <strong className="text-[#7dff9b]">Teste Adaptativo de Nivelamento</strong> (~2 min) para
                  calibrar o jogo, os chefes e seu Anki exatamente ao seu nível de japonês.
                </p>
              </div>
            </div>

            <div className="border border-[#00ff41]/30 bg-[#020c02] p-4 space-y-3">
              <label className="block text-xs uppercase tracking-widest text-[#7dff9b]">
                &gt; DEFINA SEU CODINOME DE HACKER OTAKU:
              </label>
              <input
                type="text"
                value={codename}
                onChange={(e) => setCodename(e.target.value)}
                maxLength={20}
                placeholder="Ex: KIRITO_BR, KOUHAI_01..."
                className="w-full bg-[#010701] border border-[#00ff41]/60 px-3 py-2 text-[#00ff41] font-mono text-base focus:outline-none focus:border-[#7dff9b] focus:shadow-[0_0_12px_rgba(0,255,65,0.25)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="border border-[#00ff41]/25 p-3 bg-[#031003]">
                <div className="font-bold text-[#7dff9b] mb-1">12.633 KANJIS</div>
                <div className="text-[#00ff41]/70">JLPT N5–N1 + KANJIDIC2 completo com radicais e lousa de escrita.</div>
              </div>
              <div className="border border-[#00ff41]/25 p-3 bg-[#031003]">
                <div className="font-bold text-[#7dff9b] mb-1">23.865 PALAVRAS PT/EN</div>
                <div className="text-[#00ff41]/70">Dicionário offline + 14.170 frases reais + 55+ partículas em PT-BR.</div>
              </div>
              <div className="border border-[#00ff41]/25 p-3 bg-[#031003]">
                <div className="font-bold text-[#7dff9b] mb-1">JRPG + ANKI SM-2</div>
                <div className="text-[#00ff41]/70">7 Setores de Akihabara, Chefes, Áudio japonês, XP, Loja e SRS real.</div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playSkill();
                  setPhase('testing');
                }}
                className="flex-1 matrix-btn-solid py-3.5 px-6 text-sm sm:text-base flex items-center justify-center gap-2 uppercase tracking-wider"
              >
                <Cpu className="w-5 h-5" />
                INICIAR TESTE DE NIVELAMENTO ADAPTATIVO
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="border-t border-[#00ff41]/25 pt-4">
              <div className="text-[11px] text-[#00ff41]/65 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <SkipForward className="w-3.5 h-3.5" />
                Ou pule o teste selecionando seu nível inicial manualmente:
              </div>
              <div className="flex flex-wrap gap-2">
                {(['ZERO', 'N5', 'N4', 'N3', 'N2', 'N1'] as PlayerRankLevel[]).map((rk) => (
                  <button
                    key={rk}
                    type="button"
                    onClick={() => handleQuickRank(rk)}
                    className="matrix-btn px-3 py-1.5 text-xs uppercase"
                  >
                    {rk === 'ZERO' ? 'INICIANTE ZERO (KANA)' : `NÍVEL ${rk}`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {phase === 'testing' && q && (
          <div className="matrix-panel-bright p-6 space-y-5">
            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#7dff9b] font-bold">{q.tierLabel}</span>
                <span>
                  PROVA {currentIdx + 1} / {PLACEMENT_QUESTIONS.length} ({progressPct}%)
                </span>
              </div>
              <div className="h-2 bg-[#021202] border border-[#00ff41]/40 overflow-hidden">
                <div
                  className="h-full bg-[#00ff41] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Question Card */}
            <div className="border border-[#00ff41]/35 bg-[#020c02] p-6 text-center space-y-3">
              <p className="text-xs sm:text-sm text-[#7dff9b] uppercase tracking-wider">{q.prompt}</p>
              <div className="font-jp text-3xl sm:text-4xl font-bold glow-text py-2">{q.jpMain}</div>
              {q.audioText && (
                <button
                  type="button"
                  onClick={() => audioEngine.speakJapanese(q.audioText!)}
                  className="matrix-btn px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
                >
                  <Volume2 className="w-4 h-4" /> OUVIR PRONÚNCIA (JA-JP)
                </button>
              )}
            </div>

            {/* Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {q.options.map((opt, idx) => {
                const isSelected = selectedOpt === idx;
                const isCorrect = idx === q.correctIndex;
                let extraCls = 'matrix-btn';
                if (selectedOpt !== null) {
                  if (isCorrect) {
                    extraCls = 'bg-[#00ff41] text-[#020802] border border-[#00ff41] font-bold';
                  } else if (isSelected) {
                    extraCls = 'bg-[#020b02] text-[#00ff41]/45 border border-dashed border-[#00ff41]/50 line-through';
                  } else {
                    extraCls = 'bg-[#020902] text-[#00ff41]/35 border border-[#00ff41]/20';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={selectedOpt !== null}
                    onClick={() => handleSelectOption(idx)}
                    className={`p-4 text-left font-jp text-base transition-all flex items-center justify-between gap-2 ${extraCls}`}
                  >
                    <span>
                      <span className="font-mono text-xs opacity-70 mr-2">[{idx + 1}]</span>
                      {opt}
                    </span>
                    {selectedOpt !== null && isCorrect && <CheckCircle2 className="w-5 h-5 shrink-0" />}
                    {selectedOpt !== null && isSelected && !isCorrect && <XCircle className="w-5 h-5 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Feedback & Next */}
            {selectedOpt !== null && (
              <div className="border border-[#00ff41]/60 bg-[#051a05] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs sm:text-sm space-y-1">
                  <div className="font-bold text-[#7dff9b]">
                    {selectedOpt === q.correctIndex
                      ? '✓ SINAL DECODIFICADO COM SUCESSO!'
                      : '✕ INTERFERÊNCIA DETECTADA — CALIBRANDO...'}
                  </div>
                  <p className="text-[#00ff41]/85">{q.explanation}</p>
                </div>
                <button
                  type="button"
                  onClick={handleNext}
                  className="matrix-btn-solid px-5 py-2.5 text-xs sm:text-sm uppercase tracking-wider shrink-0 flex items-center gap-1.5"
                >
                  {currentIdx + 1 < PLACEMENT_QUESTIONS.length ? 'PRÓXIMA' : 'VER DIAGNÓSTICO'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex justify-between items-center text-[11px] text-[#00ff41]/60 pt-1">
              <span>O sistema adapta automaticamente o teste conforme seus acertos.</span>
              <button
                type="button"
                onClick={() => computeAndFinish(answers)}
                className="underline hover:text-[#7dff9b]"
              >
                Encerrar agora e calcular nível
              </button>
            </div>
          </div>
        )}

        {phase === 'result' && computedResult && (
          <div className="matrix-panel-bright p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <CharacterPortrait id="ren" size={108} />
              <div className="space-y-2 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#00ff41] text-[#020802] text-xs font-bold">
                  <ShieldCheck className="w-4 h-4" /> CALIBRAÇÃO NEURAL CONCLUÍDA
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold glow-text">
                  {RANK_INFO[computedResult.rank].title}
                </h2>
                <div className="font-jp text-sm text-[#7dff9b]">{RANK_INFO[computedResult.rank].jp}</div>
                <p className="text-sm text-[#00ff41]/85">{RANK_INFO[computedResult.rank].desc}</p>
              </div>
            </div>

            {/* Skill Breakdown Bars */}
            <div className="border border-[#00ff41]/30 bg-[#020c02] p-4 space-y-3">
              <div className="text-xs uppercase tracking-widest text-[#7dff9b]">
                &gt; MATRIZ DE DOMÍNIO DETECTADA ({computedResult.score}/{computedResult.maxScore} ACERTOS)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {(
                  [
                    ['KANA', computedResult.breakdown.kana],
                    ['PARTÍCULAS', computedResult.breakdown.particles],
                    ['JLPT N5', computedResult.breakdown.n5],
                    ['JLPT N4', computedResult.breakdown.n4],
                    ['JLPT N3', computedResult.breakdown.n3],
                    ['JLPT N2/N1', computedResult.breakdown.n2n1],
                  ] as const
                ).map(([label, val]) => (
                  <div key={label} className="space-y-1">
                    <div className="flex justify-between gap-2 text-xs whitespace-nowrap">
                      <span>{label}</span>
                      <span className="font-bold text-[#7dff9b]">{val}%</span>
                    </div>
                    <div className="h-2 bg-[#010801] border border-[#00ff41]/35">
                      <div className="h-full bg-[#00ff41]" style={{ width: `${val}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-[#00ff41]/40 bg-[#041804] p-4 text-xs sm:text-sm space-y-1">
              <div className="font-bold text-[#7dff9b]">ADAPTAÇÃO ATIVADA PARA {codename.toUpperCase()}:</div>
              <div>• Setores desbloqueados: <strong>{RANK_INFO[computedResult.rank].unlocked}</strong></div>
              <div>• Baralho inicial do Anki Neural calibrado para o nível <strong>{computedResult.rank}</strong>.</div>
              <div>• Todos os setores anteriores continuam jogáveis para revisão e farm de XP/¥!</div>
            </div>

            <button
              type="button"
              onClick={() => {
                audioEngine.playLevelUp();
                applyPlacementResult(computedResult, codename);
              }}
              className="w-full matrix-btn-solid py-4 text-base uppercase tracking-widest flex items-center justify-center gap-2"
            >
              ENTRAR EM AKIHABARA://MATRIX <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
