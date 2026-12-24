export interface ConjugationRow {
  form: string;
  jpName: string;
  usage: string;
  godanEx: string; // 書く (kaku)
  ichidanEx: string; // 食べる (taberu)
  suruEx: string; // する
  kuruEx: string; // 来る (kuru)
}

export const VERB_CONJUGATIONS: ConjugationRow[] = [
  { form: 'Dicionário (Presente/Futuro Informal)', jpName: '辞書形', usage: 'Fala casual, antes de ことができる / 前に', godanEx: '書く (かく)', ichidanEx: '食べる (たべる)', suruEx: 'する', kuruEx: '来る (くる)' },
  { form: 'Forma Polida (Masu)', jpName: 'ます形', usage: 'Fala educada no dia a dia', godanEx: '書きます', ichidanEx: '食べます', suruEx: 'します', kuruEx: '来ます (きます)' },
  { form: 'Negativa Informal (Nai)', jpName: 'ない形', usage: 'Não fazer / なければなりません (ter que)', godanEx: '書かない', ichidanEx: '食べない', suruEx: 'しない', kuruEx: '来ない (こない)' },
  { form: 'Passado Informal (Ta)', jpName: 'た形', usage: 'Ação concluída / 〜たことがある (já fez)', godanEx: '書いた', ichidanEx: '食べた', suruEx: 'した', kuruEx: '来た (きた)' },
  { form: 'Forma Te (Conectiva)', jpName: 'て形', usage: 'Conectar ações, pedidos (〜てください), contínuo (〜ている)', godanEx: '書いて', ichidanEx: '食べて', suruEx: 'して', kuruEx: '来て (きて)' },
  { form: 'Potencial (Poder / Conseguir)', jpName: '可能形', usage: 'Expressar capacidade ("consigo fazer")', godanEx: '書ける', ichidanEx: '食べられる', suruEx: 'できる', kuruEx: '来られる (こられる)' },
  { form: 'Volicional (Vamos! / Pretendo)', jpName: '意向形', usage: 'Convite casual ("vamos!"), intenção (〜と思う)', godanEx: '書こう', ichidanEx: '食べよう', suruEx: 'しよう', kuruEx: '来よう (こよう)' },
  { form: 'Imperativa (Ordem direta)', jpName: '命令形', usage: 'Ordens fortes, anime, torcida, placas', godanEx: '書け！', ichidanEx: '食べろ！', suruEx: 'しろ！', kuruEx: '来い！(こい)' },
  { form: 'Condicional Ba (Se...)', jpName: 'ば形', usage: 'Condição geral/hipotética ("se fizer X...")', godanEx: '書けば', ichidanEx: '食べれば', suruEx: 'すれば', kuruEx: '来れば (くれば)' },
  { form: 'Passiva (Ser feito)', jpName: '受身形', usage: 'Voz passiva ou passiva de incômodo', godanEx: '書かれる', ichidanEx: '食べられる', suruEx: 'される', kuruEx: '来られる (こられる)' },
  { form: 'Causativa (Fazer/Deixar fazer)', jpName: '使役形', usage: 'Obrigar ou permitir que alguém faça algo', godanEx: '書かせる', ichidanEx: '食べさせる', suruEx: 'させる', kuruEx: '来させる (こさせる)' },
  { form: 'Causativa-Passiva (Ser forçado)', jpName: '使役受身', usage: 'Ser obrigado a fazer algo contra a vontade', godanEx: '書かされる', ichidanEx: '食べさせられる', suruEx: 'させられる', kuruEx: '来させられる' },
];

export interface AdjectiveRule {
  type: string;
  sample: string;
  meaning: string;
  present: string;
  negative: string;
  past: string;
  pastNeg: string;
  teForm: string;
  adverb: string;
}

export const ADJECTIVE_RULES: AdjectiveRule[] = [
  {
    type: 'Adjetivo -い (Regular)',
    sample: '高い (たかい)',
    meaning: 'alto / caro',
    present: '高いです',
    negative: '高くないです',
    past: '高かったです',
    pastNeg: '高くなかったです',
    teForm: '高くて',
    adverb: '高く',
  },
  {
    type: 'Adjetivo -い (Exceção いい)',
    sample: 'いい / 良い (よい)',
    meaning: 'bom',
    present: 'いいです',
    negative: 'よくないです',
    past: 'よかったです',
    pastNeg: 'よくなかったです',
    teForm: 'よくて',
    adverb: 'よく',
  },
  {
    type: 'Adjetivo -な',
    sample: '静か (しずか)',
    meaning: 'silencioso / calmo',
    present: '静かです (静かな+N)',
    negative: '静かじゃないです',
    past: '静かでした',
    pastNeg: '静かじゃなかったです',
    teForm: '静かで',
    adverb: '静かに',
  },
];

export interface CounterItem {
  counter: string;
  reading: string;
  use: string;
  numbers: string[]; // 1 to 10
  question: string;
}

