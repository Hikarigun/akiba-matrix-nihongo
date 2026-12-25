import React, { useMemo, useState } from 'react';
import {
  GraduationCap,
  Map,
  Swords,
  Shield,
  Heart,
  BookOpen,
  Layers,
  Search,
  BarChart3,
  Trophy,
  ShoppingBag,
  Settings,
  Volume2,
  VolumeX,
  Music,
  Terminal,
  Menu,
  X,
} from 'lucide-react';
import { AppRoute, StageConfig } from './types';
import { GameProvider, useGame, xpNeededForLevel } from './store/GameContext';
import { MatrixRain } from './components/MatrixRain';
import { AcademyPage } from './pages/AcademyPage';
import { CampaignPage } from './pages/CampaignPage';
import { BattleArena } from './pages/BattleArena';
import { DojoPage } from './pages/DojoPage';
import { LoadoutPage } from './pages/LoadoutPage';
import { WaifuBoutiquePage } from './pages/WaifuBoutiquePage';
import { EncyclopediaPage } from './pages/EncyclopediaPage';
import { AnkiPage } from './pages/AnkiPage';
import { DictionaryPage } from './pages/DictionaryPage';
import { StatsPage } from './pages/StatsPage';
import { AchievementsPage, SettingsPage, ShopPage } from './pages/AchievementsShopSettings';
import { audioEngine } from './services/audioEngine';

