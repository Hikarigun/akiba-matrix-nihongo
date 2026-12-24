import React, { useState } from 'react';
import {
  Trophy,
  Lock,
  CheckCircle2,
  ShoppingBag,
  Sparkles,
  Volume2,
  Download,
  Upload,
  Trash2,
  RotateCcw,
  Settings as SettingsIcon,
} from 'lucide-react';
import { ACHIEVEMENTS, SECTORS, SHOP_ITEMS } from '../data/campaign';
import { useGame } from '../store/GameContext';
import { audioEngine } from '../services/audioEngine';
import { CharacterPortrait } from '../components/CharacterPortrait';

// ======================== ACHIEVEMENTS PAGE ========================
export const AchievementsPage: React.FC = () => {
  const { state } = useGame();
  const [catFilter, setCatFilter] = useState<string>('all');

  const unlockedCount = state.unlockedAchievements.length;
  const pct = Math.round((unlockedCount / ACHIEVEMENTS.length) * 100);

  const filtered = ACHIEVEMENTS.filter((a) => catFilter === 'all' || a.category === catFilter);
  const allRelics = SECTORS.flatMap((s) => s.stages)
    .filter((st) => st.dropRelic)
    .map((st) => st.dropRelic!);

  return (
    <div className="space-y-6">
      <div className="matrix-panel-bright p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#7dff9b]">
              [ SALA DE TROFÉUS & RELÍQUIAS DE AKIHABARA ]
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold glow-text flex items-center gap-2">
              <Trophy className="w-6 h-6" /> CONQUISTAS ({unlockedCount}/{ACHIEVEMENTS.length})
            </h1>
          </div>
          <span className="text-lg font-black text-[#7dff9b]">{pct}% COMPLETO</span>
        </div>
        <div className="h-2.5 bg-[#010901] border border-[#00ff41]/50">
          <div className="h-full bg-[#00ff41]" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {[
            ['all', 'TODAS'],
            ['combat', 'COMBATE'],
            ['study', 'ESTUDO'],
            ['anki', 'ANKI'],
            ['collection', 'COLEÇÃO'],
            ['otaku', 'OTAKU'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCatFilter(id)}
              className={`px-3 py-1.5 text-xs font-bold ${catFilter === id ? 'matrix-btn-solid' : 'matrix-btn'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Boss Relics Collection */}
      <div className="matrix-panel p-4 space-y-3">
        <div className="text-xs font-bold uppercase tracking-widest text-[#7dff9b] flex items-center gap-1.5">
          <Sparkles className="w-4 h-4" /> RELÍQUIAS DE CHEFES COLETADAS ({state.relics.length}/{allRelics.length})
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          {allRelics.map((rel) => {
            const owned = state.relics.includes(rel.id);
            return (
              <div
                key={rel.id}
                className={`border p-3 ${
                  owned ? 'border-[#00ff41] bg-[#062208]' : 'border-[#00ff41]/20 bg-[#020902] opacity-55'
                }`}
              >
                <div className="font-bold flex items-center justify-between">
                  <span>{owned ? `★ ${rel.name}` : '??? RELÍQUIA SELADA'}</span>
                  {owned ? <CheckCircle2 className="w-4 h-4 text-[#7dff9b]" /> : <Lock className="w-3.5 h-3.5" />}
                </div>
                <div className="text-[11px] text-[#00ff41]/75 mt-1">{rel.desc}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Achievements Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((a) => {
          const unlocked = state.unlockedAchievements.includes(a.id);
          return (
            <div
              key={a.id}
              className={`p-4 border flex flex-col justify-between gap-2.5 ${
                unlocked
                  ? 'matrix-panel-bright'
                  : 'border-[#0c3c17] bg-[#020a02] opacity-65'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-mono text-[#7dff9b]">[{a.code}]</span>
                  {unlocked ? (
                    <span className="bg-[#00ff41] text-[#020802] font-bold px-1.5 py-0.5 text-[10px]">
                      DESBLOQUEADA
                    </span>
                  ) : (
                    <Lock className="w-3.5 h-3.5" />
                  )}
                </div>
                <div className="font-bold text-sm sm:text-base">{a.title}</div>
                <div className="font-jp text-xs text-[#7dff9b]/80">{a.jpTitle}</div>
                <p className="text-xs text-[#00ff41]/80 mt-1">{a.description}</p>
              </div>
              <div className="text-[11px] text-[#7dff9b] pt-2 border-t border-[#00ff41]/20">
                Recompensa: +{a.xpReward} XP • +¥{a.yenReward}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ======================== AKIBA SHOP PAGE ========================
export const ShopPage: React.FC = () => {
  const { state, buyShopItem, pushToast } = useGame();

  const handleBuy = (itemId: string) => {
    const res = buyShopItem(itemId);
    if (!res.ok && res.reason) {
      audioEngine.playDamage();
      pushToast('AKIBA SHOP', res.reason);
    }
  };

  return (
    <div className="space-y-6">
      <div className="matrix-panel-bright p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <CharacterPortrait id="mira" size={80} />
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#7dff9b]">
              [ LOJA DE AKIHABARA // RADIO KAIKAN VENDING & UPGRADES ]
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold glow-text flex items-center gap-2">
              <ShoppingBag className="w-6 h-6" /> AKIBA CYBER SHOP
            </h1>
            <p className="text-xs sm:text-sm text-[#00ff41]/80">
              「いらっしゃいませ！」 Gaste os ¥ (Yen) ganhos em batalhas e revisões Anki para comprar itens de cura, escudos e upgrades permanentes!
            </p>
          </div>
        </div>
        <div className="border border-[#00ff41] bg-[#041d06] px-5 py-3 text-center shrink-0">
          <div className="text-[10px] uppercase text-[#7dff9b]">SEU SALDO</div>
          <div className="text-2xl font-black glow-text">¥ {state.yen.toLocaleString()}</div>
        </div>
      </div>

      {/* Consumables */}
      <div className="space-y-3">
        <div className="text-xs font-bold uppercase tracking-widest text-[#7dff9b]">
          &gt; ITENS CONSUMÍVEIS DE BATALHA
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SHOP_ITEMS.filter((i) => i.category === 'consumable').map((item) => {
            const owned = state.inventory[item.id] || 0;
            return (
              <div key={item.id} className="matrix-panel p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-jp text-[#7dff9b]">{item.jpName}</span>
                    <span className="border border-[#00ff41]/40 px-1.5">MOCHILA: {owned}</span>
                  </div>
                  <div className="font-bold text-base">{item.name}</div>
                  <p className="text-xs text-[#00ff41]/80">{item.description}</p>
                  <div className="text-xs font-bold text-[#7dff9b] pt-1">{item.effect}</div>
                </div>
                <button
                  type="button"
                  disabled={state.yen < item.price}
                  onClick={() => handleBuy(item.id)}
                  className="matrix-btn-solid w-full py-2 text-xs uppercase font-bold"
                >
                  COMPRAR — ¥{item.price}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Permanent Upgrades */}
      <div className="space-y-3">
        <div className="text-xs font-bold uppercase tracking-widest text-[#7dff9b]">
          &gt; UPGRADES NEURAIS PERMANENTES
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {SHOP_ITEMS.filter((i) => i.category === 'upgrade').map((item) => {
            const owned = state.upgrades.includes(item.id);
            return (
              <div
                key={item.id}
                className={`p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  owned ? 'matrix-panel-bright' : 'matrix-panel'
                }`}
              >
                <div className="space-y-1">
                  <div className="font-jp text-xs text-[#7dff9b]">{item.jpName}</div>
                  <div className="font-bold text-base">{item.name}</div>
                  <p className="text-xs text-[#00ff41]/80">{item.description}</p>
                </div>
                <button
                  type="button"
                  disabled={owned || state.yen < item.price}
                  onClick={() => handleBuy(item.id)}
                  className={`px-4 py-2.5 text-xs uppercase font-bold shrink-0 ${
                    owned ? 'matrix-btn' : 'matrix-btn-solid'
                  }`}
                >
                  {owned ? '✓ INSTALADO' : `INSTALAR — ¥${item.price}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ======================== SETTINGS PAGE ========================
export const SettingsPage: React.FC = () => {
  const { state, setPlayerName, updateSettings, exportSaveJson, importSaveJson, resetPlacement, hardResetSave, pushToast } =
    useGame();
  const [nameInput, setNameInput] = useState(state.playerName);
  const [importText, setImportText] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);

  const handleDownloadSave = () => {
    const blob = new Blob([exportSaveJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `akiba-matrix-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('BACKUP', 'Arquivo de save baixado!');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="matrix-panel-bright p-5">
        <div className="text-[11px] uppercase tracking-widest text-[#7dff9b]">
          [ CONFIGURAÇÕES DO SISTEMA // TERMINAL MATRIX ]
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold glow-text flex items-center gap-2">
          <SettingsIcon className="w-6 h-6" /> CONFIGURAÇÕES & SAVE
        </h1>
      </div>

      {/* Profile */}
      <div className="matrix-panel p-5 space-y-3">
        <div className="text-xs font-bold uppercase tracking-widest text-[#7dff9b]">&gt; PERFIL DO JOGADOR</div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            maxLength={20}
            className="flex-1 bg-[#010901] border border-[#00ff41]/55 px-3 py-2 text-sm text-[#00ff41]"
          />
          <button
            type="button"
            onClick={() => {
              setPlayerName(nameInput);
              pushToast('PERFIL', `Codinome atualizado para ${nameInput}`);
            }}
            className="matrix-btn-solid px-5 py-2 text-xs uppercase font-bold"
          >
            SALVAR NOME
          </button>
          <button
            type="button"
            onClick={resetPlacement}
            className="matrix-btn px-4 py-2 text-xs uppercase flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> REFAZER TESTE DE NIVELAMENTO
          </button>
        </div>
      </div>

      {/* Learning & Visual Toggles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="matrix-panel p-5 space-y-3 text-xs">
          <div className="font-bold uppercase tracking-widest text-[#7dff9b]">&gt; APRENDIZADO & ANKI</div>
          {[
            ['showFurigana', 'Exibir Furigana sobre Kanjis (ex: 日本語)'],
            ['showRomaji', 'Exibir Romaji auxiliar'],
            ['autoAddMistakesToAnki', 'Adicionar erros de batalha automaticamente no Anki'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center justify-between gap-3 py-1 cursor-pointer">
              <span>{label}</span>
              <input
                type="checkbox"
                checked={Boolean(state.settings[key as keyof typeof state.settings])}
                onChange={(e) => updateSettings({ [key]: e.target.checked })}
                className="accent-[#00ff41] w-4 h-4"
              />
            </label>
          ))}
          <div className="pt-2 space-y-1">
            <label className="block text-[#7dff9b]">Prioridade de Idioma nas Definições:</label>
            <select
              value={state.settings.meaningLang}
              onChange={(e) =>
                updateSettings({ meaningLang: e.target.value as 'pt_first' | 'en_first' | 'both' })
              }
              className="w-full bg-[#010901] border border-[#00ff41]/55 px-3 py-2 text-xs text-[#00ff41]"
            >
              <option value="pt_first">Português primeiro (com fallback EN)</option>
              <option value="both">Português + Inglês lado a lado</option>
              <option value="en_first">Inglês primeiro</option>
            </select>
          </div>
        </div>

        <div className="matrix-panel p-5 space-y-3 text-xs">
          <div className="font-bold uppercase tracking-widest text-[#7dff9b]">&gt; ÁUDIO, VOZ JA-JP & VISUAL MATRIX</div>
          {[
            ['sfxEnabled', 'Efeitos Sonoros 8-bit/Cyber (Web Audio)'],
            ['bgmEnabled', 'Música de Fundo Matrix Chiptune (BGM)'],
            ['ttsEnabled', 'Voz Japonesa (SpeechSynthesis ja-JP)'],
            ['matrixRain', 'Chuva de Código Matrix no fundo'],
            ['scanlines', 'Linhas CRT Scanlines retrô'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center justify-between gap-3 py-1 cursor-pointer">
              <span>{label}</span>
              <input
                type="checkbox"
                checked={Boolean(state.settings[key as keyof typeof state.settings])}
                onChange={(e) => updateSettings({ [key]: e.target.checked })}
                className="accent-[#00ff41] w-4 h-4"
              />
            </label>
          ))}

          <div className="pt-2 flex items-center justify-between gap-3">
            <span>Velocidade da voz japonesa: <strong>{state.settings.ttsRate.toFixed(2)}x</strong></span>
            <input
              type="range"
              min={0.6}
              max={1.3}
              step={0.05}
              value={state.settings.ttsRate}
              onChange={(e) => updateSettings({ ttsRate: Number(e.target.value) })}
              className="accent-[#00ff41] w-32"
            />
          </div>
          <button
            type="button"
            onClick={() => audioEngine.speakJapanese('秋葉原マトリックスへようこそ！一緒に日本語を勉強しましょう！')}
            className="matrix-btn px-3 py-1.5 text-xs flex items-center gap-1.5"
          >
            <Volume2 className="w-4 h-4" /> TESTAR VOZ JAPONESA
          </button>
        </div>
      </div>

      {/* Save Backup & Restore */}
      <div className="matrix-panel p-5 space-y-4 text-xs">
        <div className="font-bold uppercase tracking-widest text-[#7dff9b]">&gt; BACKUP & RESTAURAÇÃO DO SAVE (LOCALSTORAGE)</div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownloadSave}
            className="matrix-btn-solid px-4 py-2 flex items-center gap-1.5 uppercase font-bold"
          >
            <Download className="w-4 h-4" /> EXPORTAR SAVE (.JSON)
          </button>
          {!confirmWipe ? (
            <button
              type="button"
              onClick={() => setConfirmWipe(true)}
              className="matrix-btn px-4 py-2 flex items-center gap-1.5 uppercase"
            >
              <Trash2 className="w-4 h-4" /> RESETAR TODO O PROGRESSO
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                hardResetSave();
                setConfirmWipe(false);
              }}
              className="matrix-btn-solid px-4 py-2 uppercase font-bold"
            >
              CONFIRMAR RESET DEFINITIVO!
            </button>
          )}
        </div>

        <div className="space-y-2 pt-2 border-t border-[#00ff41]/25">
          <label className="block text-[#7dff9b]">Importar JSON de Save:</label>
          <textarea
            rows={3}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Cole aqui o conteúdo do seu arquivo akiba-matrix-save.json..."
            className="w-full bg-[#010901] border border-[#00ff41]/50 p-2 font-mono text-[11px] text-[#00ff41]"
          />
          <button
            type="button"
            onClick={() => {
              const ok = importSaveJson(importText);
              if (ok) setImportText('');
              else pushToast('ERRO', 'JSON de save inválido.');
            }}
            className="matrix-btn px-4 py-1.5 flex items-center gap-1.5 uppercase"
          >
            <Upload className="w-3.5 h-3.5" /> IMPORTAR SAVE
          </button>
        </div>
      </div>
    </div>
  );
};
