# Plano: Estudo por Perícopes (Bíblia Matos Soares)

> Documento de continuidade. Se a conversa com o Claude for limpa (`/clear`), comece por:
> **"Leia PLANO-ESTUDO.md e continue da próxima fase pendente."**

Última atualização: 2026-12-08 (Fase 6: Evangelhos e Atos prontos; Fase 6b planejada: resto do NT. Ver §3)

---

## 1. Objetivo

Acrescentar ao PWA (`docs/`) uma camada de **estudo por perícope**:

- divisão do texto em perícopes, com título;
- usos litúrgicos (Lecionário Romano);
- os **quatro sentidos** da Escritura (CIC 115–118);
- roteiro de **Lectio Divina**;
- âncoras por versículo: parágrafos do **CIC**, síntese dos **Padres** (Catena Aurea) e nota exegética.

Amostra visual aprovada como modelo: https://claude.ai/artifact/1VKTJ8dVdazJJ1ygJY1T5q
(Mt 5,1-12 · Mc 10,46-52 · Lc 15,11-32)

Uso pessoal, não comercial.

---

## 2. Decisões já tomadas (não rediscutir)

| Decisão | Motivo |
|---|---|
| **O texto bíblico nunca passa pela IA.** O JSON de estudo guarda só referências; o app junta com `docs/data/books/*.json`. | Fidelidade de 100% ao Matos Soares |
| **Fatos vêm de scripts; a IA só redige ou resume.** CIC = índice de citações; Padres = texto da Catena; liturgia = tabela do Lecionário. | Nunca inventar parágrafo do CIC nem frase de Padre |
| Perícope usa `ini: {c, v}` e `fim: {c, v}` (pode cruzar capítulos). Âncoras indexadas por `"c:v"`. | Ex.: Mc 8,39 = Mc 9,1 moderno |
| Cada bloco tem **origem**: `fonte` · `tabela` · `indice` · `ia+fonte` · `ia`. Notas geradas pela IA levam `origem: "ia"`. | Separar fato de reflexão |
| Cada perícope tem `revisado: false` até a revisão teológica humana. | Controle de qualidade |
| Um arquivo por perícope ou por livro, carregado sob demanda. | PWA leve |
| Vizinhança (perícope anterior/próxima) é calculada pelo app, não gravada. | Evita inconsistência |
| **Geração no Claude Pro** (dentro do Claude Code), um livro por vez. API Batch só se o usuário decidir depois (~US$ 100–120 para a Bíblia inteira com Opus 5.5). | O usuário tem Claude Pro, sem créditos de API |
| NotebookLM: não serve para gerar o conteúdo; pode ajudar a conferir fontes. | Sem API para gerar em massa, sem JSON garantido |
| Catena local usada **sem licença**, por decisão do usuário (uso pessoal). | Ver §6 |
| **CIC e usos litúrgicos ficam para o FINAL** (decisão de 2026-11-20). Até lá: `cic: []` e `liturgia.usos: []`. O validador recusa `cic` preenchido. | Priorizar os 4 sentidos, a Lectio e os Padres |
| Cada síntese patrística aponta o trecho exato da Catena (`"catena": "1:4–8#15"`). O validador confere se o autor confere com o trecho. | Atribuição verificável |
| **Aba Hoje** (2026-11-29): nova aba com as leituras do dia e uma Lectio que une todas as leituras. O **Início fica como está**. | Separar "ler" (Início) de "rezar com a liturgia" (Hoje) |
| Barra inferior: **Início · Hoje · Bíblia · Salvos · Planos**. **Buscar vira lupa na barra superior** (ao lado de Ajustes), escondida dentro do leitor. | Busca é ação (topo); Salvos é lugar (barra) |
| Leituras do dia vêm da **Liturgia Diária API** (só as **referências**). O texto exibido é sempre o **Matos Soares**, convertido para a numeração da Vulgata. | O texto da CNBB tem direitos; fidelidade ao Matos Soares |
| Lectio do dia em duas camadas: **montada por script** (todo dia, sem IA) e, quando existir, **escrita com IA** para domingos e solenidades, que substitui a montada. | Cobertura total já; qualidade extra onde rende mais |
| A aba Hoje é um **roteiro**: uma linha por leitura, que abre o estudo já existente. Nada do estudo é duplicado. | Evitar poluição |
| Protótipo aprovado: https://claude.ai/artifact/KUMPvbYvdZtW4EjtbrPmuf (fileira 4 = decisão final; fileiras 1–3 = histórico). | Referência visual para implementar |

---

## 3. Fases

Legenda: ✅ feito · 🔄 em andamento · ⏳ pendente

### Fase 0: Análise e amostra ✅
- Viabilidade, schema, estimativa de tokens e protótipo visual (link acima).

### Fase 1: Fontes determinísticas (scripts, sem IA)

| # | Tarefa | Status | Saída |
|---|---|---|---|
| 1.1 | **Catena Aurea** → JSON na numeração do Matos Soares | ✅ | `scripts/build-catena.mjs` → `docs/data/catena/{MAT,MRK,LUK,JHN}.json` |
| 1.2 | **Índice de citações bíblicas do CIC** → `{ "MRK 10:47": [2616, ...] }` | ⏸ adiado para o fim | `scripts/build-cic.mjs` → `docs/data/cic-index.json` |
| 1.3 | **Lecionário Romano** (domingos A/B/C, solenidades, dias de semana) → tabela | ⏸ adiado para o fim | `docs/data/lecionario.json` |
| 1.4 | **Mapa de versificação** Vulgata ↔ moderna (para cruzar CIC e Lecionário) | ✅ (etapa 5.1) | Evangelhos prontos dentro de `build-catena.mjs`; falta extrair para um módulo comum e cobrir Salmos e o AT. **Vai ser feita como etapa 5.1** |
| 1.5 | **Validador**: schema, cobertura contínua, atribuição à Catena, ausência de texto bíblico (falta: CIC no índice) | ✅ | `node scripts/estudo.mjs check` |

### Fase 2: Piloto de Marcos (IA no Claude Pro) 🔄

| # | Tarefa | Status |
|---|---|---|
| 2.1 | Divisão de Marcos: **75 perícopes em 8 seções** | ✅ `scripts/pericopes/MRK.txt` → `docs/data/estudo/MRK/index.json` |
| 2.2 | Gerar por perícope: quatro sentidos, Lectio, tema central, sínteses dos Padres e notas | ✅ **75/75** — Marcos completo, todas validadas (`check`). Sínteses dos Padres conferidas com o texto integral da Catena |
| 2.3 | Rodar o validador | ✅ a cada lote |
| 2.4 | Revisão teológica pelo usuário (`revisado: true`) | ⏳ |
| 2.5 | Medir o consumo do limite do Pro por perícope e decidir o ritmo | ✅ superada: o ritmo foi decidido na prática e a Fase 4 gerou a Bíblia inteira (1828 perícopes) |

Estimativa: 2–4 dias de calendário na geração; 5–8 h de revisão.

#### Fluxo para gerar cada perícope (seguir à risca)
1. `node scripts/estudo.mjs status MRK` → mostra a próxima perícope pendente.
2. `node scripts/estudo.mjs contexto MRK <c>.<v>` → imprime o texto Matos Soares e todos os trechos da Catena com o identificador `[faixa#n]`.
3. Escrever `docs/data/estudo/MRK/<c>.<v>.json` no schema da §4, usando **só** trechos impressos no passo 2 para os Padres (com `"catena": "faixa#n"`). Sentidos: ~100–160 palavras cada. Meditatio: 3 perguntas. Notas: `{texto, origem: "ia"}` ou `null`.
4. `node scripts/estudo.mjs check MRK` precisa terminar em "tudo certo".
5. Atualizar o contador da tarefa 2.2 neste arquivo.

Se mudar a divisão em `scripts/pericopes/MRK.txt`, rode `node scripts/estudo.mjs index MRK`.

### Fase 3: Integração no PWA ✅ (feita em 2026-11-20, testada no navegador)
- `docs/js/study.js` (dados), `studyView` e `periHeadHtml` em `docs/js/app.js`, estilos "Estudo por perícopes" no fim de `docs/css/app.css`.
- `docs/sw.js`: VERSION 1.3.0, cache `estudo-1` (stale-while-revalidate para `data/estudo/`).
- `docs/data/estudo/livros.json` lista os livros com estudo (gerado por `estudo.mjs index`).
- Perícope ainda sem arquivo mostra "em preparação".
- Pendente para depois: Evangelho do domingo na tela inicial (depende do Lecionário, fase 1.3).

Itens originais desta fase:
- Rota `#/estudo/{LIVRO}.{c}.{v}` com abas: Texto · 4 Sentidos · Lectio Divina · Padres & CIC.
- Título da perícope e botão "Estudar" dentro do leitor.
- Tela inicial: Evangelho do domingo → perícope com a Lectio.
- Service worker: guardar em cache os arquivos de estudo só quando forem abertos.
- Corrigir o bug do protótipo: âncoras em perícopes que cruzam capítulos.

### Fase 4: Expansão ✅ (Bíblia inteira: 1828 perícopes)
Ordem: Evangelhos ✅ → resto do Novo Testamento em lotes (curtos e mais lidos primeiro) → Salmos → demais livros do AT.
Lotes do NT (contagens estimadas; o número real sai ao criar cada `scripts/pericopes/{ID}.txt`):
- **Lote 1** (curtas e muito lidas, ~60): Filipenses PHP (~8) · Efésios EPH (~10) · Colossenses COL (~8) · 1 Tessalonicenses 1TH (~7) · Tiago JAS (~8) · 1 Pedro 1PE (~9) · 1 João 1JN (~10) — ✅ 66 perícopes
- **Lote 2** (curtíssimas, ~15): Filémon PHM · 2 João 2JN · 3 João 3JN · Judas JUD · 2 Tessalonicenses 2TH · Tito TIT · 2 Pedro 2PE — ✅ 18 perícopes
- **Lote 3** (médias, ~20): Gálatas GAL · 1 Timóteo 1TI · 2 Timóteo 2TI — ✅ 27 perícopes
- **Lote 4** (grandes, ~150): Romanos ROM · 1 Coríntios 1CO · Hebreus HEB · 2 Coríntios 2CO · Apocalipse REV · Atos ACT — ✅ 142 perícopes
Regra: commit + push ao fechar cada livro do lote.
Progresso: Marcos ✅ 75 · Mateus ✅ 107 · Lucas ✅ 78 · João ✅ 48. **Os quatro Evangelhos estão completos: 308 perícopes.**
Lote 1: Filipenses ✅ 10 · Efésios ✅ 12 · Colossenses ✅ 8 · 1 Tessalonicenses ✅ 8 · Tiago ✅ 9 · 1 Pedro ✅ 9 · 1 João ✅ 10. **Lote 1 concluído: 66 perícopes.**
Lote 2: Filémon ✅ 2 · 2 João ✅ 1 · 3 João ✅ 1 · Judas ✅ 2 · 2 Tessalonicenses ✅ 4 · Tito ✅ 3 · 2 Pedro ✅ 5. **Lote 2 concluído: 18 perícopes.**
Lote 3: Gálatas ✅ 11 · 1 Timóteo ✅ 10 · 2 Timóteo ✅ 6. **Lote 3 concluído: 27 perícopes.**
Lote 4: Romanos ✅ 30 · 1 Coríntios ✅ 26 · Hebreus ✅ 17 · 2 Coríntios ✅ 16 · Apocalipse ✅ 22 · Atos ✅ 31. **Lote 4 concluído: 142 perícopes.**
**Novo Testamento completo: 27 livros, 561 perícopes** (Evangelhos 308 + Lote 1 66 + Lote 2 18 + Lote 3 27 + Lote 4 142). AT em andamento: Lotes 5 a 10 ✅ (521 perícopes).

**Antigo Testamento em lotes** (aprovado em 2026-11-21; contagens estimadas). Regra: ao fechar cada lote, atualizar este .md + commit + push.
**Granularidade (decidido em 2026-11-21):** uma perícope por episódio (em geral um capítulo ou menos), com o conteúdo desenvolvido por inteiro, sem agrupar capítulos para render mais. Só leis, listas, genealogias e descrições técnicas (ex.: santuário) podem ficar em blocos de cerca de um capítulo. Os Lotes 7 a 9 foram feitos em blocos grossos e foram revistos por episódio em 2026-11-22. Em Provérbios, as coleções de sentenças ficam uma perícope por capítulo.
- **Lote 5** Salmos PSA: um salmo por perícope; Sl 118 (Vulgata) dividido nas 22 estrofes — ✅ **171 perícopes** em 5 seções (Livros I–V do Saltério)
- **Lote 6** Narrativas curtas — ✅ Rute RUT 4 · Tobias TOB 13 · Judite JDT 10 · Ester EST 13 (acréscimos gregos da Vulgata, 10,4–16,24, em seção própria). **40 perícopes**
- **Lote 7** Profetas menores — ✅ revisto por episódio: Oseias HOS 15 · Joel JOE 4 · Amós AMO 9 · Abdias OBA 1 · Jonas JON 4 · Miqueias MIC 7 · Naum NAH 3 · Habacuc HAB 3 · Sofonias ZEP 3 · Ageu HAG 2 · Zacarias ZEC 14 · Malaquias MAL 4. **69 perícopes** (Joel e Malaquias seguem a Vulgata: 3 e 4 capítulos)
- **Lote 8** Sapienciais curtos — ✅ revisto por episódio: Sabedoria WIS 19 · Eclesiastes ECC 12 · Cântico SNG 9 · Provérbios PRO 31 (um capítulo por perícope). **71 perícopes**
- **Lote 9** Profetas maiores I — ✅ revisto por episódio: Isaías ISA 64 · Lamentações LAM 5 · Baruc BAR 7 (cap. 6 = Carta de Jeremias; só o poema da Sabedoria 3,9–4,4 fica em bloco) · Daniel DAN 17 (Dn 3,24-90, 13 e 14 da Vulgata incluídos; 10 e 11 separados; 14 dividido em Bel e o dragão). **93 perícopes**
- **Lote 10** Origens: Gênesis GEN · Êxodo EXO — ✅ refeito por episódio (a primeira versão, de 61 perícopes em blocos grossos, foi substituída): GEN 74 · EXO 56 = **130 perícopes**
- **Lote 11** Profetas maiores II: Jeremias JER · Ezequiel EZE — ✅ por episódio: JER 64 · EZE 51 = **115 perícopes**
- **Lote 12** Sapienciais longos: Jó JOB · Eclesiástico SIR — ✅ por episódio: JOB 37 · SIR 102 = **139 perícopes**
- **Lote 13** História I: Josué JOS · Juízes JDG · 1 Samuel 1SA · 2 Samuel 2SA — ✅ por episódio: JOS 27 · JDG 30 · 1SA 36 · 2SA 30 = **123 perícopes**
- **Lote 14** História II: 1 Reis 1KI · 2 Reis 2KI · 1 Macabeus 1MA · 2 Macabeus 2MA — ✅ por episódio: 1KI 29 · 2KI 30 · 1MA 29 · 2MA 22 = **110 perícopes**
- **Lote 15** Lei: Levítico LEV · Números NUM · Deuteronômio DEU — ✅ por episódio (leis e listas em blocos de cerca de um capítulo): LEV 29 · NUM 36 · DEU 35 = **100 perícopes**
- **Lote 16** Crônicas e retorno — ✅ por episódio (genealogias e listas em blocos): 1CH 28 · 2CH 33 · EZR 10 · NEH 13 = **84 perícopes**. **AT completo.**
No AT também não há Catena: `padres: []`. Salmos seguem a numeração da Vulgata (o título do salmo é o v. 1).