const AppShell: React.FC = () => {
  const { state, combatStats, toasts, dismissToast, updateSettings } = useGame();
  // Default landing page is now the Structured Study Academy (no mandatory placement exam gate!)
  const [route, setRoute] = useState<AppRoute>('academy');
  const [activeBattle, setActiveBattle] = useState<{ stage: StageConfig; endless: boolean } | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const dueAnkiCount = useMemo(() => {
    const now = Date.now();
    return state.ankiCards.filter((c) => c.dueDate <= now).length;
  }, [state.ankiCards]);

  const xpReq = xpNeededForLevel(state.level);
  const xpPct = Math.min(100, Math.round((state.xp / xpReq) * 100));

  const startStage = (stage: StageConfig, endless = false) => {
    setActiveBattle({ stage, endless });
    setRoute('battle');
  };

  const navItems: { id: AppRoute; label: string; jp: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'academy', label: 'Academia (Módulos)', jp: '学習', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'campaign', label: 'Combates Akiba', jp: '冒険', icon: <Map className="w-4 h-4" /> },
    { id: 'loadout', label: 'Equipamentos & Skills', jp: '装備', icon: <Shield className="w-4 h-4" /> },
    { id: 'waifus', label: 'Waifu Boutique', jp: '嫁店', icon: <Heart className="w-4 h-4" />, badge: state.ownedWaifus.length || undefined },
    { id: 'dojo', label: 'Dojo & Endless', jp: '道場', icon: <Swords className="w-4 h-4" /> },
    { id: 'encyclopedia', label: 'Enciclopédia & Base', jp: '図鑑', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'anki', label: 'Anki Neural', jp: '暗記', icon: <Layers className="w-4 h-4" />, badge: dueAnkiCount || undefined },
    { id: 'dictionary', label: 'Dicionário 23.7k', jp: '辞書', icon: <Search className="w-4 h-4" /> },
    { id: 'shop', label: 'Loja Consumíveis', jp: '売店', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'stats', label: 'Estatísticas', jp: '統計', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'achievements', label: 'Conquistas', jp: '実績', icon: <Trophy className="w-4 h-4" /> },
    { id: 'settings', label: 'Configurações', jp: '設定', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className={`min-h-screen bg-[#020702] text-[#00ff41] relative ${state.settings.scanlines ? 'crt-scanlines' : ''}`}>
      <MatrixRain enabled={state.settings.matrixRain} />

      <div className="relative z-10 min-h-screen flex flex-col lg:flex-row">
        {/* Mobile Header Bar */}
        <div className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-[#00ff41]/35 bg-[#020a02]/95 sticky top-0 z-30">
          <div className="flex items-center gap-2 font-bold text-sm tracking-wider">
            <Terminal className="w-4 h-4" />
            <span>AKIBA://MATRIX</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="border border-[#00ff41]/50 px-2 py-0.5 font-bold">LV.{state.level}</span>
            <span className="text-[#7dff9b]">¥{state.yen.toLocaleString()}</span>
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="matrix-btn p-1.5"
              aria-label="Abrir menu"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Left Terminal Sidebar */}
        <aside
          className={`${
            mobileNavOpen ? 'fixed inset-y-0 left-0 z-40 flex' : 'hidden lg:flex'
          } w-64 shrink-0 flex-col border-r border-[#00ff41]/30 bg-[#020a02]/95 lg:sticky lg:top-0 lg:h-screen overflow-y-auto`}
        >
          {/* Brand */}
          <div className="p-4 border-b border-[#00ff41]/30 space-y-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-extrabold tracking-widest text-sm glow-text">
                <Terminal className="w-4 h-4" />
                <span>AKIBA://MATRIX</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="lg:hidden matrix-btn p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="font-jp text-[11px] text-[#7dff9b]/80">日本語プロトコル // HARDCORE JRPG</div>
          </div>

          {/* Player Mini-HUD */}
          <div className="p-4 border-b border-[#00ff41]/25 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#7dff9b] truncate">{state.playerName}</span>
              <span className="bg-[#00ff41] text-[#020802] font-extrabold px-1.5 py-0.5 text-[10px]">
                LV.{state.level}
              </span>
            </div>
            <div className="text-[11px] text-[#00ff41]/70 truncate">{state.title}</div>
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-[#00ff41]/70">
                <span>XP</span>
                <span>
                  {state.xp} / {xpReq}
                </span>
              </div>
              <div className="h-1.5 bg-[#010801] border border-[#00ff41]/40">
                <div className="h-full bg-[#00ff41] transition-all duration-300" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
            <div className="flex items-center justify-between pt-1 text-[11px]">
              <span className="font-bold text-[#7dff9b]">¥ {state.yen.toLocaleString()}</span>
              <span className="border border-[#00ff41]/40 px-1.5 text-[10px]">
                ATK {combatStats.atk} | DEF {combatStats.def}
              </span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-2.5 space-y-0.5">
            {navItems.map((item) => {
              const active = route === item.id || (route === 'battle' && item.id === 'campaign');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    audioEngine.playClick();
                    setActiveBattle(null);
                    setRoute(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#00ff41] text-[#020802] border-[#00ff41] font-extrabold'
                      : 'border-transparent hover:border-[#00ff41]/45 hover:bg-[#051a06] text-[#00ff41]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {item.badge !== undefined && (
                      <span
                        className={`px-1.5 py-0.2 text-[10px] font-bold ${
                          active ? 'bg-[#020802] text-[#00ff41]' : 'bg-[#00ff41] text-[#020802]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    <span className="font-jp text-[10px] opacity-65">{item.jp}</span>
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Quick Audio / Furigana Controls */}
          <div className="p-3 border-t border-[#00ff41]/25 flex items-center justify-between gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => updateSettings({ sfxEnabled: !state.settings.sfxEnabled })}
              className={`flex-1 py-1.5 border flex items-center justify-center gap-1 cursor-pointer ${
                state.settings.sfxEnabled ? 'border-[#00ff41]/60 bg-[#041b06]' : 'border-[#00ff41]/20 opacity-50'
              }`}
              title="Ligar/Desligar SFX"
            >
              {state.settings.sfxEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              SFX
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ bgmEnabled: !state.settings.bgmEnabled })}
              className={`flex-1 py-1.5 border flex items-center justify-center gap-1 cursor-pointer ${
                state.settings.bgmEnabled ? 'bg-[#00ff41] text-[#020802] font-bold border-[#00ff41]' : 'border-[#00ff41]/30'
              }`}
              title="Ligar/Desligar Música Matrix Chiptune"
            >
              <Music className="w-3.5 h-3.5" />
              BGM
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ showFurigana: !state.settings.showFurigana })}
              className={`flex-1 py-1.5 border font-jp cursor-pointer ${
                state.settings.showFurigana ? 'border-[#00ff41]/60 bg-[#041b06]' : 'border-[#00ff41]/20 opacity-50'
              }`}
              title="Mostrar/Ocultar Furigana"
            >
              振り
            </button>
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto w-full">
          {route === 'battle' && activeBattle ? (
            <BattleArena
              stage={activeBattle.stage}
              endless={activeBattle.endless}
              onExit={() => {
                setActiveBattle(null);
                setRoute('campaign');
              }}
            />
          ) : route === 'academy' ? (
            <AcademyPage onGoCampaign={() => setRoute('campaign')} />
          ) : route === 'campaign' ? (
            <CampaignPage
              onStartStage={(st) => startStage(st, false)}
              onGoDojo={() => setRoute('dojo')}
            />
          ) : route === 'loadout' ? (
            <LoadoutPage />
          ) : route === 'waifus' ? (
            <WaifuBoutiquePage />
          ) : route === 'dojo' ? (
            <DojoPage onStartCustomBattle={(st, endless) => startStage(st, endless)} />
          ) : route === 'encyclopedia' ? (
            <EncyclopediaPage />
          ) : route === 'anki' ? (
            <AnkiPage />
          ) : route === 'dictionary' ? (
            <DictionaryPage />
          ) : route === 'stats' ? (
            <StatsPage />
          ) : route === 'achievements' ? (
            <AchievementsPage />
          ) : route === 'shop' ? (
            <ShopPage />
          ) : (
            <SettingsPage />
          )}
        </main>
      </div>

      {/* Toast Notifications Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-xs w-[calc(100vw-2rem)] pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              onClick={() => dismissToast(t.id)}
              className="pointer-events-auto matrix-panel-bright p-3 cursor-pointer space-y-0.5"
            >
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#7dff9b]">
                [{t.tag}]
              </div>
              <div className="text-xs font-bold">{t.title}</div>
              {t.sub && <div className="text-[11px] text-[#00ff41]/80">{t.sub}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <GameProvider>
      <AppShell />
    </GameProvider>
  );
}

export default App;
