import { CardInstance, CombatCardDef, ComputedCombatStats, PlayerState } from '../types';
import { EQUIPMENT_CATALOG } from './rpgGearAndSkills';
import { WAIFU_CATALOG } from './waifus';

// === BASE STARTER CARDS (always in deck) ===
export const STARTER_CARDS: CombatCardDef[] = [
  {
    id: 'c_strike',
    name: 'Corte Kotodama',
    jpName: '言霊斬り',
    type: 'attack',
    rarity: 'COMMON',
    cost: 1,
    symbol: '斬',
    source: 'starter',
    description: 'Causa 1.0x ATK de dano ao acertar o desafio.',
    atkMult: 1.0,
  },
  {
    id: 'c_guard',
    name: 'Barreira de Partícula',
    jpName: '助詞防壁',
    type: 'defense',
    rarity: 'COMMON',
    cost: 1,
    symbol: '守',
    source: 'starter',
    description: 'Ganha Escudo (BLOCK) para absorver o próximo ataque inimigo.',
    blockGain: 16,
    defScale: 1.0,
  },
  {
    id: 'c_heavy_hack',
    name: 'Hack Pesado',
    jpName: '重撃ハック',
    type: 'attack',
    rarity: 'RARE',
    cost: 2,
    symbol: '撃',
    source: 'starter',
    description: 'Ataque pesado de 1.95x ATK! Alto dano em troca de 2 Energia.',
    preferredMode: 'typing',
    atkMult: 1.95,
  },
  {
    id: 'c_scan_tactic',
    name: 'Análise Tática',
    jpName: '戦術解析',
    type: 'skill',
    rarity: 'RARE',
    cost: 1,
    symbol: '析',
    source: 'starter',
    description: 'Aplica Vulnerável (+50% dano por 2t), ganha Escudo (10 + DEF) e compra 1 carta.',
    blockGain: 10,
    defScale: 0.5,
    vulnerableTurns: 2,
    drawCards: 1,
  },
  {
    id: 'c_ramune_sip',
    name: 'Fôlego de Akiba',
    jpName: '秋葉原の息吹',
    type: 'heal',
    rarity: 'COMMON',
    cost: 1,
    symbol: '癒',
    source: 'starter',
    description: 'Recupera 22% do HP Máximo e compra 1 carta.',
    healPct: 0.22,
    drawCards: 1,
  },
];