Fluxo fora dos Evangelhos: criar `scripts/pericopes/{ID}.txt` → `index {ID}` → escrever o conteúdo num módulo `{ID}.mjs` (array de `{k, tema, literal, alegorico, moral, anagogico, lectio, perguntas, oratio, foco:[texto, ref], notas:{"c:v": texto}}`) → `node scripts/gen-estudo.mjs {ID} <caminho>/{ID}.mjs` (o módulo fica no scratchpad; o gerador preenche id/título/seção/ref/ini/fim do índice, `padres: []`, `cic: []`, `origem: "ia"`) → `check {ID}`. Nas notas, não citar números do CIC (fica para a fase 1.2). `estudo.mjs` agora tira as abreviaturas de `docs/data/index.json`.
Fora dos Evangelhos não há Catena. **Decisão:** nesses livros, `padres` fica `[]`; as âncoras levam só `nota` (IA) quando houver algo útil.

### Fase 5: Aba Hoje / Leitura do dia ✅ (feita em 2026-11-29; Lectio escrita do ano B completa)

Protótipo: https://claude.ai/artifact/KUMPvbYvdZtW4EjtbrPmuf (telas "Aba Hoje" e "Início como está + lupa no topo" na fileira 4; "1ª leitura: 2 perícopes" e as duas Lectios na fileira 2).
Pedir **uma etapa por vez**: "Faça a etapa 5.N do PLANO-ESTUDO.md". Ao concluir cada etapa: marcar ✅ aqui, `VERSION` do `docs/sw.js` +1 quando mexer no app, commit + push.

