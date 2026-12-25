import React, { useState } from 'react';
import { Swords, Infinity as InfinityIcon, Headphones, Keyboard, Puzzle, Sparkles, BookOpen } from 'lucide-react';
import { ExerciseMode, JlptLevel, StageConfig } from '../types';
import { audioEngine } from '../services/audioEngine';
import { CharacterPortrait } from '../components/CharacterPortrait';
import { useGame } from '../store/GameContext';

interface Props {
  onStartCustomBattle: (stage: StageConfig, endless: boolean) => void;
}

const ALL_LEVELS: JlptLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'];

export const DojoPage: React.FC<Props> = ({ onStartCustomBattle }) => {
  const { state } = useGame();
  const initialLevel: JlptLevel =
    state.placement?.rank && state.placement.rank !== 'ZERO'
      ? (state.placement.rank as JlptLevel)
      : 'N5';
  const [selectedLevels, setSelectedLevels] = useState<JlptLevel[]>([initialLevel]);

  const toggleLevel = (lv: JlptLevel) => {
    audioEngine.playClick();
    setSelectedLevels((prev) =>
      prev.includes(lv) ? (prev.length > 1 ? prev.filter((x) => x !== lv) : prev) : [...prev, lv]
    );
  };

  const launch = (opts: {
    id: string;
    title: string;
    jpTitle: string;
    enemyName: string;
    enemyJpName: string;
    enemyHp: number;
    focus: StageConfig['contentFocus'];
    modes: ExerciseMode[];
    endless?: boolean;
    isBoss?: boolean;
  }) => {
    audioEngine.playSkill();
    const maxLvScale = selectedLevels.includes('N1')
      ? 5
      : selectedLevels.includes('N2')
      ? 4
      : selectedLevels.includes('N3')
      ? 3
      : selectedLevels.includes('N4')
      ? 2
      : 1;
    const customStage: StageConfig = {
      id: opts.id,
      sectorId: 'dojo',
      index: 0,
      code: opts.endless ? 'ENDLESS' : 'DOJO',
      title: opts.title,
      jpTitle: opts.jpTitle,
      description: 'Treinamento hardcore do Dojo de Akihabara.',
      isBoss: Boolean(opts.isBoss),
      enemyName: opts.enemyName,
      enemyJpName: opts.enemyJpName,
      enemySprite: opts.isBoss ? 'boss_architect' : 'boss_shogun',
      enemyHp: Math.round(opts.enemyHp * (1 + (maxLvScale - 1) * 0.65)),
      enemyAtk: 26 + maxLvScale * 14,
      enemyDef: 8 + maxLvScale * 12,
      bossUltimateEvery: opts.isBoss ? 4 : 0,
      recommendedLevel: state.level,
      xpReward: 180 + maxLvScale * 90,
      yenReward: 320 + maxLvScale * 160,
      contentFocus: opts.focus,
      jlptPool: selectedLevels,
      modes: opts.modes,
    };
    onStartCustomBattle(customStage, Boolean(opts.endless));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="matrix-panel-bright p-5 flex flex-col sm:flex-row items-center gap-4">
        <CharacterPortrait id="tako" size={82} />
        <div className="space-y-1 text-center sm:text-left">
          <div className="text-xs uppercase tracking-widest text-[#7dff9b]">
            [ DOJO DE TREINO LIVRE & DUNGEON INFINITA ]
          </div>
          <h1 className="text-2xl font-extrabold glow-text">ARENA DE SIMULAÇÃO KOTODAMA</h1>
          <p className="text-xs sm:text-sm text-[#00ff41]/80">
            Selecione os níveis JLPT desejados abaixo e entre em batalhas focadas exatamente no que você quer dominar hoje — com XP, ¥ e auto-captura no Anki!
          </p>
        </div>
      </div>

      {/* JLPT Level Selector */}
      <div className="matrix-panel p-4 space-y-2.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#7dff9b]">
            &gt; SELECIONE OS NÍVEIS JLPT DO TREINO (MULTI-SELEÇÃO):
          </span>
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              setSelectedLevels([...ALL_LEVELS]);
            }}
            className="matrix-btn px-2.5 py-1 text-[11px]"
          >
            SELECIONAR TODOS (N5–N1)
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {ALL_LEVELS.map((lv) => {
            const active = selectedLevels.includes(lv);
            return (
              <button
                key={lv}
                type="button"
                onClick={() => toggleLevel(lv)}
                className={`px-4 py-2 text-xs font-bold border transition-all ${
                  active ? 'matrix-btn-solid' : 'matrix-btn'
                }`}
              >
                JLPT {lv}
              </button>
            );
          })}
        </div>
      </div>

      {/* Modes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Endless Dungeon */}
        <div className="matrix-panel-bright p-5 flex flex-col justify-between gap-4 md:col-span-2 lg:col-span-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 bg-[#00ff41] text-[#020802] px-2 py-0.5 text-xs font-bold">
                <InfinityIcon className="w-4 h-4" /> MODO SOBREVIVÊNCIA
              </div>
              <h2 className="text-xl font-extrabold glow-text">
                TORRE INFINITA DE AKIHABARA (ENDLESS DUNGEON)
              </h2>
              <p className="text-xs sm:text-sm text-[#00ff41]/80 max-w-2xl">
                Ondas infinitas misturando Vocabulário, Kanjis, Partículas, Audição, Digitação e Montagem de Frases nos níveis <strong>{selectedLevels.join(', ')}</strong>! Cada wave vencida cura +25 HP e multiplica XP e ¥.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                launch({
                  id: 'dojo_endless',
                  title: `Torre Infinita (${selectedLevels.join('/')})`,
                  jpTitle: '無限秋葉原タワー',
                  enemyName: 'SENTINELA DA TORRE',
                  enemyJpName: '無限の守護者',
                  enemyHp: 180,
                  focus: ['vocab', 'kanji', 'particle', 'grammar', 'listening', 'sentence'],
                  modes: ['choice_meaning', 'choice_reading', 'particle_cloze', 'kanji_decode', 'typing', 'listening', 'sentence_order'],
                  endless: true,
                  isBoss: true,
                })
              }
              className="matrix-btn-solid px-6 py-3.5 text-sm uppercase font-bold shrink-0 flex items-center gap-2"
            >
              <Swords className="w-5 h-5" /> ENTRAR NA TORRE INFINITA
            </button>
          </div>
        </div>

        {/* Focused Drills */}
        {[
          {
            icon: <Sparkles className="w-5 h-5" />,
            title: 'Batalha Só de Partículas',
            jp: '助詞特訓バトル',
            desc: 'Cloze e análise sintática de todas as 55+ partículas (は, が, を, に, で, しか, によって...).',
            focus: ['particle'] as StageConfig['contentFocus'],
            modes: ['particle_cloze', 'choice_meaning'] as ExerciseMode[],
            enemy: 'MECHA DE PARTÍCULAS',
            enemyJp: '助詞メカ',
          },
          {
            icon: <BookOpen className="w-5 h-5" />,
            title: 'Forja de Kanjis',
            jp: '漢字特訓バトル',
            desc: 'Significados PT/EN, reconhecimento de Kanji e digitação de leituras On/Kun dos 2.383 kanjis JLPT.',
            focus: ['kanji'] as StageConfig['contentFocus'],
            modes: ['kanji_decode', 'choice_meaning', 'typing'] as ExerciseMode[],
            enemy: 'GOLEM DE KANJI',
            enemyJp: '漢字ゴーレム',
          },
          {
            icon: <Swords className="w-5 h-5" />,
            title: 'Sprint de Vocabulário',
            jp: '語彙スプリント',
            desc: 'Treine as 7.811 palavras JLPT com tradução PT-BR, leitura kana e áudio.',
            focus: ['vocab'] as StageConfig['contentFocus'],
            modes: ['choice_meaning', 'choice_reading', 'typing'] as ExerciseMode[],
            enemy: 'ESPECTRO LÉXICO',
            enemyJp: '語彙スペクター',
          },
          {
            icon: <Headphones className="w-5 h-5" />,
            title: 'Treino de Audição (Listening)',
            jp: '聴解トレーニング',
            desc: 'Combate 100% focado em escutar a pronúncia japonesa (1.0x e 0.7x) e identificar a palavra!',
            focus: ['listening', 'vocab'] as StageConfig['contentFocus'],
            modes: ['listening'] as ExerciseMode[],
            enemy: 'INTERFERÊNCIA SONORA',
            enemyJp: '音波ノイズ',
          },
          {
            icon: <Keyboard className="w-5 h-5" />,
            title: 'Hack de Terminal (Digitação)',
            jp: 'タイピング・ハック',
            desc: 'Digite leituras em Romaji ou Hiragana diretamente no terminal para golpes críticos!',
            focus: ['vocab', 'kanji'] as StageConfig['contentFocus'],
            modes: ['typing'] as ExerciseMode[],
            enemy: 'FIREWALL DE TECLADO',
            enemyJp: '電脳防壁',
          },
          {
            icon: <Puzzle className="w-5 h-5" />,
            title: 'Montagem de Frases (SOV)',
            jp: '文構造パズル',
            desc: 'Ordene blocos japoneses na sintaxe correta para internalizar a ordem natural das frases.',
            focus: ['sentence'] as StageConfig['contentFocus'],
            modes: ['sentence_order'] as ExerciseMode[],
            enemy: 'QUEBRA-CABEÇA SOV',
            enemyJp: '構文パズル',
          },
        ].map((card, i) => (
          <div key={i} className="matrix-panel p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[#7dff9b]">
                {card.icon}
                <span className="font-jp text-xs opacity-75">{card.jp}</span>
              </div>
              <h3 className="font-bold text-base">{card.title}</h3>
              <p className="text-xs text-[#00ff41]/80 leading-relaxed">{card.desc}</p>
            </div>
            <button
              type="button"
              onClick={() =>
                launch({
                  id: `dojo_${i}`,
                  title: card.title,
                  jpTitle: card.jp,
                  enemyName: card.enemy,
                  enemyJpName: card.enemyJp,
                  enemyHp: 240,
                  focus: card.focus,
                  modes: card.modes,
                })
              }
              className="matrix-btn w-full py-2 text-xs uppercase font-bold"
            >
              INICIAR TREINO [{selectedLevels.join('/')}]
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