// === BUYABLE TACTICAL CARDS (Deckbuilding Shop!) ===
export const SHOP_CARDS: CombatCardDef[] = [
  {
    id: 'c_pierce',
    name: 'Lâmina Perfurante',
    jpName: '貫通の刃',
    type: 'attack',
    rarity: 'RARE',
    cost: 1,
    symbol: '貫',
    source: 'shop',
    price: 380,
    description: 'Ignora 100% do BLOCK inimigo e causa 1.35x ATK de dano direto!',
    atkMult: 1.35,
    pierceBlock: true,
  },
  {
    id: 'c_overclock',
    name: 'Overclock Neural',
    jpName: '神経加速',
    type: 'skill',
    rarity: 'EPIC',
    cost: 0,
    symbol: '速',
    source: 'shop',
    price: 680,
    description: 'Custo 0⚡! Ganhe +2 Energia neste turno e compre 2 cartas!',
    energyGain: 2,
    drawCards: 2,
  },
  {
    id: 'c_counter_stance',
    name: 'Postura de Espinhos',
    jpName: '反撃の構え',
    type: 'defense',
    rarity: 'RARE',
    cost: 1,
    symbol: '棘',
    source: 'shop',
    price: 480,
    description: 'Ganha +28 BLOCK (+DEF) e +25 Espinhos (reflete dano quando atacado!).',
    blockGain: 28,
    defScale: 1.2,
    thornsGain: 25,
  },
  {
    id: 'c_kanji_storm',
    name: 'Tempestade de Kanjis',
    jpName: '漢字乱舞',
    type: 'attack',
    rarity: 'EPIC',
    cost: 2,
    symbol: '嵐',
    source: 'shop',
    price: 920,
    description: 'Dispara 3 golpes consecutivos de 0.85x ATK cada (escala com Vulnerável!).',
    atkMult: 0.85,
    hits: 3,
  },
  {
    id: 'c_vampiric',
    name: 'Dreno Carmesim',
    jpName: '紅蓮吸収',
    type: 'attack',
    rarity: 'EPIC',
    cost: 2,
    symbol: '吸',
    source: 'shop',
    price: 980,
    description: 'Causa 1.85x ATK de dano e cura 55% do dano causado como HP!',
    atkMult: 1.85,
    lifestealPct: 0.55,
  },
  {
    id: 'c_weaken_jam',
    name: 'Jammer de Frequência',
    jpName: '妨害電波',
    type: 'defense',
    rarity: 'RARE',
    cost: 1,
    symbol: '弱',
    source: 'shop',
    price: 520,
    description: 'Ganha +24 BLOCK e aplica Enfraquecido (-35% dano inimigo por 2 turnos!).',
    blockGain: 24,
    defScale: 1.1,
    weakTurns: 2,
  },
  {
    id: 'c_combo_finisher',
    name: 'Finalizador Shōnen',
    jpName: '必殺コンボ',
    type: 'attack',
    rarity: 'EPIC',
    cost: 1,
    symbol: '連',
    source: 'shop',
    price: 860,
    description: 'Causa 1.0x ATK + 45% extra por CADA carta já jogada neste turno!',
    atkMult: 1.0,
    comboScale: 0.45,
  },
  {
    id: 'c_fortress',
    name: 'Fortaleza Akiba',
    jpName: '秋葉原要塞',
    type: 'defense',
    rarity: 'LEGENDARY',
    cost: 2,
    symbol: '砦',
    source: 'shop',
    price: 1450,
    description: 'Ganha +58 BLOCK (+1.6x DEF) e MANTÉM seu Escudo para o próximo turno!',
    blockGain: 58,
    defScale: 1.6,
    keepBlock: true,
  },
  {
    id: 'c_otaku_pact',
    name: 'Pacto do Madrugador',
    jpName: '徹夜の契約',
    type: 'skill',
    rarity: 'EPIC',
    cost: 0,
    symbol: '契',
    source: 'shop',
    price: 780,
    description: 'Custo 0⚡! Perde 14 HP, mas ganha +2 Energia e compra 3 cartas!',
    selfDmg: 14,
    energyGain: 2,
    drawCards: 3,
  },
  {
    id: 'c_memory_bank',
    name: 'Backup de Memória',
    jpName: '記憶復元',
    type: 'heal',
    rarity: 'RARE',
    cost: 1,
    symbol: '復',
    source: 'shop',
    price: 620,
    description: 'Recupera 35% do HP Máximo e ganha +20 BLOCK.',
    healPct: 0.35,
    blockGain: 20,
    defScale: 0.8,
  },
  {
    id: 'c_singularity',
    name: 'Singularity Slash',
    jpName: '特異点一閃',
    type: 'attack',
    rarity: 'LEGENDARY',
    cost: 3,
    symbol: '零',
    source: 'shop',
    price: 2200,
    description: 'Golpe supremo de 3.8x ATK que ignora Block e aplica Vulnerável por 3 turnos!',
    atkMult: 3.8,
    pierceBlock: true,
    vulnerableTurns: 3,
  },
  {
    id: 'c_matrix_shield',
    name: 'Escudo Espelhado',
    jpName: '鏡面結界',
    type: 'defense',
    rarity: 'EPIC',
    cost: 1,
    symbol: '鏡',
    source: 'shop',
    price: 940,
    description: 'Ganha +36 BLOCK (+1.3x DEF), compra 1 carta e aplica Enfraquecido!',
    blockGain: 36,
    defScale: 1.3,
    drawCards: 1,
    weakTurns: 1,
  },
];

/**
 * Dynamically builds the Player's Tactical Combat Deck from:
 * - Starter Core (7 cards)
 * - Owned Shop Cards
 * - Equipped Weapon / Armor / Accessory signature cards!
 * - Evolved Skill Tree cards!
 * - Equipped Main & Sub Waifu signature cards!
 */