export const JAPANESE_COUNTERS: CounterItem[] = [
  {
    counter: 'つ',
    reading: 'tsu',
    use: 'Objetos genéricos (1 a 10), conceitos abstratos, idade infantil',
    numbers: ['1: ひとつ', '2: ふたつ', '3: みっつ', '4: よっつ', '5: いつつ', '6: むっつ', '7: ななつ', '8: やっつ', '9: ここのつ', '10: とお'],
    question: 'いくつ',
  },
  {
    counter: '人',
    reading: 'nin / ri',
    use: 'Pessoas (1 e 2 são exceções obrigatórias!)',
    numbers: ['1: ひとり ★', '2: ふたり ★', '3: さんにん', '4: よにん ★', '5: ごにん', '6: ろくにん', '7: しちにん/ななにん', '8: はちにん', '9: きゅうにん', '10: じゅうにん'],
    question: 'なんにん',
  },
  {
    counter: '本',
    reading: 'hon / bon / pon',
    use: 'Objetos longos e cilíndricos (canetas, garrafas, árvores, mangás em rolo, espadas)',
    numbers: ['1: いっぽん ★', '2: にほん', '3: さんぼん ★', '4: よんほん', '5: ごほん', '6: ろっぽん ★', '7: ななほん', '8: はっぽん ★', '9: きゅうほん', '10: じゅっぽん ★'],
    question: 'なんぼん',
  },
  {
    counter: '枚',
    reading: 'mai',
    use: 'Objetos finos e planos (papéis, ingressos, cartas, pratos, camisetas, CDs)',
    numbers: ['1: いちまい', '2: にまい', '3: さんまい', '4: よんまい', '5: ごまい', '6: ろくまい', '7: ななまい', '8: はちまい', '9: きゅうまい', '10: じゅうまい'],
    question: 'なんまい',
  },
  {
    counter: '匹',
    reading: 'hiki / biki / piki',
    use: 'Animais pequenos (gatos, cachorros, peixes, insetos, pokémons pequenos)',
    numbers: ['1: いっぴき ★', '2: にひき', '3: さんびき ★', '4: よんひき', '5: ごひき', '6: ろっぴき ★', '7: ななひき', '8: はっぴき ★', '9: きゅうひき', '10: じゅっぴき ★'],
    question: 'なんびき',
  },
  {
    counter: '冊',
    reading: 'satsu',
    use: 'Livros, mangás, cadernos, revistas, volumes de light novel',
    numbers: ['1: いっさつ ★', '2: にさつ', '3: さんさつ', '4: よんさつ', '5: ごさつ', '6: ろくさつ', '7: ななさつ', '8: はっさつ ★', '9: きゅうさつ', '10: じゅっさつ ★'],
    question: 'なんさつ',
  },
  {
    counter: '台',
    reading: 'dai',
    use: 'Máquinas, consoles, PCs, carros, bicicletas, robôs/mechas',
    numbers: ['1: いちだい', '2: にだい', '3: さんだい', '4: よんだい', '5: ごだい', '6: ろくだい', '7: ななだい', '8: はちだい', '9: きゅうだい', '10: じゅうだい'],
    question: 'なんだい',
  },
  {
    counter: '杯',
    reading: 'hai / bai / pai',
    use: 'Copos, xícaras, tigelas de ramen/arroz',
    numbers: ['1: いっぱい ★', '2: にはい', '3: さんばい ★', '4: よんはい', '5: ごはい', '6: ろっぱい ★', '7: ななはい', '8: はっぱい ★', '9: きゅうはい', '10: じゅっぱい ★'],
    question: 'なんばい',
  },
  {
    counter: '個',
    reading: 'ko',
    use: 'Objetos pequenos/redondos/compactos (maçãs, doces, itens de inventário, dados)',
    numbers: ['1: いっこ ★', '2: にこ', '3: さんこ', '4: よんこ', '5: ごこ', '6: ろっこ ★', '7: ななこ', '8: はっこ ★', '9: きゅうこ', '10: じゅっこ ★'],
    question: 'なんこ',
  },
  {
    counter: '回',
    reading: 'kai',
    use: 'Vezes / ocorrências / turnos / ataques',
    numbers: ['1: いっかい ★', '2: にかい', '3: さんかい', '4: よんかい', '5: ごかい', '6: ろっかい ★', '7: ななかい', '8: はっかい ★', '9: きゅうかい', '10: じゅっかい ★'],
    question: 'なんかい',
  },
  {
    counter: '階',
    reading: 'kai / gai',
    use: 'Andares de prédios (ex: os 10 andares do Radio Kaikan em Akihabara!)',
    numbers: ['1: いっかい ★', '2: にかい', '3: さんがい ★', '4: よんかい', '5: ごかい', '6: ろっかい ★', '7: ななかい', '8: はっかい ★', '9: きゅうかい', '10: じゅっかい ★'],
    question: 'なんがい',
  },
  {
    counter: '日',
    reading: 'ka / nichi',
    use: 'Dias do mês e duração de dias (1 a 10 são super irregulares!)',
    numbers: ['1: ついたち ★', '2: ふつか ★', '3: みっか ★', '4: よっか ★', '5: いつか ★', '6: むいか ★', '7: なのか ★', '8: ようか ★', '9: ここのか ★', '10: とおか ★'],
    question: 'なんにち',
  },
];
