export interface PlacementQuestion {
  id: string;
  tier: 'kana' | 'particles' | 'n5' | 'n4' | 'n3' | 'n2n1';
  tierLabel: string;
  prompt: string;
  jpMain: string;
  audioText?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  // === TIER 1: KANA (3 questões) ===
  {
    id: 'pt_k1',
    tier: 'kana',
    tierLabel: 'CAMADA 01 // HIRAGANA',
    prompt: 'Qual é a leitura correta desta palavra em Hiragana?',
    jpMain: 'さくら',
    audioText: 'さくら',
    options: ['sakura', 'samura', 'chikura', 'makura'],
    correctIndex: 0,
    explanation: 'さ (sa) + く (ku) + ら (ra) = sakura (flor de cerejeira).',
  },
  {
    id: 'pt_k2',
    tier: 'kana',
    tierLabel: 'CAMADA 01 // KATAKANA',
    prompt: 'Qual palavra está escrita neste letreiro de Akihabara em Katakana?',
    jpMain: 'アニメ',
    audioText: 'アニメ',
    options: ['anime', 'arume', 'aniso', 'amime'],
    correctIndex: 0,
    explanation: 'ア (a) + ニ (ni) + メ (me) = anime!',
  },
  {
    id: 'pt_k3',
    tier: 'kana',
    tierLabel: 'CAMADA 01 // KANA COMPLETO',
    prompt: 'Como se lê esta palavra com tenten e combinação?',
    jpMain: 'べんきょう',
    audioText: 'べんきょう',
    options: ['benkyou', 'henkyou', 'penkyuu', 'benkiyo'],
    correctIndex: 0,
    explanation: 'べ (be) + ん (n) + きょ (kyo) + う (u) = benkyou (estudo).',
  },

  // === TIER 2: PARTÍCULAS (2 questões) ===
  {
    id: 'pt_p1',
    tier: 'particles',
    tierLabel: 'CAMADA 02 // PARTÍCULAS BASE',
    prompt: 'Complete a partícula correta: "Eu como ramen."',
    jpMain: 'わたしは ラーメン [ ？ ] たべます。',
    audioText: 'わたしはラーメンをたべます',
    options: ['を', 'に', 'で', 'へ'],
    correctIndex: 0,
    explanation: 'を (wo/o) marca o objeto direto do verbo transitivo 食べます (comer).',
  },
  {
    id: 'pt_p2',
    tier: 'particles',
    tierLabel: 'CAMADA 02 // PARTÍCULAS LOCAL',
    prompt: 'Complete: "Estudo japonês na biblioteca."',
    jpMain: 'としょかん [ ？ ] にほんごを べんきょうします。',
    audioText: 'としょかんでにほんごをべんきょうします',
    options: ['で', 'に', 'を', 'の'],
    correctIndex: 0,
    explanation: 'で marca o local onde uma ação dinâmica (estudar) acontece.',
  },

  // === TIER 3: JLPT N5 (2 questões) ===
  {
    id: 'pt_n5_1',
    tier: 'n5',
    tierLabel: 'CAMADA 03 // JLPT N5 KANJI',
    prompt: 'Qual a leitura e o significado de 毎日?',
    jpMain: '毎日',
    audioText: 'まいにち',
    options: ['まいにち — todos os dias', 'まいしゅう — toda semana', 'あした — amanhã', 'きのう — ontem'],
    correctIndex: 0,
    explanation: '毎 (cada/todo) + 日 (dia) = まいにち (todos os dias).',
  },
  {
    id: 'pt_n5_2',
    tier: 'n5',
    tierLabel: 'CAMADA 03 // JLPT N5 FRASE',
    prompt: 'O que significa a frase abaixo?',
    jpMain: '新しい本を買いました。',
    audioText: 'あたらしいほんをかいました',
    options: ['Comprei um livro novo.', 'Li um livro antigo.', 'Vendi um livro grande.', 'Quero um livro caro.'],
    correctIndex: 0,
    explanation: '新しい (novo) + 本 (livro) + を買いました (comprei).',
  },

  // === TIER 4: JLPT N4 (2 questões) ===
  {
    id: 'pt_n4_1',
    tier: 'n4',
    tierLabel: 'CAMADA 04 // JLPT N4 PARTÍCULA & GRAMÁTICA',
    prompt: 'Escolha a partícula correta: "Só tenho 100 ienes."',
    jpMain: '百円 [ ？ ] ありません。',
    audioText: 'ひゃくえんしかありません',
    options: ['しか', 'だけ', 'ばかり', 'ほど'],
    correctIndex: 0,
    explanation: 'しか exige verbo negativo (ありません) e enfatiza "nada além de / só 100 ienes".',
  },
  {
    id: 'pt_n4_2',
    tier: 'n4',
    tierLabel: 'CAMADA 04 // JLPT N4 VOCAB & KANJI',
    prompt: 'Qual o significado de 経験 (けいけん)?',
    jpMain: '経験',
    audioText: 'けいけん',
    options: ['experiência', 'economia', 'promessa', 'explicação'],
    correctIndex: 0,
    explanation: '経験 (けいけん) significa experiência — inclusive XP em RPG é 経験値 (けいけんち)!',
  },

  // === TIER 5: JLPT N3 (2 questões) ===
  {
    id: 'pt_n3_1',
    tier: 'n3',
    tierLabel: 'CAMADA 05 // JLPT N3 PARTÍCULA COMPOSTA',
    prompt: 'Complete: "A opinião varia dependendo da pessoa."',
    jpMain: '人 [ ？ ] 意見が違います。',
    audioText: 'ひとによっていけんがちがいます',
    options: ['によって', 'について', 'にとって', 'として'],
    correctIndex: 0,
    explanation: 'によって indica variação ("dependendo de cada pessoa").',
  },
  {
    id: 'pt_n3_2',
    tier: 'n3',
    tierLabel: 'CAMADA 05 // JLPT N3 KANJI & LEITURA',
    prompt: 'Qual a leitura e o significado de 表現?',
    jpMain: '表現',
    audioText: 'ひょうげん',
    options: ['ひょうげん — expressão / representação', 'ひょうか — avaliação', 'げんじつ — realidade', 'ひょうじ — exibição'],
    correctIndex: 0,
    explanation: '表現 (ひょうげん) significa expressão / manifestação.',
  },

  // === TIER 6: JLPT N2 / N1 (2 questões) ===
  {
    id: 'pt_n2_1',
    tier: 'n2n1',
    tierLabel: 'CAMADA 06 // JLPT N2 FORMAL',
    prompt: 'Complete: "Independentemente da idade, qualquer pessoa pode participar."',
    jpMain: '年齢 [ ？ ] 誰でも参加できます。',
    audioText: 'ねんれいにかかわらずだれでもさんかできます',
    options: ['にかかわらず', 'にもかかわらず', 'に限って', 'に伴って'],
    correctIndex: 0,
    explanation: 'にかかわらず significa "independentemente de"; にもかかわらず significa "apesar de".',
  },
  {
    id: 'pt_n1_1',
    tier: 'n2n1',
    tierLabel: 'CAMADA 06 // JLPT N1 ELITE',
    prompt: 'Qual o significado de 把握 (はあく)?',
    jpMain: '状況を正確に把握する。',
    audioText: 'じょうきょうをせいかくにはあくする',
    options: ['compreender / apreender com precisão', 'ignorar deliberadamente', 'exagerar / distorcer', 'adiar indefinidamente'],
    correctIndex: 0,
    explanation: '把握 (はあく) é um verbo/substantivo N1 que significa compreender plenamente / dominar uma situação.',
  },
];
