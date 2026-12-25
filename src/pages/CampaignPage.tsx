import React, { useState } from 'react';
import {
  Swords,
  Lock,
  CheckCircle2,
  Skull,
  Sparkles,
  Flame,
  Gift,
  Compass,
  Zap,
} from 'lucide-react';
import { SECTORS } from '../data/campaign';
import { StageConfig } from '../types';
import { useGame } from '../store/GameContext';
import { CharacterPortrait } from '../components/CharacterPortrait';
import { audioEngine } from '../services/audioEngine';

interface Props {
  onStartStage: (stage: StageConfig) => void;
  onGoDojo: () => void;
}

export const CampaignPage: React.FC<Props> = ({ onStartStage, onGoDojo }) => {
  const { state, combatStats, isSectorUnlocked, claimDailyQuest } = useGame();

  // Default to the highest unlocked sector that isn't 100% cleared
  const defaultSectorIdx = (() => {
    let best = 0;
    for (let i = 0; i < SECTORS.length; i++) {
      if (isSectorUnlocked(i)) {
        best = i;
        const boss = SECTORS[i].stages.find((s) => s.isBoss);
        if (boss && !state.defeatedBosses.includes(boss.id)) break;
      }
    }
    return best;
  })();

  const [selectedSectorIdx, setSelectedSectorIdx] = useState(defaultSectorIdx);
  const sector = SECTORS[selectedSectorIdx];
  const unlocked = isSectorUnlocked(selectedSectorIdx);

  const clearedCount = state.clearedStages.length;
  const totalStages = SECTORS.reduce((acc, s) => acc + s.stages.length, 0);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="matrix-panel-bright p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <CharacterPortrait id={sector.guide} size={80} />
          <div className="space-y-1">
            <div className="text-[11px] uppercase tracking-widest text-[#7dff9b] flex items-center gap-2 flex-wrap">
              <span>[ MAPA DE AKIHABARA // COMBATES HARDCORE JRPG ]</span>
              <span className="border border-[#00ff41]/40 px-1.5 py-0.5">
                MÓDULOS: {state.completedModules.length}/10 • ATK {combatStats.atk} | DEF {combatStats.def}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold glow-text">
              OPERAÇÃO KOTODAMA — COMBATES DE AKIHABARA
            </h1>
            <p className="text-xs sm:text-sm text-[#00ff41]/80 max-w-2xl">
              Combates hardcore! Estude na <strong>Academia</strong>, farme conhecimento/¥, equipe <strong>Armas, Armaduras, Skills e Waifus</strong> e só entre quando estiver preparado! Fases concluídas: <strong>{clearedCount}/{totalStages}</strong>.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              onGoDojo();
            }}
            className="matrix-btn px-4 py-2.5 text-xs uppercase font-bold flex items-center gap-2"
          >
            <Zap className="w-4 h-4" /> DOJO / DUNGEON INFINITA
          </button>
        </div>
      </div>

      {/* Daily Quests Bar */}
      <div className="matrix-panel p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-widest text-[#7dff9b] flex items-center gap-1.5">
            <Flame className="w-4 h-4" /> MISSÕES DIÁRIAS DE AKIBA (STREAK: {state.streakDays} DIA{state.streakDays > 1 ? 'S' : ''})
          </span>
          <span className="text-[#00ff41]/60">Reseta à meia-noite</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {state.dailyQuests.map((q) => {
            const done = q.progress >= q.target;
            const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
            return (
              <div
                key={q.id}
                className={`border p-3 space-y-2 ${
                  q.claimed
                    ? 'border-[#00ff41]/20 opacity-55'
                    : done
                    ? 'border-[#00ff41] bg-[#062208]'
                    : 'border-[#00ff41]/30 bg-[#020c02]'
                }`}
              >
                <div className="text-xs font-bold leading-snug">{q.title}</div>
                <div className="h-1.5 bg-[#010901] border border-[#00ff41]/30">
                  <div className="h-full bg-[#00ff41] transition-all" style={{ width: `${pct}%` }} />
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span>
                    {q.progress}/{q.target}
                  </span>
                  {q.claimed ? (
                    <span className="text-[#7dff9b]">✓ RESGATADA</span>
                  ) : done ? (
                    <button
                      type="button"
                      onClick={() => claimDailyQuest(q.id)}
                      className="matrix-btn-solid px-2 py-0.5 text-[10px] flex items-center gap-1"
                    >
                      <Gift className="w-3 h-3" /> +{q.xpReward}XP ¥{q.yenReward}
                    </button>
                  ) : (
                    <span className="text-[#00ff41]/65">
                      +{q.xpReward}XP • ¥{q.yenReward}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Campaign Grid: Sectors List + Selected Sector Stages */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Sector Selector */}
        <div className="lg:col-span-4 space-y-2">
          <div className="text-xs uppercase tracking-widest text-[#7dff9b] px-1 flex items-center gap-1.5">
            <Compass className="w-4 h-4" /> SETORES DE AKIHABARA (7 DISTRITOS)
          </div>
          {SECTORS.map((sec, idx) => {
            const secUnlocked = isSectorUnlocked(idx);
            const secCleared = sec.stages.filter((st) => state.clearedStages.includes(st.id)).length;
            const bossDefeated = sec.stages.some((st) => st.isBoss && state.defeatedBosses.includes(st.id));
            const isSelected = idx === selectedSectorIdx;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setSelectedSectorIdx(idx);
                }}
                className={`w-full text-left p-3.5 border transition-all ${
                  isSelected
                    ? 'border-[#00ff41] bg-[#07240a] glow-box'
                    : secUnlocked
                    ? 'border-[#0f4f1f] bg-[#041004] hover:border-[#00ff41]/60'
                    : 'border-[#0a2f12] bg-[#020802] opacity-60'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-bold tracking-wider text-[#7dff9b]">{sec.code}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="border border-[#00ff41]/40 px-1.5 py-0.2 text-[10px]">
                      {sec.targetRank === 'ZERO' ? 'KANA' : sec.targetRank}
                    </span>
                    {!secUnlocked ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : bossDefeated ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#7dff9b]" />
                    ) : null}
                  </div>
                </div>
                <div className="font-bold text-sm">{sec.name}</div>
                <div className="font-jp text-xs text-[#00ff41]/65 mt-0.5">{sec.jpName}</div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-[#00ff41]/70">
                  <span>Progresso: {secCleared}/{sec.stages.length}</span>
                  {bossDefeated && <span className="text-[#7dff9b]">BOSS PURIFICADO</span>}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Sector Stages */}
        <div className="lg:col-span-8 space-y-4">
          <div className="matrix-panel p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#00ff41]/25 pb-3">
              <div>
                <div className="text-xs text-[#7dff9b] tracking-widest">
                  {sector.code} // {sector.location}
                </div>
                <h2 className="text-xl font-extrabold glow-text">{sector.name}</h2>
                <div className="font-jp text-sm text-[#00ff41]/75">{sector.jpName}</div>
              </div>
              <span className="px-3 py-1 border border-[#00ff41] text-xs font-bold self-start">
                ALVO: {sector.targetRank === 'ZERO' ? 'HIRAGANA & KATAKANA' : `JLPT ${sector.targetRank}`}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#00ff41]/85 leading-relaxed">{sector.description}</p>

            {!unlocked && (
              <div className="border border-dashed border-[#00ff41]/60 bg-[#020a02] p-4 text-xs flex items-center gap-3">
                <Lock className="w-5 h-5 shrink-0" />
                <span>
                  <strong>SETOR BLOQUEADO:</strong> Derrote o Chefe do setor anterior (
                  <strong>{SECTORS[selectedSectorIdx - 1]?.name}</strong>) OU passe na Prova de Módulo correspondente na <strong>Academia</strong>!
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {sector.stages.map((st) => {
                const isCleared = state.clearedStages.includes(st.id);
                return (
                  <div
                    key={st.id}
                    className={`border p-4 flex flex-col justify-between gap-3 transition-all ${
                      st.isBoss
                        ? 'border-[#00ff41] bg-[#061e08] glow-box sm:col-span-2'
                        : 'border-[#125522] bg-[#030e03]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <CharacterPortrait id={st.enemySprite} size={st.isBoss ? 72 : 56} glitch={st.isBoss} />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span
                            className={`text-[11px] font-bold px-1.5 py-0.5 ${
                              st.isBoss
                                ? 'bg-[#00ff41] text-[#020802]'
                                : 'border border-[#00ff41]/40 text-[#7dff9b]'
                            }`}
                          >
                            {st.isBoss ? `☠ ${st.code}` : `FASE ${st.code}`}
                          </span>
                          {isCleared && (
                            <span className="text-[11px] text-[#7dff9b] flex items-center gap-1 font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> CLEAR
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-sm sm:text-base">{st.title}</div>
                        <div className="font-jp text-xs text-[#00ff41]/70">
                          {st.jpTitle} • Inimigo: {st.enemyJpName}
                        </div>
                        <p className="text-xs text-[#00ff41]/80 leading-relaxed">{st.description}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#00ff41]/20 text-[11px]">
                      <div className="flex flex-wrap gap-2 text-[#7dff9b]">
                        <span>HP:{st.enemyHp}</span>
                        <span>• ATK:{st.enemyAtk ?? 30}</span>
                        <span>• DEF:{st.enemyDef ?? 10}</span>
                        {st.recommendedAtk && (
                          <span
                            className={`px-1 border ${
                              combatStats.atk >= st.recommendedAtk
                                ? 'border-[#00ff41]/50 text-[#7dff9b]'
                                : 'border-dashed border-[#00ff41]/70 text-[#00ff41]'
                            }`}
                          >
                            {combatStats.atk >= st.recommendedAtk
                              ? `✓ ATK REC:${st.recommendedAtk}`
                              : `⚠ ATK REC:${st.recommendedAtk}`}
                          </span>
                        )}
                        <span>• +{st.xpReward}XP</span>
                        <span>• +¥{st.yenReward}</span>
                        {st.dropRelic && (
                          <span className="inline-flex items-center gap-1 border border-[#00ff41]/50 px-1.5">
                            <Sparkles className="w-3 h-3" /> {st.dropRelic.name}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          if (st.isBoss) audioEngine.playBossAlert();
                          else audioEngine.playClick();
                          onStartStage(st);
                        }}
                        className={`${
                          st.isBoss ? 'matrix-btn-solid' : 'matrix-btn'
                        } px-4 py-2 text-xs uppercase font-bold flex items-center gap-1.5`}
                      >
                        {st.isBoss ? <Skull className="w-4 h-4" /> : <Swords className="w-4 h-4" />}
                        {isCleared ? 'REJOGAR' : st.isBoss ? 'DESAFIAR CHEFE' : 'BATALHAR'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
