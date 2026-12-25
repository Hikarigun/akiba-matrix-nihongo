import React, { useMemo, useState } from 'react';
import { Heart, Search, Volume2, Sparkles, Star, CheckCircle2 } from 'lucide-react';
import { WaifuRarity } from '../types';
import { getWaifuBondLevel, WAIFU_CATALOG } from '../data/waifus';
import { WaifuPortrait } from '../components/WaifuCardArt';
import { useGame } from '../store/GameContext';
import { audioEngine } from '../services/audioEngine';

export const WaifuBoutiquePage: React.FC = () => {
  const { state, buyWaifu, equipWaifu, pushToast } = useGame();
  const [rarityFilter, setRarityFilter] = useState<WaifuRarity | 'ALL'>('ALL');
  const [ownedFilter, setOwnedFilter] = useState<'all' | 'owned' | 'unowned'>('all');
  const [query, setQuery] = useState('');

  const mainWaifu = WAIFU_CATALOG.find((w) => w.id === state.equipped.waifuMain);
  const subWaifu = WAIFU_CATALOG.find((w) => w.id === state.equipped.waifuSub);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WAIFU_CATALOG.filter((w) => {
      if (rarityFilter !== 'ALL' && w.rarity !== rarityFilter) return false;
      const owned = state.ownedWaifus.includes(w.id);
      if (ownedFilter === 'owned' && !owned) return false;
      if (ownedFilter === 'unowned' && owned) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.jpName.includes(q) ||
        w.anime.toLowerCase().includes(q) ||
        w.archetype.toLowerCase().includes(q)
      );
    });
  }, [rarityFilter, ownedFilter, query, state.ownedWaifus]);

  const handleBuy = (id: string) => {
    const res = buyWaifu(id);
    if (!res.ok && res.reason) {
      audioEngine.playDamage();
      pushToast('WAIFU BOUTIQUE', res.reason);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Active Team */}
      <div className="matrix-panel-bright p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#7dff9b]">
              [ AKIHABARA WAIFU BOUTIQUE // {state.ownedWaifus.length} / {WAIFU_CATALOG.length} RECRUTADAS ]
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold glow-text flex items-center gap-2">
              <Heart className="w-6 h-6" /> COLEÇÃO & RECRUTAMENTO DE WAIFUS
            </h1>
            <p className="text-xs sm:text-sm text-[#00ff41]/80 mt-0.5">
              Contrate personagens lendárias de anime com seu ¥! Equipe uma <strong>Waifu Principal</strong> (100% passivos + <strong>Ultimate exclusiva em combate</strong>) e uma <strong>Waifu Suporte</strong> (+50% passivos). Estudar e batalhar aumenta a Afinidade (Bond Lv. 1→10) delas!
            </p>
          </div>
          <div className="border border-[#00ff41] bg-[#041d06] px-4 py-2.5 text-center shrink-0">
            <div className="text-[10px] text-[#7dff9b]">SEU SALDO</div>
            <div className="text-xl font-black glow-text">¥ {state.yen.toLocaleString()}</div>
          </div>
        </div>

        {/* Active Waifu Party Slots */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            { title: 'SLOT PRINCIPAL (100% PASSIVOS + ULTIMATE)', w: mainWaifu },
            { title: 'SLOT SUPORTE (+50% PASSIVOS)', w: subWaifu },
          ].map((slot) => {
            const bond = slot.w ? getWaifuBondLevel(state.waifuBonds[slot.w.id] || 0) : null;
            return (
              <div key={slot.title} className="border border-[#00ff41]/45 bg-[#020e03] p-3.5 flex items-center gap-3.5">
                {slot.w ? (
                  <>
                    <WaifuPortrait waifu={slot.w} size={68} />
                    <div className="min-w-0 flex-1 text-xs space-y-0.5">
                      <div className="text-[10px] text-[#7dff9b] font-bold">{slot.title}</div>
                      <div className="font-extrabold text-sm sm:text-base flex items-center gap-1.5">
                        {slot.w.name}
                        <span className="text-[10px] bg-[#00ff41] text-[#020802] px-1.5">{slot.w.rarity}</span>
                      </div>
                      <div className="text-[11px] text-[#00ff41]/70">
                        {slot.w.anime} • Bond Lv.{bond?.level} (+{Math.round(((bond?.multiplier || 1) - 1) * 100)}% bônus)
                      </div>
                      <div className="text-[11px] text-[#7dff9b] truncate">
                        Ult: {slot.w.ultimateName} ({slot.w.ultimateSpCost} SP)
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-[#00ff41]/55 py-3">
                    <div className="text-[10px] font-bold text-[#7dff9b] mb-1">{slot.title}</div>
                    Nenhuma Waifu equipada neste slot ainda. Recrute abaixo!
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col md:flex-row gap-2.5 pt-1">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#00ff41]/60" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar Waifu ou Anime (ex: Megumin, Rem, Kurisu, Frieren, Evangelion, Fate)..."
              className="w-full bg-[#010901] border border-[#00ff41]/55 pl-9 pr-3 py-2 text-xs sm:text-sm text-[#00ff41]"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {(['ALL', 'R', 'SR', 'SSR', 'UR'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRarityFilter(r)}
                className={`px-3 py-1.5 text-xs font-bold ${rarityFilter === r ? 'matrix-btn-solid' : 'matrix-btn'}`}
              >
                {r === 'ALL' ? `TODAS (${WAIFU_CATALOG.length})` : r}
              </button>
            ))}
            {(['all', 'owned', 'unowned'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setOwnedFilter(f)}
                className={`px-2.5 py-1.5 text-[11px] uppercase ${ownedFilter === f ? 'matrix-btn-solid' : 'matrix-btn'}`}
              >
                {f === 'all' ? 'VER TUDO' : f === 'owned' ? 'MINHAS' : 'LOJA'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Waifu Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((w) => {
          const owned = state.ownedWaifus.includes(w.id);
          const isMain = state.equipped.waifuMain === w.id;
          const isSub = state.equipped.waifuSub === w.id;
          const bond = getWaifuBondLevel(state.waifuBonds[w.id] || 0);

          return (
            <div
              key={w.id}
              className={`p-4 border flex flex-col justify-between gap-3.5 ${
                isMain || isSub
                  ? 'matrix-panel-bright'
                  : w.rarity === 'UR'
                  ? 'matrix-panel border-[#00ff41]/80'
                  : 'matrix-panel'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3.5">
                  <WaifuPortrait waifu={w} size={84} />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 ${
                          w.rarity === 'UR'
                            ? 'bg-[#00ff41] text-[#020802]'
                            : 'border border-[#00ff41]/60 text-[#7dff9b]'
                        }`}
                      >
                        {w.rarity} • {w.anime}
                      </span>
                      {owned && (
                        <span className="text-[10px] text-[#7dff9b] flex items-center gap-0.5">
                          <Star className="w-3 h-3" /> Bond {bond.level}
                        </span>
                      )}
                    </div>
                    <div className="font-extrabold text-base leading-tight">{w.name}</div>
                    <div className="font-jp text-xs text-[#7dff9b]">{w.jpName}</div>
                    <div className="text-[11px] text-[#00ff41]/65">{w.archetype}</div>
                  </div>
                </div>

                {/* Iconic Japanese Quote + Voice */}
                <div className="border-l-2 border-[#00ff41]/60 pl-2.5 py-1 bg-[#020b02] flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="font-jp text-xs text-[#7dff9b]">「{w.quoteJa}」</div>
                    <div className="text-[11px] text-[#00ff41]/75">{w.quotePt}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => audioEngine.speakJapanese(w.quoteJa)}
                    className="matrix-btn p-1.5 shrink-0"
                    title="Ouvir frase em japonês"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Passive Stats */}
                <div className="flex flex-wrap gap-1.5 text-[11px] font-bold text-[#7dff9b]">
                  {w.passives.atk && <span className="border border-[#00ff41]/35 px-1.5">+{w.passives.atk} ATK</span>}
                  {w.passives.def && <span className="border border-[#00ff41]/35 px-1.5">+{w.passives.def} DEF</span>}
                  {w.passives.hp && <span className="border border-[#00ff41]/35 px-1.5">+{w.passives.hp} HP</span>}
                  {w.passives.sp && <span className="border border-[#00ff41]/35 px-1.5">+{w.passives.sp} SP</span>}
                  {w.passives.crit && <span className="border border-[#00ff41]/35 px-1.5">+{w.passives.crit}% CRIT</span>}
                  {w.passives.xpPct && <span className="border border-[#00ff41]/35 px-1.5">+{w.passives.xpPct}% XP</span>}
                  {w.passives.yenPct && <span className="border border-[#00ff41]/35 px-1.5">+{w.passives.yenPct}% ¥</span>}
                </div>

                {/* Signature Ultimate */}
                <div className="border border-[#00ff41]/25 bg-[#031304] p-2.5 text-xs space-y-0.5">
                  <div className="font-bold text-[#7dff9b] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> ULT: {w.ultimateName} ({w.ultimateSpCost} SP)
                  </div>
                  <div className="text-[11px] text-[#00ff41]/80">{w.ultimateDesc}</div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 border-t border-[#00ff41]/20">
                {owned ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isMain}
                      onClick={() => equipWaifu(w.id, 'waifuMain')}
                      className={`py-2 text-[11px] uppercase font-bold flex items-center justify-center gap-1 ${
                        isMain ? 'matrix-btn' : 'matrix-btn-solid'
                      }`}
                    >
                      {isMain ? <><CheckCircle2 className="w-3.5 h-3.5" /> PRINCIPAL</> : 'EQUIPAR MAIN'}
                    </button>
                    <button
                      type="button"
                      disabled={isSub}
                      onClick={() => equipWaifu(w.id, 'waifuSub')}
                      className="matrix-btn py-2 text-[11px] uppercase font-bold flex items-center justify-center gap-1"
                    >
                      {isSub ? <><CheckCircle2 className="w-3.5 h-3.5" /> SUPORTE</> : 'EQUIPAR SUP'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={state.yen < w.price}
                    onClick={() => handleBuy(w.id)}
                    className="matrix-btn-solid w-full py-2.5 text-xs uppercase font-bold"
                  >
                    RECRUTAR {w.name.split(' ')[0].toUpperCase()} — ¥{w.price.toLocaleString()}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
