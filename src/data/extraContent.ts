export interface OnomatopoeiaItem {
  word: string;
  reading: string;
  romaji: string;
  level: 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
  category: 'emoção' | 'estado' | 'ação' | 'som';
  meaningPt: string;
  exampleJa: string;
  examplePt: string;
}

export const ONOMATOPOEIA_LIST: OnomatopoeiaItem[] = [
  { word: 'ドキドキ', reading: 'どきどき', romaji: 'dokidoki', level: 'N4', category: 'emoção', meaningPt: 'Coração batendo forte (nervosismo, paixão, emoção)', exampleJa: 'ボスの前でドキドキしている！', examplePt: 'Meu coração está disparado diante do chefe!' },
  { word: 'ワクワク', reading: 'わくわく', romaji: 'wakuwaku', level: 'N4', category: 'emoção', meaningPt: 'Empolgado, animado, mal podendo esperar', exampleJa: '明日の秋葉原ツアーがワクワクする！', examplePt: 'Estou super empolgado para o tour em Akihabara amanhã!' },
  { word: 'ペラペラ', reading: 'ぺらぺら', romaji: 'perapera', level: 'N4', category: 'estado', meaningPt: 'Fluente em um idioma (falar sem travar)', exampleJa: '彼は日本語がペラペラです。', examplePt: 'Ele é fluente em japonês.' },
  { word: 'ピカピカ', reading: 'ぴかぴか', romaji: 'pikapika', level: 'N4', category: 'estado', meaningPt: 'Brilhando, novinho em folha, reluzente', exampleJa: '新しい装備がピカピカに光っている。', examplePt: 'O novo equipamento está brilhando novinho em folha.' },
  { word: 'ニコニコ', reading: 'にこにこ', romaji: 'nikoniko', level: 'N4', category: 'emoção', meaningPt: 'Sorrindo alegremente e gentilmente', exampleJa: '店員がニコニコしながら迎えてくれた。', examplePt: 'A atendente nos recebeu sorrindo alegremente.' },
  { word: 'イライラ', reading: 'いらいら', romaji: 'iraira', level: 'N3', category: 'emoção', meaningPt: 'Irritado, impaciente, frustrado', exampleJa: 'ネットが遅くてイライラする。', examplePt: 'A internet está lenta e estou ficando irritado.' },
  { word: 'コツコツ', reading: 'こつこつ', romaji: 'kotsukotsu', level: 'N3', category: 'ação', meaningPt: 'Com constância e esforço diário (pouco a pouco)', exampleJa: '毎日コツコツ漢字を勉強している。', examplePt: 'Estudo kanji firmemente pouco a pouco todo dia.' },
  { word: 'ギリギリ', reading: 'ぎりぎり', romaji: 'girigiri', level: 'N3', category: 'estado', meaningPt: 'Por um triz, no último segundo, no limite', exampleJa: '締切にギリギリ間に合った！', examplePt: 'Cheguei no prazo por um triz!' },
  { word: 'ペコペコ', reading: 'ぺこぺこ', romaji: 'pekopeko', level: 'N4', category: 'estado', meaningPt: 'Morrendo de fome (estômago roncando) / reverenciar demais', exampleJa: 'お腹がペコペコだ、ラーメン食べよう！', examplePt: 'Estou morrendo de fome, vamos comer ramen!' },
  { word: 'ヘトヘト', reading: 'へとへと', romaji: 'hetoheto', level: 'N3', category: 'estado', meaningPt: 'Completamente exausto, acabado', exampleJa: '長いダンジョンでヘトヘトになった。', examplePt: 'Fiquei completamente exausto na masmorra longa.' },
  { word: 'スッキリ', reading: 'すっきり', romaji: 'sukkiri', level: 'N3', category: 'emoção', meaningPt: 'Aliviado, mente limpa, sensação refrescante', exampleJa: '難問が解けてスッキリした！', examplePt: 'Resolvi a questão difícil e me senti super aliviado!' },
  { word: 'バッチリ', reading: 'ばっちり', romaji: 'bacchiri', level: 'N3', category: 'estado', meaningPt: 'Perfeito, 100% preparado, na medida certa', exampleJa: 'JLPTの準備はバッチリだ！', examplePt: 'A preparação para o JLPT está perfeita!' },
  { word: 'キラキラ', reading: 'きらきら', romaji: 'kirakira', level: 'N4', category: 'estado', meaningPt: 'Cintilante, reluzente (estrelas, olhos brilhando)', exampleJa: '目がキラキラ輝いている。', examplePt: 'Os olhos estão brilhando cintilantes.' },
  { word: 'ボロボロ', reading: 'ぼろぼろ', romaji: 'boroboro', level: 'N3', category: 'estado', meaningPt: 'Em frangalhos, destruído, desgastado', exampleJa: 'ボスの攻撃で装備がボロボロだ。', examplePt: 'O equipamento está em frangalhos pelos ataques do chefe.' },
  { word: 'ゴロゴロ', reading: 'ごろごろ', romaji: 'gorogoro', level: 'N3', category: 'ação', meaningPt: 'Ficar à toa deitado / trovão roncando / gato ronronando', exampleJa: '日曜日は家でゴロゴロしていた。', examplePt: 'No domingo fiquei deitado à toa em casa.' },
  { word: 'ウロウロ', reading: 'うろうろ', romaji: 'urouro', level: 'N3', category: 'ação', meaningPt: 'Perambular sem rumo, andar de um lado pro outro', exampleJa: '秋葉原を二時間もウロウロした。', examplePt: 'Fiquei perambulando por Akihabara por duas horas.' },
  { word: 'フラフラ', reading: 'ふらふら', romaji: 'furafura', level: 'N3', category: 'estado', meaningPt: 'Tonto, cambaleando de cansaço ou sono', exampleJa: '徹夜して頭がフラフラする。', examplePt: 'Virei a noite e minha cabeça está tonta.' },
  { word: 'モヤモヤ', reading: 'もやもや', romaji: 'moyamoya', level: 'N2', category: 'emoção', meaningPt: 'Sensação nebulosa/incômoda, dúvida sem resposta', exampleJa: '答えがわからなくてモヤモヤする。', examplePt: 'Fico com uma sensação nebulosa por não saber a resposta.' },
  { word: 'ソワソワ', reading: 'そわそわ', romaji: 'sowasowa', level: 'N2', category: 'emoção', meaningPt: 'Inquieto, agitado de ansiedade', exampleJa: '試験結果を待ってソワソワしている。', examplePt: 'Estou inquieto esperando o resultado do exame.' },
  { word: 'グングン', reading: 'ぐんぐん', romaji: 'gungun', level: 'N2', category: 'ação', meaningPt: 'Crescer/subir rapidamente e com vigor', exampleJa: '毎日復習したら実力がグングン伸びた！', examplePt: 'Revisando todo dia, minha habilidade disparou!' },
  { word: 'ズキズキ', reading: 'ずきずき', romaji: 'zukizuki', level: 'N3', category: 'estado', meaningPt: 'Dor latejante (cabeça, dente, ferida)', exampleJa: '頭がズキズキ痛む。', examplePt: 'Minha cabeça está latejando de dor.' },
  { word: 'ビリビリ', reading: 'びりびり', romaji: 'biribiri', level: 'N3', category: 'som', meaningPt: 'Choque elétrico / rasgar papel / vibração intensa', exampleJa: '電撃スキルでビリビリ痺れた！', examplePt: 'Fiquei paralisado com o choque elétrico da skill!' },
  { word: 'ガッカリ', reading: 'がっかり', romaji: 'gakkari', level: 'N4', category: 'emoção', meaningPt: 'Decepcionado, desanimado', exampleJa: 'ガチャを外してガッカリした。', examplePt: 'Fiquei decepcionado por errar o gacha.' },
  { word: 'ビックリ', reading: 'びっくり', romaji: 'bikkuri', level: 'N5', category: 'emoção', meaningPt: 'Surpreso, assustado', exampleJa: '急なボス登場にビックリした！', examplePt: 'Levei um susto com o chefe aparecendo de repente!' },
  { word: 'ハッキリ', reading: 'はっきり', romaji: 'hakkiri', level: 'N4', category: 'estado', meaningPt: 'Claramente, nitidamente, sem rodeios', exampleJa: '意味がハッキリ分かった！', examplePt: 'Entendi o significado com total clareza!' },
  { word: 'ゆっくり', reading: 'ゆっくり', romaji: 'yukkuri', level: 'N5', category: 'ação', meaningPt: 'Devagar, com calma, sem pressa', exampleJa: 'もう少しゆっくり話してください。', examplePt: 'Por favor fale um pouco mais devagar.' },
  { word: 'しっかり', reading: 'しっかり', romaji: 'shikkari', level: 'N4', category: 'estado', meaningPt: 'Firmemente, com solidez, direito', exampleJa: '基礎をしっかり固めよう！', examplePt: 'Vamos consolidar a base firmemente!' },
  { word: 'うっかり', reading: 'うっかり', romaji: 'ukkari', level: 'N3', category: 'ação', meaningPt: 'Sem querer, por descuido/distração', exampleJa: 'うっかりセーブを忘れた！', examplePt: 'Esqueci de salvar sem querer!' },
  { word: 'さっぱり', reading: 'さっぱり', romaji: 'sappari', level: 'N3', category: 'estado', meaningPt: 'Nada (com negativo: さっぱり分からない) / refrescante e leve', exampleJa: '最初はさっぱり分からなかった。', examplePt: 'No começo eu não entendia absolutamente nada.' },
  { word: 'のんびり', reading: 'のんびり', romaji: 'nonbiri', level: 'N3', category: 'ação', meaningPt: 'Relaxar tranquilamente, sem estresse', exampleJa: '温泉でのんびりしたい。', examplePt: 'Quero relaxar tranquilamente num onsen.' },
];