| # | Etapa | Status |
|---|---|---|
| 5.0 | **Pendências rápidas.** (a) Commit da correção já feita no disco: Sl 79,16 "a lua dextra" → "a tua dextra" (`docs/data/books/PSA.json`, lista `ERRATA` em `scripts/build-data.mjs`, `DATA_VERSION` 2 no `sw.js`). (b) `build-data.mjs` faz `rm(docs/data)` inteiro e apagaria `estudo/` e `catena/`: restringir a `docs/data/books` e `index.json`. | ✅ (a `ERRATA` agora é aplicada de fato na geração e falha se não casar) |
| 5.1 | **Mapa de versificação moderna → Vulgata** (é a fase 1.4). Módulo único usado pelo app e pelos scripts (ex.: `docs/js/versification.js`). Fonte candidata: `vul.vrs` de [ubsicap/versification_json](https://github.com/ubsicap/versification_json) (MIT; o projeto vizinho `catechism-cross-reference` já usa o `org.vrs` dele). Tirar o mapa dos Evangelhos de dentro do `build-catena.mjs`. Testes: Is 64,2-7 → 64,3-8; Is 63,19b → 64,1; Sl 80 → 79 (mesmos versículos); Jo 6,51b → 6,52; Mt 5,4↔5,5; Jl 3 / Ml 4. | ✅ `docs/js/versification.js` (`toMS`, `rangeToMS` com "a"/"b") + `docs/data/versificacao.json` (480 regras) gerado por `scripts/build-versification.mjs` a partir de `scripts/vendor/{vul,org}.vrs`. Conferido na API: AT protocanônico = hebraico; **Dn 3/13/14, Eclesiástico e Br 6 já vêm na numeração da Vulgata** (identidade); Tobias e Judite pelo alinhamento Douay-Rheims × Brenton (`scripts/align-deutero.mjs`); "Est 4,17" com letras = Est 14,1-19. `build-catena.mjs` usa o módulo (a Catena de Mt 5,4/5,5 ficou no lugar certo). Testes em `node scripts/check.mjs` |
| 5.2 | **Leituras do dia: API + referências.** Cliente da Liturgia Diária API v2 (`https://liturgia.up.railway.app/v2/?dia=&mes=&ano=`), timeout de 8 s, cache por data no `localStorage`, sem conexão = estado "Sem conexão". Parser de referência litúrgica adaptado de `lerReferencia()` do projeto `liturgia-do-dia` (`js/catenaService.js`), estendido a **todos os livros** (siglas CNBB de `liturgia-do-dia/js/utils/books.js`): aceita "ou", "16b", "63,16-17.19; 64,2-7", "(mais longo)", lixo e espaços (lista em `liturgia-do-dia/spec.md` §5.1). Saída: faixas na numeração do Matos Soares e as perícopes que elas tocam. **Regras de exibição** (abaixo da tabela). | ✅ `docs/js/daily.js`: `day(data)` (API, 8 s, cache `hoje:v1:AAAA-MM-DD`, 60 dias, hoje expira em 6 h; erros `offline`/`sem-liturgia`), `parseLiturgicalRef`, `versesOf`, `fmtFaixas`, `pericopesOf`, `refrainVerse`. Formatos extra vistos na API: cânticos "Sl Lc 1", "Sl 9B"/"9A(9)"/"113b", "Sl (71/70)", "Sl 70(71); 12(13)", "(R. 11b)" (usado como versículo do refrão), "1a-2-3ab", " e ", "2Samuel", "Fm 7-20", "mais breve 10, 42-45" (sem livro). Varredura de ~1200 leituras reais: 0 não lidas. Refrão achado no Matos Soares em ~50% dos salmos (o resto mostra só a referência). As leituras `extras` (Vigília Pascal) ainda não entram |
| 5.3 | **Barras.** Lupa no topo (ao lado de Ajustes; escondida no leitor), Buscar sai da barra inferior, Hoje entra: Início · Hoje · Bíblia · Salvos · Planos. Rota `#/hoje`. Atalho `/` continua abrindo a busca. | ✅ ícone da aba Hoje = sol (`i-sun`), como no protótipo |
| 5.4 | **Tela Hoje.** Seletor de data (‹ dia ›, "Voltar para hoje", data na URL `#/hoje/AAAA-MM-DD`); dia litúrgico + cor; cartão da Lectio do dia; **Palavra do dia** (foco da Contemplatio da perícope do Evangelho) com Ouvir/Copiar/Compartilhar (reaproveitar o código do Versículo do dia); lista das leituras (tipo, referência litúrgica, tema da perícope); estados carregando / sem conexão. | ✅ `todayView` em `app.js` (estilos "Aba Hoje" no fim do `app.css`). Tema de cada leitura = perícope com mais versículos dela (`D.mainPericope`). Título da Lectio = `tema_central` do Evangelho. Testada no navegador (29/11 e 30/11/2026; data sem dados → mensagem) |
| 5.5 | **Leitura no contexto do dia.** Abrir a perícope a partir do Hoje: versículos do dia destacados, contexto fora da leitura em cinza e trechos longos recolhidos ("v. 1–14 · mostrar"), versículo parcial marcado; seletor quando a leitura toca 2+ perícopes; abas Texto · 4 Sentidos · Padres & CIC (**sem a aba Lectio** neste contexto); navegação inferior entre as leituras do dia. | ✅ rota `#/hoje/AAAA-MM-DD/leitura/N?p=k&aba=…` (`dayReadingView`); abre na perícope principal; trechos fora da leitura com 4+ versículos recolhidos; leitura sem estudo mostra só os versículos. `sensesHtml`/`fathersHtml`/`bindAnchorToggles` agora servem também ao `studyView`. Testada no navegador |
| 5.6 | **Lectio montada (opção 1).** Fluxo guiado em tela cheia, barra de progresso: Lectio = **uma leitura por tela** (Evangelho por último) → Meditatio = pergunta do Evangelho em destaque + uma de cada outra leitura → Oratio = refrão do salmo (versículo do Matos Soares) + `oratio_guia` do Evangelho → Contemplatio = `contemplatio_foco` do Evangelho. Tudo tirado dos JSON de estudo; nenhum texto novo. | ✅ rota `#/hoje/AAAA-MM-DD/lectio?s=N` (`lectioView`, `lectioPlan`); uma forma por leitura (a primeira); "…" nos saltos; sem refrão achado, mostra a referência do salmo. Testada no navegador |
| 5.7 | **Diário.** Campo "O que tocou o meu coração hoje" na Contemplatio; salvo por data no `localStorage`, em Salvos › Diário (nova aba) e no backup; seção "Minhas Lectios" (3 últimas + "Ver todas") na tela Hoje; estado "Lectio de hoje feita". | ✅ `state.diary` em `store.js` (`"AAAA-MM-DD": { text, ref, titulo, done, t }`), salvo ao digitar e ao sair; "Concluir" marca `done`. Testado no navegador |
| 5.8 | **Lectio escrita (opção 2), domingos e solenidades.** Formato `docs/data/lectio/{chave}.json` (tema, fio, 3 perguntas, oração, 2 focos literais do Matos Soares, propósito). | ✅ **Ano B completo: 63 Lectios** (1º dom. do Advento 2026 → Cristo Rei 2027: todos os domingos, o Tríduo e as solenidades). Chave = título da API normalizado + ciclo nos domingos e em Corpus Christi, Sagrado Coração e Vigília Pascal (`D.lectioKey`); sem arquivo com ciclo, `D.writtenLectio` tenta a chave sem ele, e por isso as solenidades de leituras fixas (Páscoa, Pentecostes, Epifania, Assunção, Todos os Santos, Pedro e Paulo, São José, Anunciação, Aparecida, Natal etc.) ficam **sem** o ciclo e valem para todo ano. Fluxo: `node scripts/lectio.mjs lista AAAA-MM-DD AAAA-MM-DD` (o que falta) → `contexto AAAA-MM-DD` → escrever o JSON → `check`. **Fora:** Vigília Pascal (a API não traz o Evangelho nem as leituras extras). Ano C (Advento 2027 em diante) fica para depois; os 14º, 20º e 32º domingos B não ocorrem em 2027 (cedem a Pedro e Paulo, Assunção e Todos os Santos) |
| 5.9 | **Acabamento.** Ajuste "Abrir o app em: Início / Hoje"; decidir se o Versículo do dia do Início continua (hoje: continua, e serve de reserva offline); modo escuro das telas novas; teste no celular. | ✅ `settings.startTab` (Ajustes › Leitura › "Abrir o app em"; só vale ao abrir sem endereço). O Versículo do dia do Início **continua** (reserva offline). Modo escuro conferido no navegador (Hoje, leitura, Lectio). Testado em janela estreita no Chrome; **falta o teste num celular de verdade (usuário)** |

**Regras de exibição das leituras do dia** (decididas em 2026-11-29; valem para as etapas 5.2, 5.5 e 5.6):
- Da API usa-se **só a referência**. O texto da CNBB que a API devolve é descartado; o texto exibido é sempre o Matos Soares, na numeração da Vulgata.
- **Lectio montada:** mostra só os versículos da leitura, na ordem; onde a leitura salta versículos, aparece "…".
- **Tela da leitura:** mostra a perícope inteira, com os versículos do dia destacados e o resto em cinza (trechos longos recolhidos), porque o estudo é sobre a perícope.
- **Meio versículo** ("16b", "2b"): não se corta o texto. Mostra-se o versículo inteiro, marcado "(parte)".
- **Numeração divergente:** o mapa da 5.1 resolve; em caso ambíguo, inclui-se o versículo vizinho inteiro, nunca um pedaço.
- **Introduções do Lecionário** ("Naquele tempo, disse Jesus…", "Irmãos:") não aparecem: o texto começa como está na Bíblia.
- **Refrão do salmo:** o refrão da API (texto da CNBB, às vezes de fora do salmo) não é exibido. Usa-se o versículo do Matos Soares que corresponde a ele (ex.: Sl 79,4); se não houver correspondente, mostra-se só a referência.

Depois da Fase 5: fase 1.2 (CIC, provavelmente usando `catechism-cross-reference/etl/output/catechism_by_chapter.json`, que já liga parágrafos do CIC a capítulos e versículos; só cobre citações no corpo do texto, não nas notas de rodapé) e 1.3 (o campo `usos` pode ser preenchido a partir da mesma API, em vez de uma tabela do Lecionário).

### Fase 6: Contexto histórico e curiosidades: Evangelhos 🔄 (aprovada em 2026-12-07; 6.0–6.10 feitas, falta a 6.11)

Esboço aprovado: https://claude.ai/artifact/T65zZY8uABasRhx4hCDkNy (painel + 3 exemplos reais: Mc 5,1-20 · Mc 6,14-29 · Mc 10,46-52).
Escopo: **só os 4 Evangelhos (308 perícopes)**, nesta ordem: Marcos 75 → Mateus 107 → Lucas 78 → João 48. Resto do NT e AT ficam para depois.
Pedir **uma etapa por vez**: "Faça a etapa 6.N do PLANO-ESTUDO.md". Ao concluir: marcar ✅ aqui, commit + push.

**Decisões (não rediscutir):**
| Decisão | Motivo |
|---|---|
| Fontes: **Theographic Bible Metadata** (pessoas, lugares, eventos e datas por versículo; traz o texto do **Easton**, 1897) · **OpenBible.info Geocoding** (identificação moderna + coordenadas) · **Josefo**, *Antiguidades Judaicas* e *Guerra Judaica* (trad. Whiston, Project Gutenberg). Haydock e Catholic Encyclopedia: fase posterior. | Públicas e verificáveis; nada vem da memória da IA |
| Arquivo **separado**: `docs/data/contexto/{ID}/{c}.{v}.json`, carregado sob demanda. Não mexe nos JSON de estudo. | Gerar e revisar de forma independente |
| Cada item tem `origem`: `fonte` (copiado) · `calculo` (feito pelo script: distâncias, datas) · `ia+fonte` (tradução ou resumo da IA, **com o trecho original** em `original`). Não existe `origem: "ia"` pura nesta aba. | O validador confere cada fato |
| `original` precisa ser **substring exata** do texto da fonte (verbete do Easton ou parágrafo de Josefo). | Impede citação inventada |
| Datas do Theographic são estimativas: sempre "c."; se a fonte diverge entre evento e versículos, mostrar a margem. | Honestidade |
| Curiosidades: **0 a 4 por perícope**, nunca forçadas. Perícope sem nada → a aba mostra só o que houver; sem dado nenhum, a aba some. | Evitar enchimento |
| Nomes em português: tabela `scripts/contexto-nomes.json` (inglês → forma do Matos Soares), revisável. | Theographic está em inglês |
| `docs/` é público (GitHub Pages): os JSON derivados seguem a **CC BY-SA 4.0** (Theographic) e os créditos aparecem na aba e no README. | Exigência das licenças |
| Downloads brutos em `scripts/vendor/contexto/` **fora do git** (`.gitignore`); o script fixa a versão (commit SHA / n.º do Gutenberg). | Os JSON do Theographic são grandes |

| # | Etapa | Status |
|---|---|---|
| 6.0 | **Pendência rápida:** errata Mc 5,20 "lhe linha feito" → "tinha" (lista `ERRATA` do `build-data.mjs`, `DATA_VERSION` +1 no `sw.js`). | ✅ |
| 6.1 | **Baixar e fixar as fontes.** `scripts/build-contexto.mjs fetch`: Theographic (`json/` do repositório `robertrouse/theographic-bible-metadata`), OpenBible (`data/ancient.jsonl` de `openbibleinfo/Bible-Geocoding-Data`), Josefo (Gutenberg, *Antiguidades* n.º 2848 e *Guerra Judaica*). Grava a versão de cada um. | ✅ (Theographic `4886c5a`, OpenBible `7eb18a5`, Gutenberg 2848 e 2850 = *Guerra*) |
| 6.2 | **Base por perícope, sem IA.** `build-contexto.mjs base MRK`: para cada perícope, versos convertidos para o Matos Soares com `docs/js/versification.js` (Mc 8,39 = 9,1 moderno; Jo 6,51b; Mt 5,4↔5,5; Mt 17) → pessoas, lugares (+ OpenBible), eventos com data, verbete Easton de cada um. Saída intermediária em `scripts/contexto-base/{ID}.json` (fora de `docs/`). Inclui a tabela de nomes (6.2b). | ✅ `base MRK|MAT|LUK|JHN` (308 perícopes); `contexto-base/` fica fora do git (regerável). Tabela com 257 nomes, lista = variantes de grafia; restam ~20 avisos que são marcações do Theographic sem nome no Matos Soares (ex.: Mc 2,14 "Mateus" = Levi) |
| 6.3 | **Índice de Josefo.** Partir *Antiguidades* e *Guerra* em parágrafos (`Ant 18.5.2`, `Guerra 2.9.2`) → `scripts/contexto-base/josefo.json`. Busca por palavra-chave (Herod, Pilate, Caiaphas, Annas, Archelaus, Quirinius, Machaerus, Pharisees, Sadducees, Essenes, Samaritans, Temple, Capernaum…). | ✅ `build-contexto.mjs josefo`: Antiguidades 1406 parágrafos (20 livros) · Guerra 646 (7). Notas de rodapé de Whiston descartadas; números soltos no texto ("Herod, 15 who") são chamadas de nota e ficam no `original`. Grafias de Whiston nas chaves: Ananus (Anás), Cyrenius, Macherus, Essens, Capharnaum, Cesarea, Lights (Dedicação) |
| 6.4 | **Comando de geração.** `node scripts/estudo.mjs contexto-hist MRK 5.1` imprime a base da perícope, os verbetes Easton cortados e os parágrafos candidatos de Josefo com identificador. A IA só usa o que está impresso. | ✅ Imprime texto MS, Quando (eventos + ano dos versículos), paralelos MS pelos eventos (`ms:MAT 14:3`), Onde (Theographic + OpenBible + Easton), Quem (Easton; sem Jesus/Deus/Espírito), até 5 parágrafos de Josefo (recortes exatos em volta das chaves quando passam de 1200 caracteres). Variáveis: `MAX` (Easton, 600), `JMAX`, `JOS`. ~10–14 KB por perícope |
| 6.5 | **Validador.** `estudo.mjs check-contexto {ID}`: schema; todo item com `fonte`; `original` é substring exata da fonte citada; coordenadas e datas iguais às da base; versos dentro da perícope; sem texto bíblico copiado além de citações curtas. | ✅ `check-contexto [ID]` e `status-contexto [ID]`. Confere: evento e ano; coordenadas e `ident` iguais ao OpenBible; distância em km (haversine, 0,1 km) com exatamente duas fontes `openbible:`; `original` substring exata (Easton limpo, Josefo, `ms:`); fontes existentes; versos na perícope; 12+ palavras seguidas do Matos Soares = cópia; 0–4 curiosidades; sem `origem: "ia"`. Testado com um arquivo cheio de erros |
| 6.6 | **Aba Contexto no app.** Quarta aba em `studyView` e em `dayReadingView` (Texto · 4 Sentidos · Padres & CIC · Contexto): Quando (data ou linha do tempo) · Onde (mini-mapa SVG feito com as coordenadas, sem imagem externa) · Quem · Curiosidades (etiqueta de origem + "Ver original") · Fontes. Cache `contexto-1` no `sw.js`, `VERSION` +1, modo escuro, créditos no README. Testar no navegador com os 3 exemplos do esboço. | ✅ `ST.contexto()` em `study.js`; `contextoHtml` e `ctxMapHtml` em `app.js` (aba só aparece se o arquivo existir); cache `contexto-1`; `VERSION` 1.19.0, app 1.9.0; créditos no README. Testado no Chrome: estudo e Hoje (30º dom. B), claro e noturno, perícope sem arquivo volta para Texto |
| 6.7 | **Marcos (piloto, 75).** Fluxo: `contexto-hist` → escrever `docs/data/contexto/MRK/{c}.{v}.json` → `check-contexto MRK`. Começar pelos 3 do esboço. Medir o consumo do Pro por perícope. Commit + push ao fechar. | ✅ 75/75 — 11 lotes de 4–9 perícopes. Da entrada em Jerusalém (11,1) em diante `quando` é null: o Theographic não dá ano aos eventos da Semana Santa. |
| 6.8 | **Mateus (107).** Atenção às divergências de versificação (5,4↔5,5; cap. 17). | ✅ 107/107 — 12 lotes; a partir de Mt 13 com `ctx-gen.mjs` (especificação curta) e `CURTO=1`. Da entrada em Jerusalém (21,1) em diante `quando` é null. |
| 6.9 | **Lucas (78).** | ✅ 78/78 — 15 lotes, modo completo (texto + paralelos + Easton + Josefo). Da entrada em Jerusalém (19,28) em diante `quando` é null. |
| 6.10 | **João (48).** Jo 6: MS = moderno + 1 a partir de 6,52. | ✅ 48/48 — 10 lotes, modo completo. Festa dos Tabernáculos, Dedicação e Semana Santa sem ano no Theographic: `quando` null de Jo 7 em diante (exceto Jo 8–11, que têm evento datado). Nos discursos (Jo 14–17) as curiosidades são poucas (2–4), sem enchimento. Errata Jo 12,29 "linha" → "tinha" (DATA_VERSION 4). Jo 19,17 cita Josefo, Ant 18.3.3 (Testimonium), mantido por decisão do usuário. |
| 6.11 | **Revisão** pelo usuário (`revisado: true`) e decisão sobre ampliar para o resto do NT/AT e incluir Haydock e Catholic Encyclopedia. | ⏳ |
| 6.12 | **Atos (36), piloto da ampliação.** `OSIS` e o filtro do OpenBible com `Acts`; ~190 nomes novos em `contexto-nomes.json`; Josefo com chaves de Atos (Agripa, Félix, Festo, Teudas, Judas Galileu, o egípcio, sicários, fome sob Cláudio…) e `PREFER` para os parágrafos certos; `CTX_BOOKS` com `ACT`; `VERSION` 1.20.0, app 1.10.0. | ✅ 36/36 — 11 lotes, modo completo (texto bíblico lido só quando citado). O Theographic data os eventos de Atos (30–57), mas os versículos de outro modo (33–62): a nota de `quando` mostra os dois. Avisos restantes da tabela de nomes: Trogílio (o Matos Soares não o tem em 20,15), Cis (no MS é "Quis"). Consumo: 74% → 99% do `/usage` (~0,7% por perícope, numa conversa só, que foi crescendo). |

### Fase 6b: Contexto do resto do Novo Testamento (epístolas e Apocalipse) ⏳ (decidida em 2026-12-08)

Escopo: **223 perícopes** em 21 livros (Rm 30 · 1Cor 26 · 2Cor 16 · Gl 11 · Ef 12 · Fl 10 · Cl 8 · 1Ts 8 · 2Ts 4 · 1Tm 10 · 2Tm 6 · Tt 3 · Fm 2 · Hb 17 · Tg 9 · 1Pd 9 · 2Pd 5 · 1Jo 10 · 2Jo 1 · 3Jo 1 · Jd 2 · Ap 23). Mesmo schema, mesmo validador, mesmas regras da Fase 6.

**Regras para gastar menos** (aprendidas em Atos):
1. **Uma conversa nova a cada 2–3 lotes** (`/clear` e o prompt de retomada abaixo). O que mais custou em Atos foi a conversa longa sendo relida a cada passo.
2. **Ler a base com `bash scripts/ctx-show.sh LIVRO c.v c.v …`**: omite o texto bíblico (`TXT=1` mostra), Deus/Jesus/Espírito, linhas repetidas do OpenBible e os verbetes do Easton já vistos no livro. Para citar o Matos Soares, ler só o versículo: `node -e "console.log(require('./docs/data/books/ROM.json')[c-1][v-1])"`.
3. **Escrever com `node scripts/ctx-gen.mjs LIVRO spec.json`** (spec curta; ver o cabeçalho do script) e distâncias com `node scripts/ctx-dist.mjs "A|B"` (friendly_id do OpenBible).
4. **Perícope sem conteúdo não ganha arquivo.** Epístolas têm poucos lugares, pessoas e eventos: só criar o JSON quando houver pelo menos 2 itens de verdade (pessoa com verbete, lugar com coordenada, curiosidade com fonte). Sem arquivo, a aba Contexto simplesmente não aparece. Anotar as puladas na linha do livro.
5. **Nada de enchimento**: 0–4 curiosidades; frase que não aponta para trecho impresso não entra (regra da Fase 6).

| # | Etapa | Status |
|---|---|---|
| 6b.0 | **Preparo (uma conversa).** Em `build-contexto.mjs`: `OSIS` com os 21 livros (conferir os nomes no `verses.json` do Theographic: `Rom`, `1Cor`, `2Cor`, `Gal`, `Eph`, `Phil`, `Col`, `1Thess`, `2Thess`, `1Tim`, `2Tim`, `Titus`, `Phlm`, `Heb`, `Jas`, `1Pet`, `2Pet`, `1John`, `2John`, `3John`, `Jude`, `Rev`) e o filtro do OpenBible gerado a partir de `OSIS` (hoje é uma regex fixa). `base` de cada livro → completar `contexto-nomes.json` com os nomes que faltarem (conferir a grafia no Matos Soares). Josefo: chaves novas só se servirem (ex.: Nero, Laodicea, Smyrna, Pergamus, Colosse, Galatia, Crete, Illyricum). `CTX_BOOKS` em `study.js` e a lista padrão do `check-contexto` com os 21 livros. `VERSION` +1. Commit + push. | ✅ `OSIS` com os 22 livros e `OSIS_RE` gerada dele; base dos 22 livros (223 perícopes); ~110 nomes novos em `contexto-nomes.json` com as grafias do MS (Cencris, Prisca, Sosipatro, Staquis, Caio, Onesífero, Smirna, Egito, Cefas como variantes). Josefo: Laodicea, Pergamus, Galatia, Corinth, Philippi, Spain, Dalmatia, Melchisedec, Balaam, Corah, Rahab, Jephtha, Gideon, Samson, Enoch (Philadelphia e Nicopolis ficaram de fora: em Josefo são outras cidades; Smyrna só nas notas). Erratas 2Cor 2,13 "Mecedónia" e 1Pd 1,1 "Bilínia" (também no estudo de 1Pd 1,1); `DATA_VERSION` 5, `VERSION` 1.21.0, app 1.11.0. Avisos restantes: Theographic marca "Israel" como Jacó (Rm 9, 2Cor 3, Ap 2 e 7) e João em Ap 21,2 (o MS não traz o nome). |
| 6b.1 | **Romanos (30)**, 4–5 lotes. | ✅ 12/30 com arquivo, 2 lotes (feita na mesma conversa da 6b.0). Fontes principais: verbetes do Easton das pessoas de Rm 16 e o verbete "Romans, Epistle to the" (lugar e data da carta, Febe portadora, Igreja de judeus e gentios). Puladas (sem pessoa, lugar nem fonte própria; Josefo só por palavra genérica): 1,18 · 2,1 · 2,17 · 3,1 · 3,21 · 5,1 · 6,1 · 6,15 · 7,1 · 7,7 · 8,1 · 8,18 · 8,31 · 12,1 · 12,9 · 13,1 · 13,8 · 14,1. Dica para as próximas: os verbetes "X, Epistle to" do Easton (`easton:Corinthians, First Epistle to the` etc.) dão lugar, data e ocasião de cada carta. |
| 6b.2 | **1 Coríntios (26)**, 4 lotes. | ✅ 8/26 com arquivo, 1 lote. Fontes: verbete "Corinthians, First Epistle to the" (escrita em Éfeso, c. 57; como Paulo soube das divisões), Corinth, Ephesus (teatro e lutas com feras, 15,32), Maranatha, pessoas de 1,10-16 e 16,10-19; Cefas com o nome do MS. Distância Éfeso–Corinto 391,4 km. Puladas (sem pessoa, lugar nem fonte própria): 1,18 · 2,1 · 5,1 · 6,1 · 6,12 · 7,1 · 7,25 · 8,1 · 10,1 (só Moisés) · 10,14 · 11,2 · 11,17 · 12,1 · 12,12 · 13,1 · 14,1 · 14,26 · 15,35 (só Adão). Atenção: o Easton "Stephanas" diz que 1Cor foi escrita em Filipos, contra o verbete da carta (Éfeso); não usado. |
| 6b.3 | **2 Coríntios (16) + Gálatas (11)**, 4 lotes. | ✅ 2Cor 8/16 e Gl 6/11, 2 lotes. Fontes: verbetes das duas cartas (2Cor escrita em Filipos, c. 58, levada por Tito; Gl no inverno de 57-58 em Corinto; Gl 2,1-10 = At 15), Titus, Aretas (Damasco tomada em 37), Troas, Silas (Silvano), Antioch, Cilicia, Galatia, Sinai, Hagar. Gl 3,15 com o evento "Sojourn in Canaan and Egypt" (os 430 anos de 3,17). Puladas 2Cor: 3,1 (Israel/Moisés só) · 4,1 · 5,1 · 5,11 · 6,1 · 10,1 · 12,1 · 12,11 (só Tito). Puladas Gl: 3,1 (só Abraão) · 4,1 · 5,1 · 5,16 · 6,1. O evento "Paul Writes Galatians" não tem ano: Gl 1,1 sem quando. |
| 6b.4 | **Efésios (12) + Filipenses (10) + Colossenses (8) + Filêmon (2)**, 4–5 lotes. | ✅ Ef 3/12, Fl 6/10, Cl 3/8 e Fm 2/2, 1 lote. Fontes: verbetes das quatro cartas (Ef escrita em Roma na primeira prisão, c. 62; Fl no fim de 61 ou começo de 62, levada por Epafrodito; Cl contra o falso ensino; Fm, a única carta particular conservada), Tychicus (portador de Ef, Cl e Fm), Ephesus, Philippi (Crenides, "Roma em miniatura"), Praetorium (Fl 1,13), Colossae, Laodicea, "Laodicea, Epistle from" (= Efésios), Hierapolis, Onesimus e os companheiros de prisão (Aristarco, Marcos, Lucas, Demas, Epafras). Distância Laodiceia–Hierápolis 10,2 km. Nomes do MS: Tíquico (a base traz Tíquito, grafia de Atos) e Marcos (base: João Marcos). Puladas Ef: 1,15 · 2,1 · 2,11 · 3,14 · 4,1 · 4,17 · 5,1 · 5,21 · 6,1. Puladas Fl: 1,27 · 2,5 · 2,12 · 3,17. Puladas Cl: 1,15 (só Paulo) · 2,6 · 3,1 · 3,12 · 3,18. Ninfas (Cl 4,15) não está marcado no Theographic. Possível errata no MS, Fl 4,15 "quando partida Macedônia" (= parti da); não corrigida. |
| 6b.5 | **1–2 Tessalonicenses (12) + 1–2 Timóteo (16) + Tito (3)**, 4–5 lotes. | ✅ 1Ts 3/8, 2Ts 2/4, 1Tm 3/10, 2Tm 3/6 e Tt 2/3, 1 lote. Fontes: verbetes das cartas (1Ts, a primeira de todas, em Corinto, fim de 52, na volta de Timóteo; 2Ts poucos meses depois, contra a ideia de que "o dia de Cristo" estava às portas; 1Tm na Macedônia, entre as duas prisões, c. 66-67; 2Tm de Roma, na segunda prisão, levada por Tíquico; Tt irmã de 1Tm, visita a Creta depois da libertação), Thessalonica (politarcas, nome da cidade), Philippi 1, Athens, Man of sin (só a primeira frase), Crete (Epimênides, "cem cidades"), Nicopolis (a do Epiro), as pessoas de 2Tm 1 e 4 e de Tt 3. Distâncias: Filipos–Tessalonica 120,1 km, Atenas–Tessalonica 304,0, Éfeso–Roma 1338,9, Icónio–Listra 33,0, Mileto–Éfeso 45,7. Nomes do MS: Silvano, Loide, Pôncio Pilatos, Marcos, Tíquico, Prisca, Trófimo, Trôade (a base traz Tróade). Puladas 1Ts: 2,13 (só Judeia e Satanás) · 4,1 (só Macedônia) · 4,13 · 5,1 · 5,12. Puladas 2Ts: 2,13 · 3,6 (só Paulo). Puladas 1Tm: 2,1 (só Adão e Eva) · 3,1 · 3,14 · 4,6 · 5,1 · 5,17 · 6,3. Puladas 2Tm: 2,1 (só Davi) · 2,14 (Himeneu sem verbete no Easton; só Fileto) · 4,1. Pulada Tt: 2,1. Avisos: Himeneu, Ártemas, Lino e Eubulo não têm verbete no Easton; o Easton "Titus" diz que Tito foi "mandado" à Dalmácia em missão, o "Dalmatia" diz que foi "por motivo desconhecido" (nenhum dos dois usado); o "Titus, Epistle to" diz que Tt foi escrita de Nicópolis, mas em Tt 3,12 Paulo ainda vai para lá (não usado); o "Philetus" chama a heresia de gnóstica "dos nicolaítas" (não usado). Versificação: no MS, Demas e Tessalonica estão em 2Tm 4,9 (a base marca 4,10). Possíveis erratas no MS, não corrigidas: 2Tm 1,16 "Onesífero" (4,19 traz Onesíforo) e 2Tm 4,21 "Pudente. Lino" (ponto no lugar de vírgula). |
| 6b.6 | **Hebreus (17) + Tiago (9)**, 4 lotes. | ✅ Hb 8/17 e Tg 3/9, 1 lote. Fontes: verbetes das duas cartas (Hb: autoria discutida, o Easton conclui por Paulo; para judeus convertidos, provavelmente de Jerusalém; escrita em Roma, perto do fim da primeira prisão, antes da destruição de Jerusalém; parte doutrinal 1,1–10,18 e prática 10,19–13; a nota final dos manuscritos está errada sobre Timóteo. Tg: Tiago o Menor, uma das "colunas"; aos judeus da Dispersão; Jerusalém, c. 62; a paciência como grande lição), Melchizedek (tradição judaica de que seria Sem; tábua de Amarna de Ebed-Tob), Josefo Ant 1.10.2 (Melquisedeque "rei justo", Salém = Jerusalém), High priest 4, Holy place, Holy of holies, Mercy-seat (kapporeth, hilasterion, propitiatorium), Ark, as pessoas de Hb 11 (Abel, Henoch, Noé, Isaac, Jacob, Sara, Esaú, José, filha de Faraó, Raab, Gedeão, Barac, Sansão), Zion, Timothy, Job, "Job, Book of", Sabaoth. Distância Sinai–Sião 379,1 km. Nomes do MS: Aarão (a base traz Arão), Melquisedeque (base: Melquisedec), Henoch (base: Henoc), Egito (base: Egipto). Hb 9,1 sem lugar: o OpenBible põe o "lugar santo" no monte Moriá (o Templo), e o texto fala do tabernáculo. Puladas Hb: 2,1 (só Abraão) · 3,1 e 8,1 (só Moisés e Egito) · 4,1 (só Davi) · 5,11 (só Abraão e Melquisedeque, já em 4,14 e 7,1) · 9,15 (só Moisés) · 10,1 · 10,19 · 12,1. Puladas Tg: 1,19 · 2,1 · 3,1 · 3,13 · 4,11 · 5,12 (só Elias). Não usados: a parte do "James, Epistle of" sobre justificação pelas obras × pela fé (leitura confessional) e os verbetes Oil e "Anoint 3", que leem Tg 5,14 como uso medicinal do óleo (idem); "Hebrews, Epistle to 5" ("abolir" a Lei). Barac/Hb 11,34: o Easton cita "out of weakness were made strong", mas o MS traz "convalesceram de enfermidades" (não usado). Possíveis erratas no MS, não corrigidas: Hb 11,32 "Jeflé" (= Jefté), Hb 9,5 "Toda via" (= Todavia), Gn 22,2 "Moriab" (= Moriá). |
| 6b.7 | **1–2 Pedro (14) + 1–3 João (12) + Judas (2)**, 4 lotes. | ✅ 1Pd 3/9, 2Pd 3/5, 1Jo 1/10, 2Jo 1/1, 3Jo 1/1 e Jd 2/2, 1 lote. Fontes: verbetes das cartas (1Pd aos "estrangeiros dispersos", Pedro "o apóstolo da esperança"; 2Pd pouco antes da morte de Pedro, autoria discutida mas defendida pelo Easton, a referência às cartas de Paulo em 3,15-16; 1Jo de João evangelista, provavelmente em Éfeso, na velhice; 2Jo à "Senhora eleita" (ou Kyria), sete dos treze versículos já na 1Jo; 2–3Jo pouco depois da 1Jo, em Éfeso; Jd de Judas Tadeu, irmão de Tiago o Menor, c. 66 ou 70, semelhança com 2Pd, a doxologia "a mais bela do NT"), Peter (morte entre 64 e 67), Bithynia (Plínio e Trajano, 107), Silas (Silvano), Mark, Sarah, Noah, Lot (a pessoa está no fim do verbete "Lot", o da sorte), Balaam, "Beor 2" (Bosor), Sodom, Paul, "Gaius 3", Diotrephes, "Demetrius 2", Jude, "Michael 1", "Cain 1", "Korah 2", "Enoch 2", Josefo Ant 4.2.2 (Coré). Nomes do MS: Pedro (1Pd 1,1) e Simeão Pedro (2Pd 1,1), Silvano, Marcos (base: João Marcos), Loth, Gaio (base: Caio), Henoch (base: Henoc), Egipto. Puladas 1Pd: 1,13 · 2,1 (só Sião) · 2,11 · 3,13 (só Noé) · 4,1 · 4,12. Puladas 2Pd: 1,12 · 3,1. Puladas 1Jo: 1,5 · 2,3 · 2,18 · 3,1 · 3,11 (só Caim) · 4,1 · 4,7 · 5,1 · 5,14. Não usados: Babilônia (1Pd 5,13): o Easton ("Peter, First Epistle of", "Peter", "Mark") a toma pela Babilônia do Eufrates e diz que não há prova de que Pedro tenha estado em Roma, enquanto o OpenBible ("Babylon 2") a identifica com Roma; ficou de fora o lugar e as frases do Easton (inclusive a da ordem das províncias "vista de Babilônia"). Também não usados: o "Evangelho de Pedro" de Akhmim (fora do assunto), "Diotrephes" ("judaizante", leitura sem apoio no texto) e a identidade de Gaio ("Gaius 3" diz Ásia Menor; o verbete da carta diz que é incerto: Macedônia, Corinto ou Derbe). O Theographic liga o Demétrio de 3Jo ao ourives de Éfeso ("Demetrius 1"); usado "Demetrius 2". Possível errata no MS, não corrigida: 3Jo 1,12 "Demétrío". |
| 6b.8 | **Apocalipse (23)**, 3–4 lotes (as sete Igrejas da Ásia têm muito lugar e Easton). | ✅ 12/23 com arquivo, 3 lotes. Fontes: verbete "Revelation, Book of" (o único livro profético do NT; autor o apóstolo João; c. 96 sob Domiciano, ou 68-69 sob Nero), Asia (a Ásia Proconsular das sete Igrejas), Patmos (Espórades; desterro sob Domiciano, 95), "John 3" (volta a Éfeso e morte c. 98), as sete cidades (Policarpo em Smirna; Pérgamo e o pergaminho; tinturarias de Tiatira; Sardes no Pactolo; Filadélfia "amor fraterno"; os nomes de Laodiceia), Nicolaitanes, Balaam, Balak, "Antipas 2", Jezebel, Amen (3,14 e 22,20), os doze patriarcas de Ap 7 (Judá e Neftali como objeto: o Theographic não os marca), Apollyon, Abaddon, Wormwood, Euphrates, "Michael 1", Michael ("Quem é como Deus?"), Satan, Zion (a cidade celeste em 14,1), Armageddon, Megiddo, "Gog 2" (só a frase de que Ap 20,8 retoma Ez 38–39), Magog (São Jerônimo). Distâncias: Patmos–Éfeso 98,1 km, Tiatira–Sardes 51,2, Filadélfia–Laodiceia 77,1. Nomes do MS: Smirna (a base traz Esmirna), Harmagedon (base: Armagedon), Monte de Sião, Ruben, Sefor, Etbaal, Zelfa, Bala, Jafeth, Magedo, Sisara, Necao. Puladas: 4,1 · 5,1 (só Davi) · 6,1 · 10,1 · 11,15 · 13,1 · 17,1 · 18,1 · 19,1 · 21,1 · 21,9. Não usados: Babilônia (14,8; 16,19; 17–18): o OpenBible ("Babylon 3") a identifica com Roma e o Theographic com a Babilônia do Eufrates, e o Easton não trata do Apocalipse; Sodoma e Egito de 11,8 (nomes figurados; o OpenBible põe a cidade em Jerusalém); a Jerusalém de 3,12 e 21 (a nova Jerusalém); Gog e Magog como lugar (o OpenBible os põe na Lídia, nas coordenadas de Sardes); o resto do "Gog 2" e do Armageddon ("final conflict between Christ and Antichrist"); a citação de Manning no "Dan 1" sobre o nome de Dã que "desaparece" (leitura de Ap 7). Avisos: o Theographic marca "Israel" como Jacó em 2,14, 7,4 e 21,12 e João em 21,2; o Easton "Naphtali" diz "quinto filho de Jacó", como o "Dan 1" diz de Dã (não usado). Possíveis erratas no MS, não corrigidas: Ap 1,1 "que, para descobrir... Deus lhe fez." (pontuação), Ap 2,20 "profetiza" (= profetisa). |
| 6b.9 | Teste no navegador (uma perícope de cada bloco), `VERSION` +1, commit + push. | 🔄 `VERSION` 1.22.0, app 1.12.0, push feito (2026-12-08). Total da 6b: 92/223 com arquivo. Falta o teste no navegador (uma perícope de cada bloco: 1Cor 1,1 · Gl 2,1 · Fl 4,10 · 2Tm 4,9 · Hb 7,1 · 1Pd 1,1 · Ap 2,1). |

Cada etapa termina com: `node scripts/estudo.mjs check-contexto LIVRO` em "tudo certo" → atualizar a linha aqui (`n/total`, puladas) → commit + push. Lote = 6–8 perícopes.

**Custo esperado:** com conversa curta e perícopes vazias puladas, algo como 0,3–0,4% do `/usage` por perícope, ~70–90% no total. Medir no fim da 6b.1 e ajustar. **Medido (2026-12-08):** 6b.0 + 6b.1 numa conversa só = 0% → 23% do `/usage` (o preparo, com a tabela de ~110 nomes e as erratas, foi talvez metade disso). Romanos: ~0,4% por perícope do livro, ~1% por arquivo criado. Projeção para as 193 restantes: ~60–80%, dentro do previsto; manter conversas de 1 etapa (ou 2 etapas pequenas).

**Prompt de retomada (conversa nova):** "Leia o PLANO-ESTUDO.md, seção Fase 6b, e faça a próxima etapa pendente. Siga as regras para gastar menos."

**Modo de trabalho usado na 6b.4–6b.8 (2026-12-08):** um subagente novo por etapa (contexto limpo, equivale ao `/clear`), que lê este plano, faz a etapa, atualiza a linha, faz commit + push e atualiza o MEMORY.md; a conversa principal só confere `git status`, o commit e o `check-contexto` e abre o próximo. Funcionou bem: ~90–130 mil tokens por etapa de 25–40 perícopes.

### Fase 7: Contexto do Antigo Testamento 🔄 (planejada em 2026-12-08; D1–D3 decididas: as recomendadas)

Escopo: **~1.260 perícopes em 46 livros** (as do estudo, `scripts/pericopes/*.txt`). Mesmo schema, validador, `ctx-gen`/`ctx-show`/`ctx-dist` e regras da Fase 6 e 6b (nada inventado; regra 4: só arquivo com 2+ itens de verdade; 0–4 curiosidades; nomes na grafia do Matos Soares; numeração do MS).

**O que muda em relação ao NT:**
- **Fontes mais ricas nos livros narrativos.** O Theographic tem ~3.000 pessoas e 501 eventos datados, e o OpenBible tem milhares de lugares do AT (Josué, Jeremias, Isaías, Reis, Gênesis e Juízes são os que mais têm). Josefo, *Antiguidades* 1–11, reconta quase toda a história de Gênesis a Ester, e os livros 12–13 recontam 1 Macabeus. Os narrativos devem ter arquivo em quase todas as perícopes; os sapienciais e os Salmos, em poucas.
- **Os deuterocanônicos não estão no Theographic nem no OpenBible:** Tobias, Judite, 1–2 Macabeus, Sabedoria, Eclesiástico, Baruc, Dn 13–14 e os acréscimos de Ester (~230 perícopes). Ver D1.
- **Tabela de nomes:** o AT traz centenas de nomes novos, com grafias da Vulgata (Josué, Nabucodonosor, Ezequias, Isaí/Jessé…). Em vez de uma tabela gigante no preparo, **cada etapa completa `contexto-nomes.json` só com os nomes dos seus livros**, conferindo no MS.
- **Salmos:** numeração da Vulgata (o título é o v. 1); a conversão para o Theographic usa `versificacao.json`, que já cobre PSA.
- **O Easton é protestante e do séc. XIX:** chama os deuterocanônicos de "apócrifos" e às vezes data os profetas pela crítica da época. Não usar frases sobre canonicidade nem polêmica confessional (regra já aplicada em Tg, 1Pd e Ap).

**Decisões (aprovadas pelo usuário em 2026-12-08: seguir as recomendadas):**
- **D1. Deuterocanônicos.** (a) Base manual só com Josefo e Easton por palavra-chave, reaproveitando as coordenadas do OpenBible de lugares que também aparecem nos protocanônicos (Jerusalém, Jope, Antioquia, Nínive, Ecbátana…). Vale a pena em 1–2 Macabeus (Josefo é paralelo direto), Tobias e Judite. (b) Pular os sapienciais deuterocanônicos (Sabedoria, Eclesiástico, Baruc), que quase não têm pessoa nem lugar. **Recomendado: (a) para 1–2Mc, Tb e Jt; (b) para Sb, Eclo e Br.**
- **D2. Datas antigas.** O Theographic data os patriarcas e o Êxodo por uma cronologia tradicional (ex.: os 430 anos de Gl 3,17 começam em c. 1920 a.C.). Mostrar sempre com "c." e uma nota fixa ("cronologia tradicional do Theographic, estimativa"), ou não mostrar `quando` antes da monarquia. **Recomendado: mostrar com a nota.**
- **D3. Ordem.** Começar pelos narrativos (mais leitura e mais fonte) e deixar Salmos e sapienciais por último. **Recomendado: a ordem da tabela abaixo.**

| # | Etapa | Status |
|---|---|---|
| 7.0 | **Preparo.** Em `build-contexto.mjs`: `OSIS` com os 39 protocanônicos, nos nomes do Theographic (`Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal`). Conferir a conversão MS → moderno nos casos difíceis (Salmos, Jl 3 / Ml 4, Dn 3, Ester). `base` dos 39 livros: relatório de nomes sem tradução por livro, que **não** são traduzidos aqui. `CTX_BOOKS` e a lista do `check-contexto` com o AT. `VERSION` +1. Commit + push. | ✅ (2026-12-08) `OSIS` com os 39 livros (os IDs do projeto → nomes do Theographic). **Versificação corrigida:** o Theographic e o OpenBible numeram como a KJV, e o `versificacao.json` parte da numeração moderna (hebraica no AT); no NT dava igual, no AT não (Jl 3 KJV = Jl 4 hebraico, Ml 4, Gn 32, Is 9, Dn 4–6, títulos dos Salmos…). Agora `build-contexto.mjs` converte KJV → hebraica pelas regras do `scripts/vendor/eng.vrs` (UBS, MIT, novo no git) e daí para o MS com `toMS` (`kjvToMS`); Dn 3 tem regra própria (KJV 3,24-30 e 4,1-3 → MS 3,91-100), porque a numeração moderna do projeto já segue a Vulgata em Dn 3. Conferido: Sl 22 MS = Sl 23, Sl 50 MS (v. 3 em diante) = Sl 51, Sl 9 = 9+10, Sl 113 = 114+115, Sl 147 = 147,12-20; Jl 3 e Ml 4 certos; Dn 3,24-90 e Dn 13–14 sem versículo do Theographic; Est 10,4–16,24 sem versículo; nenhum versículo do Theographic cai fora do MS. `versificacao.json` não mudou; o NT não muda (o `eng.vrs` não tem regra no NT). **Base dos 39 livros: 1.054 perícopes** (Gn 74, Ex 56, Lv 29, Nm 36, Dt 35, Js 27, Jz 30, Rt 4, 1Sm 36, 2Sm 30, 1Rs 29, 2Rs 30, 1Cr 28, 2Cr 33, Esd 10, Ne 13, Est 16, Jó 45, Sl 171, Pr 31, Ecl 12, Ct 9, Is 64, Jr 64, Lm 5, Ez 51, Dn 17, Os 15, Jl 4, Am 9, Ab 1, Jn 4, Mq 7, Na 3, Hab 3, Sf 3, Ag 2, Zc 14, Ml 4). **Nomes sem tradução: 2.628 distintos** (1.532 pessoas, 1.096 lugares), relatório por livro em `scripts/contexto-base/nomes-faltando-AT.txt` (fora do git); os que mais faltam: 1Cr 1.064, Js 462, Gn 400, Ne 360, Nm 313, 2Cr 271, Esd 264, 2Rs 223, 2Sm 220, 1Rs 220 (Ecl 0). Josefo: sem chave nova (o índice já cobre *Ant* 1–11). `CTX_BOOKS` e `check-contexto` com os 39 livros (TOB, JDT, 1MA, 2MA ficam para a 7.17b); `check-contexto` e `check.mjs` em "tudo certo". `VERSION` 1.23.0, app 1.13.0. **Avisos:** títulos dos Salmos (v. 1 do MS) não têm versículo no Theographic, então Davi, Asaf etc. dos títulos não vêm da base (na 7.20, pelo texto); MS junta alguns versículos (Gn 5,31-32, Ex 40,13-15, Ne 7,68-69, Is 64,1-2…), que caem no mesmo versículo do MS, sem erro; avisos de "não aparece no texto" são de grafia (Jessé = Isaí, Gedeão = Jerobaal, Esaú = Edom, Joiada, Nilo = "rio"), para cada etapa ajustar a tabela de nomes. |
| 7.1 | **Gênesis I** (Gn 1–25, ~37), piloto do AT: medir o consumo. | ✅ 39/39 com arquivo (Gn 1,1 a 25,18; corte antes de 25,19, as gerações de Isaac, que abre a 7.2), 1 lote (spec única gerada por script, com versos tirados da base). Fontes: Easton (Adam, Eve, Cain 1, Abel, Seth, Enoch 1 e 2, Lamech 1, Jubal, Methuselah, Noah, Shem, Ham, Japheth, Canaan 1, Nimrod, Javan 1, Madai, Eber 1, Joktan, Calah, Terah, Haran 1 e 2, Nahor 2, Ur, Bethel 1, Pharaoh 1, Sarah, Lot (a pessoa está no fim do verbete), Hebron 1, Chedorlaomer, Mamre 1, Dead Sea, Hobah, Melchizedek, Eliezer 1, Damascus, Euphrates, Hagar, Ishmael 1, Shur, Beer-lahai-roi, Circumcision, Isaac 1, Sodom, Siddim, Abimelech 1, Gerar, Paran, Phicol, Beersheba, Tamarisk, Moriah, Machpelah, Shekel, Ephron 1, Rebekah, Bethuel 1, Mesopotamia, Laban 1, Keturah, Midian, Kedar, Paradise, Eden 1, Hiddekel, Firmament, Serpent, Cherub, Tree of life, Ark, Deluge, Ararat, Rainbow, "Babel, tower of", "Shinar, The Land of") e Josefo *Ant* 1.1.1–1.13.2 (lido direto do `josefo.json`, sem chave nova: sábado, Adão "vermelho", Issa, a serpente, Caim e Abel, Lamech, gigantes, Dius/Marchesuan, "lugar da descida" e Beroso, Nemrod e a torre de tijolo e betume, um só Deus, Abrão ensina os egípcios, "morada de Abrão" em Damasco, Ismael "ouvido por Deus", circuncisão dos árabes, estátua de sal, Segor "pequena", Moab e Amon, Isaac "riso", idade de Isaac, Nabateia). `quando` em 23 perícopes, todas com a nota fixa da D2 (e o versículo a que se refere, quando o evento não é a perícope toda); 14,1 a 15,7, 17,1, 18,1, 19,30–24,67 sem evento datado. Distâncias: Ur–Haran 924,9 km, Haran–Siquém 620,7, Betel–Hebron 46,1, Gerara–Bersabeia 27,0, Bersabeia–Moriá 70,1, Macpela–Mambré 3,6. ~45 nomes novos em `contexto-nomes.json` (Henoch, Jabel, Tubalcain, Cam, Jafeth, Nemrod, Aran, Codorlaomor, Ismael, Abimelech, Ficol, Batuel, Rebeca, Labão, Efron, Cetura, Madian, Cedar, Nabajoth; lugares Tigre, Senaar, Arach, Acad, Calé, Ur dos Caldeus, Moré, Betel, Hai, Segor, vale de Sidim, mar salgado, Hoba, vale de Save, Sur, Cades, Gerara, Bersabeia, Faran, Moriá, dupla caverna, Mambré, poço Lachai-Roi, Hevila…) e variantes do MS (Loth, Canaan, Haran, Melquisedech, Henoch, Abrão, Sarai, Seth, Matusalém, Arfaxad, Reu). Nomes por perícope na grafia do MS de Gênesis: Abrão e Sarai até 16,16; Loth; Canaan; Haran (a base traz Caran); Egito (base: Egipto); Seth (base: Set); Matusalém. Puladas: nenhuma (Gn 1–11 com poucos itens: 1,1, 7,1 e 9,1 só com `quando` + 2 curiosidades). Não usados: datas do Easton ("Deluge" põe o dilúvio em 2516 a.C., contra 2347 do Theographic); a distância Ur–Haran do Easton (o "Abraham" diz ~300 milhas, o "Haran 2" ~600: contradição, ficou só o cálculo); Amrafel = Hamurabi (identificação do séc. XIX); Fison e Geon como lugares (o OpenBible os põe no Wadi Baysh e no Nilo, só por hipótese); Josefo 1.13.2 diz que Davi construiu o Templo no Moriá (usado o Easton "Moriah", com Salomão); Josefo 1.12.1 faz Sara sobrinha de Abraão, contra Gn 20,12 (não usado); a leitura do Easton "Noah" sobre os filhos de Set e de Caim (6,2). Possível errata no MS, não corrigida: Gn 22,2 "país de Moriab" (= Moriá; a tabela tem "Moriab" como variante). |
| 7.2 | **Gênesis II**, em 2 etapas por causa do consumo medido na 7.1: **7.2a** Gn 25,19–36 (Jacó e Esaú) · **7.2b** Gn 37–50 (José). | ✅ **7.2a ✅ (2026-12-08): 18/18 com arquivo** (Gn 25,19 a 36,43; 1 lote, spec única gerada por script como na 7.1). Fontes: Easton (Esau, Jacob, Lentiles, Abimelech 2, Isaac 1, Gerar, Phicol, Sitnah, Bashemath 1, Bethel 1, Rachel, Leah, Reuben, Judah, Zilpah, Bilhah, Zebulun, Joseph 1, Mandrakes, Teraphim, Gilead, Galeed, Mahanaim, Jabbok, Israel, Penuel, Hamor, Seir 2, Succoth 2, Dinah, Shechem 1, Simeon 1, Hivites, Deborah 1, Allon-bachuth, El-Bethel, Benjamin 1, Ephratah 2, Eliphaz 2, Amalek, Horites, Bozrah 1) e Josefo *Ant* 1.18.1–2.1.2 (lido direto do `josefo.json`, sem chave nova). `quando` em 3 perícopes (25,19 nascimento dos gêmeos; 29,31 nascimento de Ruben; 35,16 morte de Raquel, com a data da morte de Isaac na nota), todas com a nota fixa da D2; as outras sem evento datado. Distâncias: Bersabeia–Haran 734,4 km, Haran (Mesopotâmia da Síria)–Galaad 603,4, Socoth–Siquem 32,0, Siquem–Betel 32,6, Betel–Efrata 24,5. **49 nomes novos** em `contexto-nomes.json` (Lia, Zelfa, Bala, Judá, Dan, Dina, Débora, Elifás, Amalech, Ocozath, Oolibama, Ada, Heth, Heveu, Beeri, Elon/Elom, Rauel, Teman, Ana, Sebeon, Seir, Cenez, Omar; lugares Mesopotâmia da Síria, Lusa/Luza, Galaad, Cabeço da testemunha, Maanaim, Seir, Edom, Jaboc, Fanuel, Socoth, Efrata, Torre do rebanho, Arbeia, Bosra, Moab, vale de Gerara, Contenda, Inimizade, Largura/Rooboth/Rechoboth-Ir, Abundância, casa de Deus, Carvalho do pranto, Avith, Fau) e a variante Ruben (Reuben). Nomes de lugar na grafia do MS: Egito (base: Egipto), Canaan, Siquem, Haran (base: Caran). Puladas: nenhuma. **Não usados / avisos:** Theographic põe o evento "Death of Moses" em Gn 34,1 (colisão com Dt 34,1) e "Lydia" em Gn 36,22 (é Tamna, irmã de Lotan): ignorados; Easton "Esau" fala em ~30 anos de Jacob em Padã-Arã, contra os 20 de Gn 31,41 e do próprio "Jacob" (não usado); Easton "Jacob" põe a morte de Raquel 15–16 anos depois do nascimento de José (não usado); "Kirjath-arba" (Arbe fundador) e "Hebron 1" (Arbe conquistador) se contradizem (não usado); "Beeri 1" (= Ada) e "Adah 2" (= Basemath) confusos, e "Nebaioth 1" diz "tribo israelita" (não usados); "Naphtali" diz quinto filho (Dan é o quinto; não usado); "Gad 1" e "Simeon 1" têm notas de tradução da KJV (não usadas); Josefo 1.19.5 repete Sara filha de Haran (não usado). Mizpah (31,49) e El-Elohe-Israel (33,20) sem nome no MS: fora. **Possíveis erratas no MS, não corrigidas:** Gn 36,12 "Efifás" (= Elifás; a tabela tem a variante); Gn 26,34 "Bademath" (36,3 traz Basemath); Gn 36,20 "os filhas de Seir". **7.2b ✅ (2026-12-08): 17/17 com arquivo** (Gn 37,1 a 50,25; 1 lote, spec única gerada por script como na 7.2a). Fontes: Easton (Joseph 1, Reuben, Judah, Dothan, Shua 1, Onan, Tamar 2, Pharez, Timnah 1, Seal, Potiphar, Butler, Cup, Pharaoh (só o título, sem identificar o Faraó de José), Nile, Asenath, Ephraim, Zaphnath-paaneah, On, Famine, Simeon 1, Benjamin 1, Balm, Goshen 1, Levi 1, Kohath, Rameses, Manasseh 1, Issachar, Asher, Zidon, Embalming, Atad, Machir 1, Coffin) e Josefo *Ant* 2.2.1–2.8.2 (lido direto do `josefo.json`, sem chave nova: o amor do pai, o sonho na colheita, os "árabes" de Galaad, Putifar educa José como livre, a festa pública, Psothom Phanech, o trigo vendido aos estrangeiros, por que não o reconheceram, a ordem à mesa, a taça como prova, os carros do rei, o Poço do Juramento, a lista dos setenta, Heroópolis, os pastores, a quinta parte, Efraim e Manassés entre os filhos, a sepultura em Hebron, o medo dos irmãos, os ossos de José). `quando` em 13 perícopes, todas com a nota fixa da D2 (e o versículo, quando o evento não é a perícope toda); 46,1, 47,1 e 48,1 sem evento usado. Distâncias: Hebron–Siquem 78,4 km, eira de Atad–dupla caverna 58,8. **17 nomes novos** em `contexto-nomes.json` (Putifar, Hirão/Hiras, Sue, Onan, Sela, Aseneth, Putifar (Poti-pherah), Maquir; lugares Dotain, vale de Hebron, Tamnas, Heliópolis, Gessen, Ramsés, eira de Atad, Pranto do Egito, Mesopotâmia (Paddan)). Nomes na grafia do MS: Egito (base: Egipto), Siquem (base: Siquém), Ruben (base: Rúben), Luza (base: Lusa), Caath, "poço do juramento" (46,1; o MS não diz Bersabeia). Puladas: nenhuma. **Não usados / avisos:** Theographic põe "Birth of Job" e "Lifetime of Job" em Gn 46,13 (é Job, filho de Issacar) e marca "Pharaoh (of the Exodus)" em 37,36, 40,7 etc.: ignorados; Easton "Pharaoh 2" e o fim do "Joseph 1" identificam o Faraó de José com Apopi (hicso) ou Tutmés III, só por hipótese (não usados); Easton "Judah" chama Sue de mulher de Judá (é o sogro; trecho não usado); Easton "Reuben" cita 48:4 para a maldição (é 49,4; trecho não usado); Easton "Dan 1" liga a bênção a Sansão (interpretação, não usado); Easton "Joseph 1" e Josefo 2.3.3 dão 17 anos a José, o MS 37,2 diz 16 (não usado); Josefo 2.3.3 diz "twenty pounds" (MS: vinte dinheiros) e 2.4.1 faz Putifar "chief cook" (MS: general do exército) (não usados); Josefo 2.6.6 dá a Benjamim porção dobrada, o MS 43,34 diz cinco vezes (não usado); Josefo 2.7.6 põe Jacob em Heliópolis, contra Gessen (não usado); Easton "Atad" põe o lugar perto de Hebron e o OpenBible perto da foz do Jordão, e o "Abel-mizraim" diz sítio desconhecido (usado só o nome e o pranto, mais o cálculo). Shiloh (OpenBible em 49,10) fora: o MS não traz lugar ali; Adulam, Cazib e Enaim fora (o MS só tem "odolamita", nada em 38,5 e "encruzilhada"). Versificação: o MS divide Gn 37,36 em 36–37 e Putifar/Egito caem em 37,36 na base (no MS, 37,37); por isso Putifar ficou só em 39,1. **Total de Gênesis: 74/74 com arquivo.** |
| 7.3 | **Êxodo (56)**, 2 etapas (Ex 1–18 · 19–40; o Tabernáculo em blocos). | ✅ **Êxodo: 55/56 com arquivo.** **7.3a ✅ (2026-12-08): 32/32 com arquivo** (Ex 1,1 a 18,27; 1 lote, spec única gerada por script como na 7.2). Fontes: Easton (Shiphrah, Puah 1, Pithom, Nile, Moses, Pharaoh’s daughters 1, Zipporah, Gershom 2, Midianite, Jethro, Horeb, Bush, Aaron, Straw, Jehovah, Canaan 2, Kohath, Amram 1, Elisheba, Nahshon, Nadab 1, Phinehas 1, Korah 2, Magicians, Jannes, Plague e Plague 3–10, Frog, Murrain, Locust, Red Sea, Goshen 1, Passover, Hyssop, Rameses, Succoth 1, First-born (Sanctification), Abib, Frontlets, Joseph 1, Cloud, Etham, Pi-hahiroth, Baal-zephon, "Red Sea, Passage of", Miriam 1, Timbrel, Moab 2, Marah, Elim, Manna, Quails, Omer, Massah, Rephidim, Amalekite, Joshua, Hur 2, Eliezer 3) e Josefo *Ant* 2.9.2–3.4.2 (lido direto do `josefo.json`, sem chave nova; *Ant* 3.3, a visita de Jetro, não está no arquivo). `quando` em 27 perícopes, todas com a nota fixa da D2 e o versículo a que se refere (Birth of Moses; Moses Flees Pharaoh, 2,15; Exodus from Egypt, 12,41, de 6,1 a 12,43; Wilderness Wanderings, de 13,17 a 18,13); 1,1 e 3,1–5,23 sem evento. Distâncias: Fitom–Ramessés 30,6 km, Ramessés–Socoth 37,3, Socoth–Etam 13,0, Mara–Elim 10,5, Rafidim–Horeb 13,0 (identificações do OpenBible hipotéticas na rota do Êxodo; os textos dizem "provavelmente"/"talvez"). **29 chaves novas** em `contexto-nomes.json` (Séfoira, Fua, Jetro, Séfora, Gersão, Amrão, Isabel, Nadab, Abiu, Fineias, Maria, Hur, Faraó; lugares Fitom, Ramessés, Horeb, Etam, Fiairoth, Magdalum, Bedsefon, Mara, Elim, deserto de Sin, Sinai, Rafidim, Tentação) e variantes do MS (Aarão, Naason, Elieser, Ramessés). Nomes na grafia do MS de Êxodo: Egipto (o MS de Êxodo usa Egipto; em Gênesis, Egito), Aarão (tabela: Arão), Canaan, mar Vermelho, Ramessés, Naason, Elieser; Nilo mantido como em Gênesis (o MS diz "o rio"). Puladas: nenhuma (as pragas têm poucos itens: Egipto + `quando` + 2–3 curiosidades). **Não usados / avisos:** nenhuma identificação do Faraó (Easton "Pharaoh 3–5", "Moses", "First-born", "Pithom" falam em Seti I, Ramsés II, Menefta: só hipótese); datas do Easton (B.C. 1571; "Exodus" põe c. 1490 e discute LXX/samaritano em 12,40: crítica textual, não usado); Theographic "Sojourn in Canaan and Egypt" (c. 1920, 430 anos de Canaan + Egito) contra MS 12,40 ("moraram no Egipto") e Josefo 2.15.2 (215 anos no Egito): não usado; Easton "Pithom" identifica com Tell el-Maskhuta e o OpenBible com Tell er Retaba (usado só o nome e os tijolos); Easton "Baal-zephon" (Jebel Deraj) contra OpenBible (Tell Defenneh): usado só o nome; Easton "Migdol 1" é o Migdol de Jeremias (não usado); Easton "Jochebed"/"Amram 1" fazem Jocabed tia de Amrão, o MS 6,20 diz "filha de seu tio paterno" (não usado); Easton "Jethro" (Hobab nome pessoal) e "Reuel 2" (Reuel nome próprio, Jetro título) se contradizem (não usado); Easton "Jehovah-nissi" ("o Senhor é a minha bandeira") contra MS 17,15 ("O Senhor é a minha glória"): não usado; Easton "Lice" (carrapato) contra "Plague 3" (mosquitos, como o MS): usado o segundo; Easton "Jehovah" sobre "falsa interpretação" de Lv 24,16 (polêmica, não usado); Josefo 2.13.1 chama Eleazer ao segundo filho (MS: Elieser) e 2.9.1 fala em 400 anos de aflição (não usados); Theographic marca Jetro em 2,18, onde o MS diz "Raquel" (fora). Filisteus (15,14) e cananeus (15,15) sem lugar no MS: fora. **Possíveis erratas no MS, não corrigidas:** Ex 2,18 "Raquel" (Vulgata: Raguel); Ex 1,15 "Séfoira" (= Séfora; tabela usa a grafia impressa); Ex 6,20 "paterto"; Ex 5,7 "tejolos"; Ex 13,20 "extrenidade". **7.3b ✅ (2026-12-08): 23/24 com arquivo** (Ex 19,1 a 40,36; 1 lote, spec única gerada por script como na 7.3a). Fontes: Easton (Sinai, Aaron, Decalogue, Altar, Altar 1 e 2, Hivites, Euphrates, Hornet, Red Sea, Nadab 1, Abihu, Joshua, Hur 2, Ark, Mercy-seat, Candlestick, Shewbread, Tabernacle 4, Eleazar 1, Ithamar, Urim, Thummim, Breastplate 2, Mitre, Laver, Bezaleel, Aholiab, Sabbath, Levite, Golden calf, Nun, Horeb, Covenant 1, "Veil, vail 3") e Josefo *Ant* 3.5.1–3.8.9 (Sinai, decálogo, Tabernáculo, vestes, consagração), 3.10.4–6 (festas, em 23,1) e 4.8.27/28/36 (leis, em 21,1 e 22,1), lidos direto do `josefo.json`, sem chave nova. `quando` em 9 perícopes, todas com a nota fixa da D2: Ten Commandments Given (19,1 e 20,1) e Tabernacle Built (25,1 a 31,1, com a nota "construção do Tabernáculo, ordenada aqui e feita nos capítulos 36 a 40"); 34,1–40,36 sem evento na base. Distâncias: nenhuma nova (Rafidim–Sinai dá os mesmos 13,0 km de Rafidim–Horeb da 7.3a). **8 chaves novas/alteradas** em `contexto-nomes.json` (Beseleel, Uri, Ooliab, Aquisamech/Àquisamech, Itamar, Nun, Eleazar com a variante Eteazar; lugar mar dos Filisteus). Nomes na grafia do MS: Egipto, Aarão, monte Sinai, deserto de Sinai, monte Horeb, mar dos Filisteus (OpenBible Great Sea), Beseleel, Ooliab, Heveu; Eufrates mantido (o MS diz "o rio", curiosidade explica). **Puladas: 33,12** (só Moisés, sem fonte própria). Leis com arquivo só por Josefo/Easton: 20,18 (altar de terra, mais leis), 21,1 e 22,1 (Josefo repete as leis), 23,1 (festas). "Lugar santo"/"Santo dos Santos" do OpenBible (sem coordenadas) fora. **Não usados / avisos:** Theographic põe "Tabernacle Built" em 32,1–33,23 (bezerro de ouro e tenda): ignorado ali; Easton "Calf" (bezerro cópia de Moloc) contra "Golden calf" (costume egípcio): origem não usada; Easton "Holy of holies" (cubo de 20 côvados) contra "Tabernacle 4" (10 côvados): medidas não usadas; Easton "Tabernacle 4" e "Shewbread" em pés (conversões do próprio Easton) não usados; Easton "Sinai" (Ras Sufsafeh, planície de er-Rahah) e "Horeb" (Jebel Musa) só hipótese: lugar só pelo OpenBible (`ident`), sem identificar no texto; Easton "Badger" (texugo/dugongo) não se aplica ao MS ("peles de cor roxa"); Easton "Veil, vail 3" (leitura da RV em 34,33) e "Decalogue" (divisão dos mandamentos entre Igrejas) não usados nessa parte; Josefo 3.8.2 dá 605.550 contribuintes, o MS 38,25 diz 603.550 (não usado); Josefo 3.6.3 com medidas corrigidas pelo tradutor ("twelve [ten]") e 4.8.28 (escravo livre só no jubileu, contra MS 21,6 "para sempre") não usados nessas partes; Josefo não conta o bezerro de ouro. Tipologia (Easton "Candlestick", "Shewbread", "Incense", "Altar 2", "Tabernacle 4" sobre Hebreus) não usada. **Possível errata no MS, não corrigida:** Ex 28,1 "Eteazar" (= Eleazar; a tabela tem a variante). Versificação: MS junta Ex 40,13-15, por isso 40,17 do MS ≠ KJV; nenhuma citação usa esses números. |
| 7.4 | **Josué (27)**, com muitos lugares e distâncias. | ✅ (2026-12-08) **27/27 com arquivo** (Js 1,1 a 24,33; 1 lote, spec única gerada por script como na 7.3). Nos capítulos 13–21 (listas de cidades), no máximo 8 lugares por arquivo, os mais conhecidos ou com verbete útil. Fontes: Easton (Joshua, Euphrates, East sea, Rahab, Sihon, Og, Shittim, Zaretan, "Adam, the city of", Gilgal, Gilgal 2, Canaan 2, Jericho, Hiel, Achan, Carmi 3, Zabdi 1, Achor, Beth-aven, Ai 1, Ebal 1, Gerizim, Hivites, Gibeon, Chephirah, Beeroth, Adoni-zedec, Hoham, Debir 3, Jasher, Beth-horon, Lachish, Gezer, Libnah 2, Jabin 1, Jobab 3, Hazor 1, Anakim, Arnon, Megiddo, Balaam, Gath, Mahanaim, Caleb 3, Eleazar 1, Hebron 1, Achsah, Othniel, Ahiman 1, Talmai 1, Kirjath-sepher, Engedi, Zelophehad, Mahlah, Machir 1, Beth-shean, Shiloh, Dan 1, Tabor 1, Joppa, Timnath-serah, "Refuge, Cities of", Shechem 3, Golan, Kohath, Gershon, Merari, Anathoth, Phinehas 1, Terah, Balak, Zippor, Gaash) e Josefo *Ant* 5.1.1–5.1.29 (lido direto do `josefo.json`, sem chave nova). `quando` em 15 perícopes, todas com a nota fixa da D2: Crossing the Jordan into Canaan (1,1–3,17), War with Canaanites (5,13–12,24, com a nota "guerra de conquista, que o Theographic faz começar em c. 1450 a.C. e durar sete anos"), Dividing the land (13,1 e 14,1-10), Death of Joshua (24,29-30); 4,1 e 5,1 sem `quando` (o Theographic põe ali a guerra, mas é ainda a passagem do Jordão: ignorado); 15,1–24,28 sem evento. Distâncias: Setim–Jericó 21,9 km, Adom–Jericó 27,6, Galgala–Jericó 1,8, Jericó–Hai 18,0, Betel–Hai 2,0, Hebal–Garizim 3,8, Galgala–Gabaon 26,4, Gabaon–Maceda 40,4, Galgala–Hebron 52,1, Hebron–Dabir 13,3, Cedes–Hebron 180,9, Tamnat Saraa–Siquem 28,2. **86 chaves novas e 10 variantes** em `contexto-nomes.json` (Seon, Og, Achan/Acan, Charmi, Zabdi, Adonisedec, Ohan, Dabir, Jabin, Jobab, Caleb, Axa, Otoniel, Aiman, Tolmaí, Salfaad, Maala, Gerson, Merari, Sefor; variantes Eleázaro, Finéas, Caat; lugares Líbano, mar grande, Setim, Adom, Sartan, Galgala, outeiro da Circuncisão, Betaven, Sabarim, vale de Achor, monte Hebal, Gabaon, Cafira, Berot, Cariatiarim, Hesebon/Hesbom, Basan, Astarot, Laquis, Bet-horon, Azeca, Maceda, Lebna, Gazer, Cadesbarne, Asor, Madon, Acsaf, Hermon, águas de Merom, águas de Maserefot, Baalgad, torrente de Arnon, Edrai, Magedo, Tersa, Get, Acaron, Medaba, Cariat-Sefer, Engadi, Siceleg, Betsan, Tenac, Endor, Dor, Silo, Jebus, Tabor, Suném, Cedes, Lesem, Tamnat Saraa, Bosor, Ramot, Gaulon, Anatot, Beelfegor, monte Gaas; variantes Manain/Manaim, Bersabee, Rama, mar Vermelho, Mar Morto). Nomes na grafia do MS de Josué: Eleázaro (tabela: Eleazar), Finéas (tabela: Fineias), Caat, Egipto, Canaan, Siquem (24,1 Siquém), Hai, Raab, Zaré não usado. **Puladas: nenhuma** (5,13 e 23,1 com poucos itens: 23,1 só lugares + 2 curiosidades de Josefo). **Não usados / avisos:** Easton "Gilgal 1" (base) é a Galgala perto de Silo (Jiljilieh), não a do Jordão: usado "Gilgal 2"; identificações de Galgala, Hai (Easton: Haiyan; OpenBible: Et Tell), Jericó, Maceda, Merom e outras não usadas; Easton "Adoni-zedec", "Jericho", "Lachish" e "Gezer" sobre as tabuinhas de Amarna e os ‘Abiri = hebreus (hipótese do séc. XIX, não usado); Easton "Japhia 1" diz que Jafia, rei de Laquis, é o Horão de 10,33 (o MS faz Horão rei de Gazer: não usado); Easton "Anathoth" chama Anatot cidade de refúgio (é cidade levítica: trecho não usado); Easton "Ed" põe o altar de 22,10 provavelmente a leste do Jordão e diz que "Ed" não está na Vulgata (o MS 22,10-11 diz "na terra de Canaan" e 22,34 traz Ed: não usado); Easton "Rahab" (espiões voltaram após cinco dias) e "Anakim" (origem cuxita) não usados; Josefo 5.1.10 dá a Achar uma veste toda de ouro e uma peça de ouro de 200 siclos (MS 7,21: capa de escarlate, 200 siclos de prata e barra de ouro de 50: não usado); Josefo 5.1.18 põe o acampamento inimigo em Beroth, perto de Cades (MS: águas de Merom; só os números usados); Josefo 5.1.21 fala em dez medidores (MS 18,4: três por tribo: número não usado); Josefo 5.1.14 (Achar enterrado de noite) não usado; Theographic "Shinar" em 7,21 (o MS diz "capa de escarlate", sem Senaar): fora. Tipologia (Easton "Joshua", Josué figura de Cristo) não usada. **Possíveis erratas no MS, não corrigidas:** Js 6,17 "Baab" (= Raab); Js 13,8 e 20,8 "Buben" (= Ruben); Js 19,2 "Bersabec" (15,28 Bersabee); Js 13,21 "Madiang"; Js 12,4 "Befains" (= Rafains). |
| 7.5 | **Juízes (30) + Rute (4)**. | ⏳ |
| 7.6 | **1 Samuel (36)**. | ⏳ |
| 7.7 | **2 Samuel (30)**. | ⏳ |
| 7.8 | **1 Reis (29)**. | ⏳ |
| 7.9 | **2 Reis (30)**: Assíria, Babilônia, datas dos reis. | ⏳ |
| 7.10 | **Números (36) + Levítico (29)**: Levítico quase todo pulado. | ⏳ |
| 7.11 | **Deuteronômio (35)**. | ⏳ |
| 7.12 | **1–2 Crônicas (61)**: muito paralelo com Samuel e Reis; reaproveitar verbetes e nomes. | ⏳ |
| 7.13 | **Esdras (10) + Neemias (13) + Ester (16)**: Ciro, Artaxerxes, Susa; acréscimos de Ester conforme D1. | ⏳ |
| 7.14 | **Isaías (64)**, 2 etapas. | ⏳ |
| 7.15 | **Jeremias (64) + Lamentações (5)**, 2 etapas. | ⏳ |
| 7.16 | **Ezequiel (51) + Daniel (17)**, 2 etapas (Dn 13–14 conforme D1). | ⏳ |
| 7.17 | **Profetas menores (69)**: Oseias a Malaquias, 2 etapas. | ⏳ |
| 7.17b | **Base dos deuterocanônicos (D1 = a).** Comando `base-manual` em `build-contexto.mjs` para 1MA, 2MA, TOB e JDT: lugares por nome (via `contexto-nomes.json` ao contrário) com coordenadas do OpenBible, pessoas por nome com verbete Easton quando existir, Josefo por palavra-chave (*Ant* 12–13 para Macabeus). Mesma saída de `contexto-base/{ID}.json`, para `ctx-show`/`ctx-gen`/`check-contexto` funcionarem igual. | ⏳ |
| 7.18 | **1–2 Macabeus (51)**: Josefo *Ant* 12–13. | ⏳ |
| 7.19 | **Tobias (13) + Judite (16)**. | ⏳ |
| 7.20 | **Jó (45) + Salmos (171)**, 2 etapas, regra 4 estrita (títulos dos salmos: Davi, Asaf, filhos de Coré; eventos da vida de Davi). | ⏳ |
| 7.21 | **Provérbios (31), Eclesiastes (12), Cântico (9)**. Sabedoria, Eclesiástico e Baruc ficam de fora (D1 = b). Espera-se pouco arquivo. | ⏳ |
| 7.22 | Teste no navegador (uma perícope de cada bloco), `VERSION` +1, commit + push. | ⏳ |

Cada etapa: um subagente novo (modo de trabalho acima). Começa completando `contexto-nomes.json` com os nomes dos seus livros (o MS manda na grafia), depois `ctx-show` → spec → `ctx-gen` → `check-contexto` em "tudo certo" → linha desta tabela (`n/total`, puladas, avisos, possíveis erratas do MS só anotadas) → commit + push → MEMORY.md.

**Custo esperado:** bem maior que o da 6b. São ~5,5 vezes mais perícopes, e os livros narrativos terão arquivo em quase todas, com mais pessoas e lugares. A estimativa grosseira é de 3 a 5 vezes o consumo da Fase 6b inteira, espalhado por várias janelas de uso. **Medir no piloto (7.1)** e ajustar o tamanho das etapas: se Gênesis I passar de ~150 mil tokens, dividir as próximas em etapas de 20–25 perícopes. **Medido (2026-12-08):** 7.1 = ~250 mil tokens do subagente para 39 perícopes, todas com arquivo (~6,4 mil por arquivo; inclui ~50 nomes novos na tabela). Daqui em diante, nos livros narrativos, etapas de **~20 perícopes**; nos de poucos arquivos (Levítico, sapienciais, Salmos) podem ser maiores. O commit e o push ficam com a conversa principal (o modo automático bloqueou o `git commit` do subagente na 7.0).

**Prompt de retomada:** "Leia o PLANO-ESTUDO.md, seção Fase 7, e faça a próxima etapa pendente com um subagente novo por etapa."

**Schema** (`docs/data/contexto/{ID}/{c}.{v}.json`):
```json
{
  "id": "MRK.10.46",
  "quando": { "ano": 30, "aprox": true, "nota": null, "fonte": "theographic:event/Healing Blind Bartimaeus" },
  "lugares": [{ "nome": "Jericó", "versos": ["10:46"], "ident": "Tell el-Alayiq",
                "lat": 31.851872, "lon": 35.436238, "fonte": "openbible:Jericho 2" }],
  "pessoas": [{ "nome": "Bartimeu", "versos": ["10:46"],
                "resumo": "Filho de Timeu, um dos dois mendigos cegos de Jericó.",
                "original": "Son of Timaeus, one of the two blind beggars of Jericho",
                "origem": "ia+fonte", "fonte": "easton:Bartimaeus" }],
  "curiosidades": [{ "titulo": "Duas Jericós",
                     "texto": "A Jericó do tempo de Jesus fica a 2,3 km da Jericó de Josué.",
                     "origem": "calculo", "fonte": ["openbible:Jericho 1", "openbible:Jericho 2"],
                     "original": null }],
  "revisado": false
}
```
Identificadores de fonte: `theographic:event/<título>` · `theographic:person/<slug>` · `openbible:<friendly_id>` · `easton:<verbete>` · `josefo:Ant 18.5.2` · `josefo:Guerra 2.9.2` · `ms:MAT 8:28` (paralelo no Matos Soares).

**Para retomar numa sessão nova:** "Leia PLANO-ESTUDO.md e faça a próxima etapa pendente da Fase 6." Cada etapa termina com ✅ nesta tabela + commit + push. Durante 6.7–6.10, atualizar o contador `n/total` a cada lote.

**Notas técnicas (levantadas em 2026-12-07, ao montar o esboço):**
- **Theographic** (`json/`): `verses.json` (31.102; `fields.osisRef` = `"Mark.5.1"`, `people`/`places` = ids, `yearNum`), `people.json` (`displayTitle`, `slug`, `minYear`/`maxYear`, `dictText` = verbete do Easton), `places.json` (`displayTitle`, `latitude`/`longitude`, `dictText`), `events.json` (`title`, `startDate` = ano, `verses`). Ids no formato `recXXXX`: montar um `Map` id → registro. Numeração **KJV** e nomes em **inglês**.
- **OpenBible** (`data/ancient.jsonl`, uma linha por lugar): `friendly_id` (ex.: `"Jericho 2"`), `verses[].osis`, `identifications[0].description` (nome moderno, com tags HTML a remover) e `.resolutions[0].lonlat` (`"lon,lat"`, nessa ordem). Lugares fora da Bíblia (ex.: Maqueronte) não estão lá.
- **Josefo** (Gutenberg 2848, Whiston): títulos `BOOK XVIII.` e `CHAPTER 5.`, parágrafos começam com `"2. "` no início da linha. Colchetes `[...]` são acréscimos do tradutor (ex.: "Herod [Philip]"): manter no `original`, mas não tratar como palavra de Josefo.
- As datas do Theographic podem divergir entre o evento e os versículos (Mc 5: evento 28, versículos 31).
- Distâncias: haversine sobre as coordenadas do OpenBible, arredondadas a 0,1 km.
- Script de extração usado no esboço: ler os JSON, filtrar `verses` pelo intervalo da perícope, juntar pessoas, lugares e eventos e cruzar com `ancient.jsonl` por `osis`. Serve de base para a 6.2.

**Fatos já conferidos para os 3 exemplos do esboço** (reaproveitar na 6.7):
- **Mc 5,1-20**: evento "Gadarene Demoniacs" c. 28 (versículos marcados como 31). Lugares: Country of the Gerasenes (5,1), Decapolis (5,20). OpenBible: Gerasa = Jerash (32.272281, 35.891397), Gadara = Umm Qais (32.655998, 35.679352; só Mt 8,28), Gergesa = Kursi (32.826086, 35.650378). Distâncias até Kursi: Jerash 65,6 km, Umm Qais 19,1 km. Matos Soares: Mc 5,1 "gerasenos", Lc 8,26 "Gerasenos", Mt 8,28 "Gadarenos" e dois endemoninhados. Easton "Decapolis": "a district on the east and south-east of the Sea of Galilee containing 'ten cities,' which were chiefly inhabited by Greeks".
- **Mc 6,14-29**: eventos "John the Baptist Imprisoned" c. 27 e "John Beheaded" c. 29. Easton: Antipas = "Herod's son by Malthace"; Herodíades = "the daughter of Aristobulus and Bernice"; Filipe = "son of Herod the Great, and the first husband of Herodias, and the father of Salome". Josefo, Ant 18.5.1: o acordo de repudiar a filha de Aretas, a guerra e o exército de Herodes destruído; Ant 18.5.2: João "a good man", Herodes temia uma revolta, "he was sent a prisoner, out of Herod's suspicious temper, to Macherus, the castle I before mentioned, and was there put to death"; Ant 18.5.4: "who had a daughter, Salome".
- **Mc 10,46-52**: evento "Healing Blind Bartimaeus" c. 30. OpenBible: Jericho 2 = Tell el-Alayiq (NT; 31.851872, 35.436238), Jericho 1 = Tell es-Sultan (AT; 31.871719, 35.444564), 2,3 km entre elas. Easton: Bartimaeus "Son of Timaeus, one of the two blind beggars of Jericho"; Barabbas "son of Abba or of a father"; Bartholomew "Son of Tolmai". Matos Soares: Mc 10,46 e Mt 20,29 "ao sair de Jericó", Lc 18,35 "aproximando-se de Jericó", Mt 20,30 dois cegos.

**Cuidados aprendidos no esboço:** no rascunho saíram duas frases que eram dedução da IA, e não fato da fonte ("por isso se fala do território, e não da cidade"; "o rei de quem o Messias devia descender"). Foram retiradas. Regra: se a frase não pode apontar para um trecho impresso pelo `contexto-hist`, ela não entra.

**Em aberto:** a tabela de nomes inglês → português (6.2) deve conferir cada nome com o texto do Matos Soares; o usuário revisa.

---

## 4. Schema do arquivo de estudo (por perícope)

```json
{
  "id": "MRK.10.46",
  "livro": "MRK",
  "referencia": "Mc 10,46-52",
  "titulo": "A cura do cego Bartimeu",
  "secao": "A caminho de Jerusalém",
  "ini": { "c": 10, "v": 46 },
  "fim": { "c": 10, "v": 52 },
  "liturgia": {
    "tema_central": "string",
    "usos": [{ "celebracao": "30º Domingo do Tempo Comum – Ano B", "leitura": "Mc 10,46-52", "cor": "verde" }]
  },
  "quatro_sentidos": { "literal": "", "alegorico": "", "moral": "", "anagogico": "" },
  "lectio_divina": {
    "lectio_resumo": "",
    "meditatio_perguntas": ["", "", ""],
    "oratio_guia": "",
    "contemplatio_foco": { "texto": "", "ref": "Mc 10,47" }
  },
  "ancoras": {
    "10:46": {
      "cic": [],
      "padres": [{ "autor": "São Jerônimo", "obra": "string|null", "catena": "10:46–52#0", "sintese": "" }],
      "nota": { "texto": "", "origem": "ia" }
    }
  },
  "revisado": false
}
```

Regras:
- `cic` fica `[]` até a fase 1.2. Depois, só números presentes no índice para aquele versículo.
- `padres` só a partir de trechos reais de `docs/data/catena/`, com `catena` apontando o trecho; o `autor` tem de ser o mesmo do trecho.
- O texto dos versículos **não** entra no arquivo.
- O arquivo se chama `docs/data/estudo/<LIVRO>/<c>.<v>.json`; o `index.json` do livro lista a divisão.

Exemplo completo: `docs/data/estudo/MRK/1.1.json`.

---

## 5. Dados gerados até agora

### `docs/data/catena/{ID}.json` (fase 1.1)
```json
{
  "obra": "Catena Aurea — Santo Tomás de Aquino",
  "versificacao": "Matos Soares (Vulgata)",
  "blocos": [
    { "ini": {"c":10,"v":46}, "fim": {"c":10,"v":52}, "catena": "10:46–52",
      "trechos": [{ "autor": "São Jerônimo", "obra": null, "texto": "..." }] }
  ]
}
```
- 820 blocos e 12.736 trechos (Mt 281 · Mc 105 · Lc 246 · Jo 188).
- Fonte: `C:\Users\ederd\estudo\catena-aurea\data\*.json` (repositório de G. Evangelista).
- Regerar: `node scripts/build-catena.mjs` (o caminho da Catena pode ser passado como argumento).
- O texto evangélico desse repositório é de **outra tradução** (estilo Bíblia Pastoral) e é **descartado**.
- O campo `catena` guarda a faixa original, na numeração moderna.

### Versificação: Catena (moderna) → Matos Soares (Vulgata)
| Catena | Matos Soares |
|---|---|
| Mt 17,14-15 | Mt 17,14 · depois, v−1 |
| Mc 4,40-41 | Mc 4,40 |
| Mc 9,1 | **Mc 8,39** |
| Mc 9,2-50 | Mc 9,1-49 (v−1) |
| Jo 6,51 | Jo 6,51-52 · depois, v+1 |

Aviso esperado do script: `JHN 6:47–51 sobrepõe 6:51`. A sobreposição já existe na própria Catena e é inofensiva.

---

## 6. Pontos de atenção

- **O repositório `bibliacatolica` publica `docs/` no GitHub Pages (público).** Os arquivos `docs/data/catena/` ficam acessíveis a qualquer pessoa quando forem enviados (push). Se quiser manter só local, mova para fora de `docs/` ou ponha em `.gitignore`.
- A tradução portuguesa da Catena não tem licença declarada. O usuário decidiu usar mesmo assim (uso pessoal).
- Os parágrafos do CIC e as atribuições aos Padres da **amostra** vieram da memória da IA. Ali, "Jericó = lua" foi atribuído a Beda, mas na Catena é de São Jerônimo. Por isso o piloto precisa das fases 1.1 e 1.2 prontas.
- Notas do próprio Pe. Matos Soares: não temos a fonte digital. Talvez já estejam em domínio público (ele morreu em 1955; 70 anos após a morte), mas seria preciso fazer OCR de uma edição impressa.

---

## 7. Instruções do usuário para o trabalho autônomo (2026-11-20)

- Formato aprovado. **Gerar todas as perícopes de Marcos** sem parar para revisão.
- **Atualizar este .md a cada lote**, para retomar se a sessão travar.
- Se travar por limite de uso: ao liberar, recomeçar de onde parou (`node scripts/estudo.mjs status`).
- **Economizar tokens sem perder qualidade.** `contexto` corta cada trecho da Catena em 700 caracteres (`MAX=...` muda isso).
- Ao terminar Marcos: atualizar o .md, **fazer commit e push**, e só então começar o próximo Evangelho (Mateus): criar `scripts/pericopes/MAT.txt`, rodar `index MAT` e seguir o mesmo fluxo.

## 8. Próximo passo

1. **Mateus** (107/107, concluído). Fluxo usado: `PER=6 MAX=170 node scripts/estudo.mjs contexto MAT c.v` → JSON → `check MAT`. O check valida secao e exige que `contemplatio_foco` seja citação literal de Matos Soares.
   **Lucas** ✅ (concluído): `scripts/pericopes/LUK.txt` com 78 perícopes, índice gerado; a Catena de LUK já usa a numeração de Matos Soares. Fluxo: `PER=6 MAX=170 node scripts/estudo.mjs contexto LUK c.v` → JSON → `check LUK`. Feitas: 78/78.
   **João** ✅ (concluído): `scripts/pericopes/JHN.txt` com 48 perícopes em 6 seções; a Catena de JHN já usa a numeração de Matos Soares (Jo 6 tem 72 versículos: MS 6,52 = 6,51b moderno, e daí em diante MS = moderno + 1). Feitas: 48/48.
   **NT em lotes (ver Fase 4): Lotes 1, 2, 3 e 4 ✅: NT completo (561 perícopes).** **AT: Lote 5 (Salmos) ✅ 171 · Lote 6 (Rute, Tobias, Judite, Ester) ✅ 40 · Lote 7 (profetas menores) ✅ 69 · Lote 8 (sapienciais curtos) ✅ 71 · Lote 9 (Isaías, Lamentações, Baruc, Daniel) ✅ 93 · Lote 10 (Gênesis, Êxodo) ✅ 130 · Lote 11 (Jeremias, Ezequiel) ✅ 115 · Lote 12 (Jó, Eclesiástico) ✅ 139 · Lote 13 (Josué, Juízes, 1–2 Samuel) ✅ 123 · Lote 14 (1–2 Reis, 1–2 Macabeus) ✅ 110 · Lote 15 (Levítico, Números, Deuteronômio) ✅ 100 · Lote 16 (1–2 Crônicas, Esdras, Neemias) ✅ 84, por episódio. Bíblia inteira coberta por episódio (1828; Judite 16, Ester 16, Atos 36, Jó 45, Baruc 7 e Apocalipse 23 refeitos por capítulo em 2026-11-22); revisão de granularidade dos Lotes 7 a 9 concluída.** Fora dos Evangelhos não há Catena: `padres` fica `[]` (decidido). Para cada livro: criar `scripts/pericopes/{ID}.txt`, rodar `index {ID}`, escrever os JSON e `check {ID}`.
2. Dica de fidelidade: os excertos de `contexto` com MAX vêm truncados; para sintetizar um excerto além do trecho visível, conferir o texto integral em `docs/data/catena/{ID}.json` (blocos[].trechos[i].texto).
   - **Atenção (Mateus)**: a Catena de MAT usa a numeração moderna, sem mapa. Divergências com Matos Soares: 5,4↔5,5 (mansos/choram invertidos) e o capítulo 17 a partir de ~17,15 (Vulgata une versículos). Ancorar cada Padre pelo conteúdo, não pelo número do bloco.
3. **Fase 5 (aba Hoje) feita.** Pendente dela: teste num celular. Lectio escrita do ano C (a partir de 28/11/2027) quando chegar a hora: `node scripts/lectio.mjs lista 2027-11-28 2028-11-30`.
4. **Agora: Fase 6 (contexto histórico dos Evangelhos), a partir da etapa 6.0.**
5. Depois: fase 1.2 (CIC) e 1.3 (Lecionário, campo `usos`).

Fase 1.2, quando chegar a hora: encontrar uma fonte confiável do "Index of Citations" do Catecismo (vatican.va ou equivalente), extrair por script, aplicar o mapa de versificação e validar com casos conhecidos: Lc 15,11-32 → 1439; Mt 5,8 → 2518–2519; Mt 5,9 → 2305.