export function buildPlayerCombatDeck(state: PlayerState, _stats: ComputedCombatStats): CardInstance[] {
  const defs: CombatCardDef[] = [
    STARTER_CARDS[0],
    STARTER_CARDS[0],
    STARTER_CARDS[0],
    STARTER_CARDS[1],
    STARTER_CARDS[1],
    STARTER_CARDS[1],
    STARTER_CARDS[2],
    STARTER_CARDS[3],
    STARTER_CARDS[4],
  ];

  // Add bought shop cards
  for (const cid of state.ownedCards || []) {
    const found = SHOP_CARDS.find((c) => c.id === cid);
    if (found) defs.push(found);
  }

  // Add Equipped Weapon card (2 copies!)
  if (state.equipped.weapon) {
    const wpn = EQUIPMENT_CATALOG.find((e) => e.id === state.equipped.weapon);
    if (wpn) {
      const tierMult =
        wpn.tier === 'MYTHIC' ? 2.6 : wpn.tier === 'LEGENDARY' ? 2.2 : wpn.tier === 'EPIC' ? 1.85 : wpn.tier === 'RARE' ? 1.55 : 1.3;
      const wCard: CombatCardDef = {
        id: `eq_${wpn.id}`,
        name: wpn.name,
        jpName: wpn.jpName,
        type: 'attack',
        rarity: wpn.tier === 'MYTHIC' || wpn.tier === 'LEGENDARY' ? 'LEGENDARY' : wpn.tier === 'EPIC' ? 'EPIC' : 'RARE',
        cost: wpn.tier === 'MYTHIC' ? 2 : 1,
        symbol: '剣',
        source: 'equipment',
        sourceLabel: 'ARMA EQUIPADA',
        description: `Carta da sua arma: ${tierMult}x ATK${wpn.tier === 'MYTHIC' || wpn.tier === 'LEGENDARY' ? ' (Ignora Block!)' : ''}.`,
        atkMult: tierMult,
        pierceBlock: wpn.tier === 'MYTHIC' || wpn.tier === 'LEGENDARY',
      };
      defs.push(wCard, wCard);
    }
  }

  // Add Equipped Armor card (2 copies!)
  if (state.equipped.armor) {
    const arm = EQUIPMENT_CATALOG.find((e) => e.id === state.equipped.armor);
    if (arm) {
      const baseB =
        arm.tier === 'MYTHIC' ? 68 : arm.tier === 'LEGENDARY' ? 52 : arm.tier === 'EPIC' ? 40 : arm.tier === 'RARE' ? 30 : 22;
      const aCard: CombatCardDef = {
        id: `eq_${arm.id}`,
        name: `Muralha: ${arm.name.split(' ')[0]}`,
        jpName: arm.jpName,
        type: 'defense',
        rarity: arm.tier === 'MYTHIC' || arm.tier === 'LEGENDARY' ? 'LEGENDARY' : 'RARE',
        cost: 1,
        symbol: '鎧',
        source: 'equipment',
        sourceLabel: 'ARMADURA',
        description: `Carta da sua armadura: +${baseB} BLOCK (+1.3x DEF)${arm.tier === 'MYTHIC' ? ' + Mantém Escudo!' : ''}.`,
        blockGain: baseB,
        defScale: 1.3,
        keepBlock: arm.tier === 'MYTHIC',
      };
      defs.push(aCard, aCard);
    }
  }

  // Add Equipped Accessory tactical card
  if (state.equipped.accessory) {
    const acc = EQUIPMENT_CATALOG.find((e) => e.id === state.equipped.accessory);
    if (acc) {
      defs.push({
        id: `eq_${acc.id}`,
        name: acc.name,
        jpName: acc.jpName,
        type: 'skill',
        rarity: 'EPIC',
        cost: 0,
        symbol: '飾',
        source: 'equipment',
        sourceLabel: 'ACESSÓRIO',
        description: 'Custo 0⚡! Ganha +1 Energia, compra 2 cartas e aplica Vulnerável (1t)!',
        energyGain: 1,
        drawCards: 2,
        vulnerableTurns: 1,
      });
    }
  }

  // Add Evolved Skill Tree Cards
  const aegisLv = state.skillLevels.sk_aegis || 0;
  if (aegisLv > 0) {
    const blk = 28 + aegisLv * 14;
    defs.push({
      id: 'sk_card_aegis',
      name: `Firewall Aegis Nv.${aegisLv}`,
      jpName: '電脳結界',
      type: 'defense',
      rarity: 'EPIC',
      cost: 1,
      symbol: '盾',
      source: 'skill',
      sourceLabel: `SKILL NV.${aegisLv}`,
      description: `+${blk} BLOCK (+1.4x DEF) e +${aegisLv * 10} Espinhos!`,
      blockGain: blk,
      defScale: 1.4,
      thornsGain: aegisLv * 10,
    });
  }

  const healLv = state.skillLevels.sk_heal || 0;
  if (healLv > 0) {
    const hPct = 0.25 + healLv * 0.09;
    defs.push({
      id: 'sk_card_heal',
      name: `Heal.exe Nv.${healLv}`,
      jpName: '回復プロトコル',
      type: 'heal',
      rarity: 'EPIC',
      cost: 1,
      symbol: '命',
      source: 'skill',
      sourceLabel: `SKILL NV.${healLv}`,
      description: `Restaura ${Math.round(hPct * 100)}% do HP Máximo + compra 1 carta!`,
      healPct: hPct,
      drawCards: 1,
    });
  }

  const breakLv = state.skillLevels.sk_break || 0;
  if (breakLv > 0) {
    const mult = 1.2 + breakLv * 0.28;
    defs.push({
      id: 'sk_card_break',
      name: `Armor Break Nv.${breakLv}`,
      jpName: '装甲破壊',
      type: 'attack',
      rarity: 'EPIC',
      cost: 1,
      symbol: '破',
      source: 'skill',
      sourceLabel: `SKILL NV.${breakLv}`,
      description: `Ignora Block, causa ${mult.toFixed(1)}x ATK e aplica Vulnerável (${breakLv + 1}t)!`,
      atkMult: mult,
      pierceBlock: true,
      vulnerableTurns: breakLv + 1,
    });
  }

  // Add Waifu Signature Cards (Main & Sub!)
  const pushWaifuCard = (wId: string | null, isMain: boolean) => {
    if (!wId) return;
    const w = WAIFU_CATALOG.find((x) => x.id === wId);
    if (!w) return;
    const rScale = w.rarity === 'UR' ? 1.45 : w.rarity === 'SSR' ? 1.25 : w.rarity === 'SR' ? 1.1 : 0.95;
    const base: CombatCardDef = {
      id: `wf_${w.id}_${isMain ? 'm' : 's'}`,
      name: `${w.name.split(' ')[0]}: ${w.ultimateName.split(' ')[0]}`,
      jpName: w.ultimateJp,
      type: 'waifu',
      rarity: w.rarity === 'UR' ? 'LEGENDARY' : w.rarity === 'SSR' ? 'EPIC' : 'RARE',
      cost: w.ultimateType === 'explosion' ? 2 : 1,
      symbol: w.symbol,
      source: 'waifu',
      sourceLabel: isMain ? `WAIFU MAIN [${w.rarity}]` : `WAIFU SUP [${w.rarity}]`,
      description:
        w.ultimateType === 'explosion'
          ? `Carta de ${w.name}: ataque explosivo perfurante que ignora Block!`
          : w.ultimateType === 'heal_strike'
          ? `Carta de ${w.name}: golpe especial + cura 32% HP!`
          : w.ultimateType === 'aegis_time'
          ? `Carta de ${w.name}: alto Escudo + Enfraquecido (2t) + compra 1 carta!`
          : w.ultimateType === 'armor_pierce'
          ? `Carta de ${w.name}: ataque perfurante + Vulnerável (3t)!`
          : w.ultimateType === 'overdrive'
          ? `Carta de ${w.name}: ataque +1⚡ Energia e compra 2 cartas!`
          : `Carta de ${w.name}: golpe perfurante com 50% roubo de vida!`,
      waifuId: w.id,
      ...(w.ultimateType === 'explosion'
        ? { atkMult: Number((2.8 * rScale).toFixed(2)), pierceBlock: true }
        : w.ultimateType === 'heal_strike'
        ? { atkMult: Number((1.7 * rScale).toFixed(2)), healPct: 0.32 }
        : w.ultimateType === 'aegis_time'
        ? { blockGain: Math.round(44 * rScale), defScale: 1.5, weakTurns: 2, drawCards: 1 }
        : w.ultimateType === 'armor_pierce'
        ? { atkMult: Number((2.1 * rScale).toFixed(2)), pierceBlock: true, vulnerableTurns: 3 }
        : w.ultimateType === 'overdrive'
        ? { atkMult: Number((1.8 * rScale).toFixed(2)), energyGain: 1, drawCards: 2 }
        : { atkMult: Number((2.2 * rScale).toFixed(2)), lifestealPct: 0.5, pierceBlock: true }),
    };
    defs.push(base);
  };
  pushWaifuCard(state.equipped.waifuMain, true);
  pushWaifuCard(state.equipped.waifuSub, false);

  return defs.map((d, i) => ({
    ...d,
    uid: `${d.id}_${i}_${Math.random().toString(36).slice(2, 6)}`,
  }));
}
