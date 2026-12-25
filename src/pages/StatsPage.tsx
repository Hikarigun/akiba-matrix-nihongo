import React, { useMemo } from 'react';
import { BarChart3, Flame, Trophy, Target, Cpu } from 'lucide-react';
import { useGame, xpNeededForLevel } from '../store/GameContext';
import { SECTORS } from '../data/campaign';
import { STUDY_MODULES } from '../data/modules';
import { WAIFU_CATALOG } from '../data/waifus';

const CAT_LABELS: Record<string, string> = {
  kana: 'Kana (Hiragana & Katakana)',
  particle: 'Partículas Japonesas (助詞)',
  vocab: 'Vocabulário (語彙)',
  kanji: 'Kanjis (漢字)',
  grammar: 'Gramática (文法)',
  sentence: 'Montagem & Frases (例文)',
  listening: 'Audição / Listening (聴解)',
};

export const StatsPage: React.FC = () => {
  const { state, combatStats } = useGame();

  const totalAnswers = state.totalCorrect + state.totalWrong;
  const accuracy = totalAnswers > 0 ? Math.round((state.totalCorrect / totalAnswers) * 100) : 0;
  const ankiRetention = state.ankiReviewsTotal
    ? Math.round((state.ankiCorrectTotal / state.ankiReviewsTotal) * 100)
    : 0;
  const totalStages = SECTORS.reduce((a, s) => a + s.stages.length, 0);

  // Build 84-day (12 weeks) Matrix Activity Heatmap
  const heatmapDays = useMemo(() => {
    const days: { key: string; count: number }[] = [];
    const today = new Date();
    for (let i = 83; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      days.push({ key, count: state.activityByDate[key] || 0 });
    }
    return days;
  }, [state.activityByDate]);

  const heatColor = (c: number) => {
    if (c === 0) return 'bg-[#031103] border-[#0a3012]';
    if (c < 5) return 'bg-[#0a4a18] border-[#157a2a]';
    if (c < 15) return 'bg-[#0d8528] border-[#1bb53d]';
    if (c < 35) return 'bg-[#00c432] border-[#00ff41]';
    return 'bg-[#00ff41] border-[#7dff9b] shadow-[0_0_8px_rgba(0,255,65,0.5)]';
  };

  return (
    <div className="space-y-6">
      <div className="matrix-panel-bright p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-widest text-[#7dff9b]">
            [ TELEMETRIA NEURAL // PROGRESSO & ANALYTICS ]
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold glow-text flex items-center gap-2">
            <BarChart3 className="w-6 h-6" /> ESTATÍSTICAS DE {state.playerName}
          </h1>
          <p className="text-xs text-[#00ff41]/75 mt-0.5">
            Nível {state.level} ({state.title}) • Módulos: {state.completedModules.length}/{STUDY_MODULES.length} • Waifus: {state.ownedWaifus.length}/{WAIFU_CATALOG.length} • XP Próximo Nível: {state.xp}/{xpNeededForLevel(state.level)}
          </p>
        </div>
        <div className="border border-[#00ff41]/50 bg-[#041b06] px-3.5 py-2 text-xs font-bold text-[#7dff9b]">
          ATK {combatStats.atk} • DEF {combatStats.def} • HP {combatStats.maxHp} • CRIT {combatStats.crit}%
        </div>
      </div>

      {/* Main KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="matrix-panel p-4">
          <div className="text-[#00ff41]/65 flex items-center gap-1"><Target className="w-3.5 h-3.5" /> PRECISÃO GERAL</div>
          <div className="text-3xl font-black text-[#7dff9b] mt-1">{accuracy}%</div>
          <div className="text-[11px] text-[#00ff41]/60">{state.totalCorrect} certas / {state.totalWrong} erros</div>
        </div>
        <div className="matrix-panel p-4">
          <div className="text-[#00ff41]/65 flex items-center gap-1"><Flame className="w-3.5 h-3.5" /> COMBO MÁXIMO</div>
          <div className="text-3xl font-black text-[#7dff9b] mt-1">x{state.bestCombo}</div>
          <div className="text-[11px] text-[#00ff41]/60">Streak: {state.streakDays} dia(s)</div>
        </div>
        <div className="matrix-panel p-4">
          <div className="text-[#00ff41]/65 flex items-center gap-1"><Trophy className="w-3.5 h-3.5" /> CAMPANHA</div>
          <div className="text-3xl font-black text-[#7dff9b] mt-1">{state.clearedStages.length}/{totalStages}</div>
          <div className="text-[11px] text-[#00ff41]/60">{state.defeatedBosses.length}/7 Chefes derrotados</div>
        </div>
        <div className="matrix-panel p-4">
          <div className="text-[#00ff41]/65 flex items-center gap-1"><Cpu className="w-3.5 h-3.5" /> ANKI SRS</div>
          <div className="text-3xl font-black text-[#7dff9b] mt-1">{state.ankiReviewsTotal}</div>
          <div className="text-[11px] text-[#00ff41]/60">{state.ankiCards.length} cards • Retenção {ankiRetention}%</div>
        </div>
      </div>

      {/* Activity Heatmap (Matrix Green Contribution Grid) */}
      <div className="matrix-panel p-5 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-widest text-[#7dff9b]">
            &gt; MAPA DE CALOR DE ESTUDO (ÚLTIMOS 84 DIAS)
          </span>
          <span className="text-[#00ff41]/60">Questões & Revisões Anki por dia</span>
        </div>
        <div className="grid grid-cols-12 sm:grid-cols-21 md:grid-cols-28 gap-1.5">
          {heatmapDays.map((d) => (
            <div
              key={d.key}
              title={`${d.key}: ${d.count} atividades`}
              className={`aspect-square border ${heatColor(d.count)}`}
            />
          ))}
        </div>
        <div className="flex items-center justify-end gap-1.5 text-[10px] text-[#00ff41]/65">
          <span>Menos</span>
          {[0, 3, 10, 25, 45].map((n) => (
            <span key={n} className={`w-3 h-3 inline-block border ${heatColor(n)}`} />
          ))}
          <span>Mais</span>
        </div>
      </div>

      {/* Category Accuracy Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="matrix-panel p-5 space-y-3">
          <div className="text-xs font-bold uppercase tracking-widest text-[#7dff9b]">
            &gt; DOMÍNIO POR HABILIDADE
          </div>
          <div className="space-y-3">
            {Object.entries(CAT_LABELS).map(([key, label]) => {
              const stat = state.categoryStats[key] || { correct: 0, wrong: 0 };
              const tot = stat.correct + stat.wrong;
              const pct = tot > 0 ? Math.round((stat.correct / tot) * 100) : 0;
              return (
                <div key={key} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span>{label}</span>
                    <span className="text-[#7dff9b] font-bold">
                      {tot > 0 ? `${pct}% (${stat.correct}/${tot})` : 'Sem dados'}
                    </span>
                  </div>
                  <div className="h-2 bg-[#010901] border border-[#00ff41]/30">
                    <div className="h-full bg-[#00ff41] transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Discovery Counters + Placement Result */}
        <div className="space-y-4">
          <div className="matrix-panel p-5 space-y-3">
            <div className="text-xs font-bold uppercase tracking-widest text-[#7dff9b]">
              &gt; REGISTRO DE COLECIONÁVEIS & CONTEÚDO VISTO
            </div>
            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="border border-[#00ff41]/30 p-3 bg-[#020c02]">
                <div className="text-xl font-black text-[#7dff9b]">{state.seenKanji.length}</div>
                <div className="text-[11px] opacity-75">Kanjis enfrentados</div>
              </div>
              <div className="border border-[#00ff41]/30 p-3 bg-[#020c02]">
                <div className="text-xl font-black text-[#7dff9b]">{state.seenVocab.length}</div>
                <div className="text-[11px] opacity-75">Palavras treinadas</div>
              </div>
              <div className="border border-[#00ff41]/30 p-3 bg-[#020c02]">
                <div className="text-xl font-black text-[#7dff9b]">{state.seenParticles.length}</div>
                <div className="text-[11px] opacity-75">Partículas dominadas</div>
              </div>
            </div>
          </div>

          <div className="matrix-panel p-5 space-y-2 text-xs">
            <div className="font-bold uppercase tracking-widest text-[#7dff9b]">
              &gt; PROGRESSO DA ACADEMIA ({state.completedModules.length}/{STUDY_MODULES.length} MÓDULOS)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
              {STUDY_MODULES.map((m) => {
                const done = state.completedModules.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className={`border p-2 text-center ${
                      done ? 'border-[#00ff41] bg-[#062208] text-[#7dff9b] font-bold' : 'border-[#00ff41]/25 bg-[#020b02] opacity-60'
                    }`}
                  >
                    <div>{m.code}</div>
                    <div className="text-[10px]">{done ? '✓ CLEAR' : m.targetJlpt}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Battle Log */}
      <div className="matrix-panel p-5 space-y-3">
        <div className="text-xs font-bold uppercase tracking-widest text-[#7dff9b]">
          &gt; HISTÓRICO DE BATALHAS RECENTES ({state.battlesWon} VITÓRIAS / {state.battlesPlayed} TOTAL)
        </div>
        {state.battleHistory.length === 0 ? (
          <div className="text-xs text-[#00ff41]/60 py-4 text-center">
            Nenhuma batalha registrada ainda. Vá para a Campanha ou Dojo e lute!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[560px]">
              <thead>
                <tr className="border-b border-[#00ff41]/40 text-[#7dff9b]">
                  <th className="py-2 pr-3">Fase / Arena</th>
                  <th className="py-2 pr-3">Resultado</th>
                  <th className="py-2 pr-3">Precisão</th>
                  <th className="py-2 pr-3">Combo</th>
                  <th className="py-2 pr-3">Recompensas</th>
                  <th className="py-2">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#00ff41]/15">
                {state.battleHistory.slice(0, 15).map((b) => (
                  <tr key={b.id}>
                    <td className="py-2 pr-3 font-bold">{b.stageTitle}</td>
                    <td className="py-2 pr-3">
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-bold ${
                          b.won ? 'bg-[#00ff41] text-[#020802]' : 'border border-[#00ff41]/40 opacity-65'
                        }`}
                      >
                        {b.won ? 'VITÓRIA' : 'DERROTA'}
                      </span>
                    </td>
                    <td className="py-2 pr-3">{b.accuracy}%</td>
                    <td className="py-2 pr-3">x{b.maxCombo}</td>
                    <td className="py-2 pr-3 text-[#7dff9b]">
                      +{b.xpEarned} XP • +¥{b.yenEarned}
                    </td>
                    <td className="py-2 text-[#00ff41]/60">
                      {new Date(b.date).toLocaleDateString('pt-BR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