export interface KeigoRow {
  plain: string;
  meaningPt: string;
  sonkeigo: string; // Honorífico (eleva o outro)
  kenjougo: string; // Humilde (abaixa a si mesmo)
  teineigo: string; // Polido padrão
  examTip: string;
}

export const KEIGO_TABLE: KeigoRow[] = [
  { plain: '行く / 来る / いる', meaningPt: 'ir / vir / estar', sonkeigo: 'いらっしゃる / おいでになる', kenjougo: '参る (まいる) / おる', teineigo: '行きます / 来ます / います', examTip: 'Nº1 em questões de Keigo no JLPT N4 e N3! いらっしゃる cobre os 3 verbos.' },
  { plain: '食べる / 飲む', meaningPt: 'comer / beber', sonkeigo: '召し上がる (めしあがる)', kenjougo: 'いただく', teineigo: '食べます / 飲みます', examTip: 'いただく também significa "receber" humilde (いただきます!).' },
  { plain: '言う', meaningPt: 'dizer / falar', sonkeigo: 'おっしゃる', kenjougo: '申す (もうす) / 申し上げる', teineigo: '言います', examTip: 'Apresentação formal: 私は〇〇と申します (Eu me chamo...).' },
  { plain: '見る', meaningPt: 'ver / olhar', sonkeigo: 'ご覧になる (ごらんになる)', kenjougo: '拝見する (はいけんする)', teineigo: '見ます', examTip: '拝見する é obrigatório ao ler e-mails/documentos de superiores.' },
  { plain: 'する', meaningPt: 'fazer', sonkeigo: 'なさる', kenjougo: 'いたす', teineigo: 'します', examTip: 'Forma imperativa polida: どうぞご自由になさってください.' },
  { plain: '知る / 知っている', meaningPt: 'saber / conhecer', sonkeigo: 'ご存じだ (ごぞんじだ)', kenjougo: '存じる / 存じ上げる', teineigo: '知っています', examTip: 'Cuidado! Para pessoas use 存じ上げる; para fatos use 存じる.' },
  { plain: '聞く / 尋ねる', meaningPt: 'ouvir / perguntar / visitar', sonkeigo: 'お聞きになる', kenjougo: '伺う (うかがう) / 拝聴する', teineigo: '聞きます', examTip: '伺う significa TANTO "perguntar" quanto "visitar" (escritório/casa).' },
  { plain: '会う', meaningPt: 'encontrar (alguém)', sonkeigo: 'お会いになる', kenjougo: 'お目にかかる', teineigo: '会います', examTip: 'お目にかかれて光栄です = É uma honra conhecê-lo.' },
  { plain: 'あげる / やる', meaningPt: 'dar (para alguém)', sonkeigo: '—', kenjougo: '差し上げる (さしあげる)', teineigo: 'あげます', examTip: 'Usado quando você dá algo a um superior/cliente.' },
  { plain: 'くれる', meaningPt: 'dar (para mim)', sonkeigo: 'くださる', kenjougo: '—', teineigo: 'くれます', examTip: '教えてくださってありがとうございます (Obrigado por me ensinar).' },
  { plain: 'もらう', meaningPt: 'receber', sonkeigo: '—', kenjougo: 'いただく', teineigo: 'もらいます', examTip: '〜ていただけますか = O senhor poderia gentilmente...?' },
  { plain: '思う', meaningPt: 'pensar / achar', sonkeigo: 'お思いになる', kenjougo: '存じる (ぞんじる)', teineigo: '思います', examTip: 'ありがたく存じます = Sinto-me profundamente grato.' },
];

