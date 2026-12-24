# AKIBA://MATRIX — Nihongo Protocol JRPG

> **Jogue online no GitHub Pages:** https://hikarigun.github.io/akiba-matrix-nihongo/

Uma aplicação web JRPG com estética minimalista **Matrix (verde fósforo e preto)** e temática **otaku / Akihabara** para estudar japonês do absoluto zero (Hiragana e Katakana) até o **JLPT N1**, com base massiva 100% offline.

---

## Conteúdo Completo Integrado

- **12.633 Kanjis** — todos os 2.383 kanjis JLPT (N5–N1) + 10.250 kanjis extras do KANJIDIC2 com leituras *On'yomi* / *Kun'yomi*, significados em Português e Inglês, radicais (`kradfile`), traços, palavras compostas e **lousa interativa para praticar desenho**.
- **23.726 palavras no Dicionário Offline** (21.430 com definições em Português + Inglês) e **7.811 palavras JLPT (N5–N1)** com leitura kana, romaji e frases de exemplo com furigana.
- **Todas as Partículas Japonesas** — guia completo em PT-BR (Caso/Estruturais, Tópico/Ênfase, Conjunção, Finais de frase, Limite/Grau e Compostas N3–N1) com armadilhas comuns e exercícios Cloze.
- **526 pontos gramaticais JLPT (N5–N1)**.
- **14.170 frases de exemplo** (14.140 frases reais do Tatoeba com furigana + 30 frases curadas Otaku/Akihabara em PT-BR).
- **226 Kana completos** (Hiragana & Katakana: básicos, dakuten/handakuten, yōon e katakana estendido com mnemônicos e áudio).
- **Tabelas de Conjugação Verbal (12 formas)**, Adjetivos `い`/`な` e **12 Contadores Japoneses (助数詞)**.

## Mecânicas de Jogo & Aprendizado

- **Teste de Nivelamento Adaptativo** no primeiro acesso (`ZERO`, `N5`, `N4`, `N3`, `N2`, `N1`), adaptando setores da campanha, XP inicial e baralho do Anki.
- **Campanha JRPG em 7 Setores de Akihabara** (28 fases + 7 Chefes multi-fase com diálogos Visual Novel e relíquias).
- **7 modos de exercício em batalha**: Múltipla escolha (significado e leitura), Lacuna de Partículas (Cloze), Audição / Listening (`ja-JP` 1.0x e 0.7x), Digitação / Hack de Terminal (Romaji ou Kana IME), Montagem de Frases (ordem SOV) e Decodificação de Kanji.
- **Áudio & Voz**: sintetizador procedural Web Audio (SFX 8-bit/cyber + BGM Matrix chiptune opcional) + Web Speech API (`ja-JP`).
- **Anki Integrado (algoritmo SM-2 real)** com baralhos por categoria, captura automática de erros de batalha, importação de pacotes JLPT e atalhos de teclado (`Espaço`, `1`–`4`).
- **Dicionário Offline** com busca em Kanji, Kana, Romaji, Português, Inglês e **busca de Kanjis por radicais** + decomposição automática dos Kanjis de qualquer palavra.
- **Dojo & Torre Infinita (Endless Survival)**, **Estatísticas com Heatmap de 84 dias**, **24 Conquistas**, **Loja de Akihabara** e **Backup/Restore do save em JSON**.

---

## Rodando Localmente

```bash
npm install
npm run dev
```

Para rebuildar os datasets JSON em `public/data/` a partir das fontes abertas:

```bash
npm run build:data
```

## Créditos e Licenças dos Dados

- **OpenJLPT** (`evanclan/OpenJLPT`) — CC BY-SA 4.0
- **JMdict / KANJIDIC2 / KRADFILE** via `scriptin/jmdict-simplified` (EDRDG) — CC BY-SA 4.0
- **JMdict Português** (`elementare/jmdict_portuguese`) — GPL / EDRDG
- **Tatoeba** — CC BY 2.0 FR
