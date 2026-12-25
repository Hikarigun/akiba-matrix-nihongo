import React, { useMemo, useState } from 'react';
import { Shield, Swords, Sparkles, Zap, Heart, ArrowUpCircle, CheckCircle2, Lock, Layers } from 'lucide-react';
import { EquipSlot } from '../types';
import { EQUIPMENT_CATALOG, getSkillUpgradePrice, SKILL_TREE } from '../data/rpgGearAndSkills';
import { buildPlayerCombatDeck, SHOP_CARDS } from '../data/cards';
import { WAIFU_CATALOG } from '../data/waifus';
import { useGame } from '../store/GameContext';
import { audioEngine } from '../services/audioEngine';

const SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: 'ARMAS (ATK / CRIT)',
  armor: 'ARMADURAS (HP / DEF)',
  accessory: 'ACESSÓRIOS (XP / ¥ / CRIT)',
};

export const LoadoutPage: React.FC = () => {
  const {
    state,
    combatStats,
    buyEquipment,
    buyCard,
    equipItem,
    unequipSlot,
    upgradeSkill,
    pushToast,
  } = useGame();

  const [tab, setTab] = useState<'deck' | 'gear' | 'skills'>('deck');
  const [slotFilter, setSlotFilter] = useState<EquipSlot | 'all'>('all');

  const currentDeck = useMemo(() => buildPlayerCombatDeck(state, combatStats), [state, combatStats]);

  const handleBuyCard = (id: string) => {
    const res = buyCard(id);
    if (!res.ok && res.reason) {
      audioEngine.playDamage();
      pushToast('DECK BUILDER', res.reason);
    }
  };

  const equippedWeapon = EQUIPMENT_CATALOG.find((x) => x.id === state.equipped.weapon);
  const equippedArmor = EQUIPMENT_CATALOG.find((x) => x.id === state.equipped.armor);
  const equippedAcc = EQUIPMENT_CATALOG.find((x) => x.id === state.equipped.accessory);
  const wMain = WAIFU_CATALOG.find((x) => x.id === state.equipped.waifuMain);
  const wSub = WAIFU_CATALOG.find((x) => x.id === state.equipped.waifuSub);

  const handleBuyGear = (id: string) => {
    const res = buyEquipment(id);
    if (!res.ok && res.reason) {
      audioEngine.playDamage();
      pushToast('ARSENAL', res.reason);
    }
  };

  const handleUpgradeSkill = (id: string) => {
    const res = upgradeSkill(id);
    if (!res.ok && res.reason) {
      audioEngine.playDamage();
      pushToast('HABILIDADES', res.reason);
    }
  };

  const filteredGear = EQUIPMENT_CATALOG.filter((e) => slotFilter === 'all' || e.slot === slotFilter);

  return (
    <div className="space-y-6">
      {/* Combat Stats Header */}
      <div className="matrix-panel-bright p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#7dff9b]">
              [ ARSENAL & ÁRVORE DE HABILIDADES // PREPARAÇÃO HARDCORE ]
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold glow-text">
              EQUIPAMENTOS & SKILLS DE COMBATE
            </h1>
            <p className="text-xs text-[#00ff41]/80 mt-0.5">
              Invista o ¥ (Yen) ganho nos estudos e combates em armas, armaduras, acessórios e upgrades de habilidades para vencer os Chefes de Akihabara!
            </p>
          </div>
          <div className="border border-[#00ff41] bg-[#041d06] px-4 py-2.5 text-center shrink-0">
            <div className="text-[10px] text-[#7dff9b]">SEU SALDO</div>
            <div className="text-xl font-black glow-text">¥ {state.yen.toLocaleString()}</div>
          </div>
        </div>

        {/* Live Total Stats Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-xs">
          {[
            ['ATK (DANO)', combatStats.atk, <Swords key="a" className="w-3.5 h-3.5" />],
            ['DEF (ARMADURA)', combatStats.def, <Shield key="d" className="w-3.5 h-3.5" />],
            ['HP MÁXIMO', combatStats.maxHp, <Heart key="h" className="w-3.5 h-3.5" />],
            ['SP MÁXIMO', combatStats.maxSp, <Zap key="s" className="w-3.5 h-3.5" />],
            ['CRÍTICO', `${combatStats.crit}%`, <Sparkles key="c" className="w-3.5 h-3.5" />],
            ['BÔNUS XP', `+${Math.round((combatStats.xpMult - 1) * 100)}%`, null],
            ['BÔNUS YEN', `+${Math.round((combatStats.yenMult - 1) * 100)}%`, null],
          ].map(([label, val, icon]) => (
            <div key={String(label)} className="border border-[#00ff41]/35 bg-[#020c02] p-2.5">
              <div className="text-[10px] text-[#00ff41]/65 flex items-center gap-1">
                {icon} {label}
              </div>
              <div className="text-lg font-black text-[#7dff9b]">{val}</div>
            </div>
          ))}
        </div>

        {/* Currently Equipped 5 Slots */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-xs pt-1">
          {[
            { slot: 'weapon' as const, label: 'ARMA', item: equippedWeapon?.name },
            { slot: 'armor' as const, label: 'ARMADURA', item: equippedArmor?.name },
            { slot: 'accessory' as const, label: 'ACESSÓRIO', item: equippedAcc?.name },
            { slot: 'waifuMain' as const, label: 'WAIFU PRINCIPAL', item: wMain?.name },
            { slot: 'waifuSub' as const, label: 'WAIFU SUPORTE', item: wSub?.name },
          ].map((s) => (
            <div key={s.slot} className="border border-[#00ff41]/30 bg-[#031204] p-2.5 flex flex-col justify-between gap-1">
              <div className="text-[10px] text-[#7dff9b] font-bold">{s.label}</div>
              <div className="font-bold text-[11px] leading-snug">{s.item || '— Vazio —'}</div>
              {s.item && (
                <button
                  type="button"
                  onClick={() => unequipSlot(s.slot)}
                  className="text-[10px] text-[#00ff41]/60 hover:text-[#7dff9b] text-left underline cursor-pointer"
                >
                  Desequipar
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Main Sub-Tabs */}
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              setTab('deck');
            }}
            className={`px-4 py-2 text-xs font-bold uppercase flex items-center gap-1.5 ${
              tab === 'deck' ? 'matrix-btn-solid' : 'matrix-btn'
            }`}
          >
            <Layers className="w-4 h-4" /> MEU DECK ({currentDeck.length}) & LOJA DE CARTAS
          </button>
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              setTab('gear');
            }}
            className={`px-4 py-2 text-xs font-bold uppercase ${tab === 'gear' ? 'matrix-btn-solid' : 'matrix-btn'}`}
          >
            ARSENAL DE EQUIPAMENTOS ({EQUIPMENT_CATALOG.length})
          </button>
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              setTab('skills');
            }}
            className={`px-4 py-2 text-xs font-bold uppercase ${tab === 'skills' ? 'matrix-btn-solid' : 'matrix-btn'}`}
          >
            ÁRVORE DE HABILIDADES ({SKILL_TREE.length})
          </button>
        </div>
      </div>

      {/* ======================== DECK BUILDER & CARD SHOP ======================== */}
      {tab === 'deck' && (
        <div className="space-y-6">
          {/* Card Shop */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-widest text-[#7dff9b]">
              &gt; LOJA DE CARTAS TÁTICAS (COMPRE ATÉ 2 CÓPIAS DE CADA PARA PERSONALIZAR SEU DECK!)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SHOP_CARDS.map((card) => {
                const count = (state.ownedCards || []).filter((id) => id === card.id).length;
                const maxed = count >= 2;
                return (
                  <div key={card.id} className="matrix-panel p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="bg-[#00ff41] text-[#020802] font-black px-2 py-0.5 flex items-center gap-0.5">
                          <Zap className="w-3 h-3" /> {card.cost}
                        </span>
                        <span className="border border-[#00ff41]/50 px-1.5 py-0.5 text-[#7dff9b] font-bold">
                          {card.rarity} • {card.type.toUpperCase()}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 py-1">
                        <div className="font-jp text-3xl font-black glow-text border border-[#00ff41]/40 bg-[#020c02] w-12 h-12 flex items-center justify-center shrink-0">
                          {card.symbol}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-[#7dff9b] leading-snug">{card.name}</div>
                          <div className="font-jp text-[11px] text-[#00ff41]/60">{card.jpName}</div>
                        </div>
                      </div>
                      <p className="text-xs text-[#00ff41]/85 leading-relaxed">{card.description}</p>
                    </div>
                    <div className="space-y-1.5 pt-2 border-t border-[#00ff41]/20">
                      <div className="text-[10px] text-[#00ff41]/70 flex justify-between">
                        <span>No seu Deck:</span>
                        <strong className="text-[#7dff9b]">{count} / 2</strong>
                      </div>
                      <button
                        type="button"
                        disabled={maxed || state.yen < (card.price || 0)}
                        onClick={() => handleBuyCard(card.id)}
                        className="matrix-btn-solid w-full py-2 text-xs uppercase font-bold"
                      >
                        {maxed ? '✓ MÁXIMO (2/2)' : `ADICIONAR AO DECK — ¥${card.price?.toLocaleString()}`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Current Combat Deck Preview */}
          <div className="matrix-panel p-5 space-y-3">
            <div className="text-xs font-bold uppercase tracking-widest text-[#7dff9b]">
              &gt; SEU BARALHO DE COMBATE ATUAL ({currentDeck.length} CARTAS ATIVAS — INCLUI EQUIPAMENTOS, SKILLS & WAIFUS)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 text-xs">
              {currentDeck.map((c) => (
                <div key={c.uid} className="border border-[#00ff41]/35 bg-[#020c02] p-2.5 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="bg-[#00ff41] text-[#020802] font-bold px-1.5">{c.cost}⚡</span>
                    <span className="text-[#7dff9b] uppercase">{c.sourceLabel || c.type}</span>
                  </div>
                  <div className="font-bold text-xs flex items-center gap-1.5">
                    <span className="font-jp text-lg text-[#7dff9b]">{c.symbol}</span>
                    <span className="truncate">{c.name}</span>
                  </div>
                  <div className="text-[10px] text-[#00ff41]/75 line-clamp-2">{c.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================== GEAR CATALOG ======================== */}
      {tab === 'gear' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setSlotFilter('all')}
              className={`px-3 py-1.5 font-bold ${slotFilter === 'all' ? 'matrix-btn-solid' : 'matrix-btn'}`}
            >
              TODOS ({EQUIPMENT_CATALOG.length})
            </button>
            {(['weapon', 'armor', 'accessory'] as EquipSlot[]).map((sl) => (
              <button
                key={sl}
                type="button"
                onClick={() => setSlotFilter(sl)}
                className={`px-3 py-1.5 font-bold ${slotFilter === sl ? 'matrix-btn-solid' : 'matrix-btn'}`}
              >
                {SLOT_LABELS[sl]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredGear.map((item) => {
              const owned = state.ownedEquipment.includes(item.id);
              const isEquipped = state.equipped[item.slot] === item.id;
              const lvLocked = state.level < item.requiredLevel && !owned;

              return (
                <div
                  key={item.id}
                  className={`p-4 border flex flex-col justify-between gap-3 ${
                    isEquipped
                      ? 'matrix-panel-bright'
                      : 'matrix-panel'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="border border-[#00ff41]/50 px-1.5 py-0.5 font-bold text-[#7dff9b]">
                        {item.tier} • {item.slot.toUpperCase()}
                      </span>
                      <span className={lvLocked ? 'text-[#00ff41]/55' : 'text-[#7dff9b]'}>
                        Req. Lv.{item.requiredLevel}
                      </span>
                    </div>
                    <div className="font-bold text-base">{item.name}</div>
                    <div className="font-jp text-xs text-[#00ff41]/65">{item.jpName}</div>
                    <p className="text-xs text-[#00ff41]/80">{item.description}</p>

                    <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] font-bold text-[#7dff9b]">
                      {item.stats.atk && <span className="border border-[#00ff41]/35 px-1.5">+{item.stats.atk} ATK</span>}
                      {item.stats.def && <span className="border border-[#00ff41]/35 px-1.5">+{item.stats.def} DEF</span>}
                      {item.stats.hp && <span className="border border-[#00ff41]/35 px-1.5">+{item.stats.hp} HP</span>}
                      {item.stats.sp && <span className="border border-[#00ff41]/35 px-1.5">+{item.stats.sp} SP</span>}
                      {item.stats.crit && <span className="border border-[#00ff41]/35 px-1.5">+{item.stats.crit}% CRIT</span>}
                      {item.stats.xpPct && <span className="border border-[#00ff41]/35 px-1.5">+{item.stats.xpPct}% XP</span>}
                      {item.stats.yenPct && <span className="border border-[#00ff41]/35 px-1.5">+{item.stats.yenPct}% ¥</span>}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#00ff41]/20">
                    {isEquipped ? (
                      <div className="text-xs font-extrabold text-[#7dff9b] flex items-center justify-center gap-1 py-2">
                        <CheckCircle2 className="w-4 h-4" /> EQUIPADO ATUALMENTE
                      </div>
                    ) : owned ? (
                      <button
                        type="button"
                        onClick={() => equipItem(item.id)}
                        className="matrix-btn-solid w-full py-2 text-xs uppercase font-bold"
                      >
                        EQUIPAR
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={lvLocked || state.yen < item.price}
                        onClick={() => handleBuyGear(item.id)}
                        className="matrix-btn-solid w-full py-2 text-xs uppercase font-bold flex items-center justify-center gap-1.5"
                      >
                        {lvLocked ? (
                          <>
                            <Lock className="w-3.5 h-3.5" /> REQUER NÍVEL {item.requiredLevel}
                          </>
                        ) : (
                          `COMPRAR — ¥${item.price.toLocaleString()}`
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================== SKILL TREE ======================== */}
      {tab === 'skills' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SKILL_TREE.map((sk) => {
            const curLv = state.skillLevels[sk.id] || 0;
            const maxed = curLv >= sk.maxLevel;
            const price = getSkillUpgradePrice(sk, curLv);
            return (
              <div key={sk.id} className={`p-5 border flex flex-col justify-between gap-4 ${curLv > 0 ? 'matrix-panel-bright' : 'matrix-panel'}`}>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[#7dff9b]">[{sk.code}] • {sk.type.toUpperCase()}</span>
                    <span className="bg-[#00ff41] text-[#020802] font-extrabold px-2 py-0.5 text-[11px]">
                      {curLv === 0 ? 'BLOQUEADA' : `NV. ${curLv} / ${sk.maxLevel}`}
                    </span>
                  </div>
                  <div className="font-bold text-lg">{sk.name}</div>
                  <div className="font-jp text-xs text-[#00ff41]/70">{sk.jpName}</div>
                  <p className="text-xs text-[#00ff41]/85">{sk.description}</p>

                  <div className="space-y-1 pt-2 border-t border-[#00ff41]/20 text-[11px]">
                    {sk.levelScaling.map((desc, idx) => {
                      const lv = idx + 1;
                      const reached = curLv >= lv;
                      return (
                        <div
                          key={lv}
                          className={`px-2 py-1 ${
                            curLv === lv
                              ? 'bg-[#00ff41]/20 border border-[#00ff41] text-[#7dff9b] font-bold'
                              : reached
                              ? 'text-[#00ff41]/80'
                              : 'text-[#00ff41]/40'
                          }`}
                        >
                          {reached ? '✓ ' : '○ '}
                          {desc}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  {maxed ? (
                    <div className="text-center text-xs font-extrabold text-[#7dff9b] py-2 border border-[#00ff41]/40">
                      ★ NÍVEL MÁXIMO ALCANÇADO
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={state.yen < price}
                      onClick={() => handleUpgradeSkill(sk.id)}
                      className="matrix-btn-solid w-full py-2.5 text-xs uppercase font-bold flex items-center justify-center gap-1.5"
                    >
                      <ArrowUpCircle className="w-4 h-4" />
                      {curLv === 0
                        ? `DESBLOQUEAR HABILIDADE — ¥${price.toLocaleString()}`
                        : `EVOLUIR PARA NV.${curLv + 1} — ¥${price.toLocaleString()}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