export interface ExamTrapItem {
  id: string;
  pair: string;
  level: 'N5' | 'N4' | 'N3' | 'N2';
  summary: string;
  leftRule: string;
  rightRule: string;
  leftEx: string;
  rightEx: string;
}

export const JLPT_EXAM_TRAPS: ExamTrapItem[] = [
  {
    id: 'trap_waga',
    pair: 'は vs が',
    level: 'N5',
    summary: 'Tópico conhecido vs Sujeito em foco/informação nova.',
    leftRule: 'は apresenta o tema ("quanto a X...") e cria contraste.',
    rightRule: 'が responde "QUEM/O QUÊ?", marca existência (ある/いる) e 好き/わかる.',
    leftEx: '私は学生です。(Quanto a mim, sou estudante.)',
    rightEx: '誰が来ましたか？田中さんが来ました。(Quem veio? O Tanaka!)',
  },
  {
    id: 'trap_nide',
    pair: 'に vs で (Lugar)',
    level: 'N5',
    summary: 'Existência/Destino estático vs Palco onde a ação acontece.',
    leftRule: 'に com いる, ある, 住む, 行く (onde algo ESTÁ ou para onde VAI).',
    rightRule: 'で com verbos de AÇÃO (食べる, 勉強する, 買う, 遊ぶ).',
    leftEx: '秋葉原に店があります。(Há uma loja em Akihabara.)',
    rightEx: '秋葉原でゲームを買います。(Compro jogos em Akihabara.)',
  },
  {
    id: 'trap_dakeshika',
    pair: 'だけ vs しか',
    level: 'N4',
    summary: '"Apenas" neutro vs "Nada além de" (EXIGE verbo negativo!).',
    leftRule: 'だけ usa verbo afirmativo ou negativo, tom neutro.',
    rightRule: 'しか OBRIGA verbo na negativa (ない/ません) e enfatiza escassez.',
    leftEx: '百円だけあります。(Tenho apenas 100 ienes.)',
    rightEx: '百円しかありません。(Só tenho 100 ienes — que pouco!)',
  },
  {
    id: 'trap_tameyou',
    pair: 'ために vs ように',
    level: 'N4',
    summary: 'Propósito sob seu controle vs Objetivo não-volitivo/potencial.',
    leftRule: 'ために usa verbo volitivo/direto (行くために, 買うために).',
    rightRule: 'ように usa verbo potencial ou negativo (話せるように, 忘れないように).',
    leftEx: '日本へ行くために貯金する。(Junto dinheiro para ir ao Japão.)',
    rightEx: '日本語が話せるように練習する。(Pratico para conseguir falar japonês.)',
  },
  {
    id: 'trap_mademadeni',
    pair: 'まで vs までに',
    level: 'N4',
    summary: 'Ação contínua ATÉ um ponto vs Prazo-limite (deadline) de ação pontual.',
    leftRule: 'まで = ficar fazendo algo continuamente até aquela hora.',
    rightRule: 'までに = entregar/terminar/chegar ANTES daquele prazo.',
    leftEx: '五時まで待っています。(Vou ficar esperando até as 5h.)',
    rightEx: '五時までに帰ってください。(Volte até/antes das 5h.)',
  },
  {
    id: 'trap_nodenoni',
    pair: 'ので vs のに',
    level: 'N4',
    summary: 'Causa natural ("porque/já que") vs Contraste frustrado ("apesar de").',
    leftRule: 'ので conecta causa e efeito lógico de forma polida.',
    rightRule: 'のに expressa decepção ou surpresa ("apesar de X, aconteceu Y!").',
    leftEx: '雨なので家にいます。(Como está chovendo, fico em casa.)',
    rightEx: '勉強したのに落ちた！(Apesar de ter estudado, reprovei!)',
  },
  {
    id: 'trap_agereku',
    pair: 'あげる vs くれる vs もらう',
    level: 'N4',
    summary: 'Direção do favor: EU dou / ALGUÉM me dá / EU recebo.',
    leftRule: 'あげる = dar para fora (eu→outro). くれる = outro→eu (ou meu grupo).',
    rightRule: 'もらう = eu sou o sujeito e RECEBO de alguém (pessoa に もらう).',
    leftEx: '友達が私に本をくれた。(Meu amigo me deu um livro.)',
    rightEx: '私は友達に本をもらった。(Eu recebi um livro do meu amigo.)',
  },
  {
    id: 'trap_souda',
    pair: 'そうだ (Aparência) vs そうだ (Boato)',
    level: 'N4',
    summary: 'A forma do verbo antes de そうだ muda totalmente o sentido!',
    leftRule: 'Radical-ます / raiz adj + そうだ = "Parece que..." (visual).',
    rightRule: 'Forma simples completa (dic./た/い) + そうだ = "Ouvi dizer que...".',
    leftEx: 'このラーメンはおいしそうだ！(Esse ramen parece delicioso!)',
    rightEx: 'このラーメンはおいしいそうだ。(Ouvi dizer que esse ramen é delicioso.)',
  },
  {
    id: 'trap_gorogurai',
    pair: 'ごろ vs ぐらい (くらい)',
    level: 'N5',
    summary: 'Ponto aproximado no relógio/calendário vs Duração/quantidade aproximada.',
    leftRule: 'ごろ só funciona com PONTOS no tempo (三時ごろ = por volta das 3h).',
    rightRule: 'ぐらい funciona com DURAÇÃO e quantidades (三時間ぐらい = cerca de 3 horas).',
    leftEx: '七時ごろ起きます。(Acordo por volta das 7h.)',
    rightEx: '七時間ぐらい寝ます。(Durmo cerca de 7 horas.)',
  },
  {
    id: 'trap_kakawarazu',
    pair: 'にかかわらず vs にもかかわらず',
    level: 'N2',
    summary: 'Um único も muda "independente de" para "apesar de"!',
    leftRule: 'にかかわらず = sem importar / independentemente de.',
    rightRule: 'にもかかわらず = apesar de / não obstante (versão formal de のに).',
    leftEx: '天気にかかわらず開催します。(Realizaremos independente do clima.)',
    rightEx: '大雨にもかかわらず大勢来た。(Apesar da chuva forte, veio muita gente.)',
  },
];
