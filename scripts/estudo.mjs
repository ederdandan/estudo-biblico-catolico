#!/usr/bin/env node
// Ferramentas da camada de estudo por perícopes.
//
//   node scripts/estudo.mjs index MRK          gera docs/data/estudo/MRK/index.json a partir de scripts/pericopes/MRK.txt
//   node scripts/estudo.mjs contexto MRK 10.46 imprime o texto Matos Soares + trechos da Catena da perícope
//   node scripts/estudo.mjs check [MRK]        valida índice e arquivos de estudo
//   node scripts/estudo.mjs status [MRK]       lista perícopes feitas / pendentes / revisadas
//   node scripts/estudo.mjs contexto-hist MRK 5.1   base histórica da perícope (Theographic, OpenBible, Easton, Josefo)
//   node scripts/estudo.mjs check-contexto [MRK]    valida docs/data/contexto/ (status-contexto mostra a próxima)

import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'docs', 'data');
const EST = join(DATA, 'estudo');
const json = async (p) => JSON.parse(await readFile(p, 'utf8'));

const ABBR = Object.fromEntries((await json(join(DATA, 'index.json'))).books.map((b) => [b.id, b.abbrev]));
const cmp = (a, b) => a.c - b.c || a.v - b.v;
const fmt = (id, ini, fim) =>
  `${ABBR[id] || id} ${ini.c},${ini.v}` + (cmp(ini, fim) === 0 ? '' : ini.c === fim.c ? `-${fim.v}` : `–${fim.c},${fim.v}`);
const pid = (id, ini) => `${id}.${ini.c}.${ini.v}`;
const file = (id, ini) => join(EST, id, `${ini.c}.${ini.v}.json`);

async function parseDivision(id) {
  const txt = await readFile(join(ROOT, 'scripts', 'pericopes', `${id}.txt`), 'utf8');
  const out = [];
  let secao = null;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || (line.startsWith('#') && !line.startsWith('## '))) continue;
    if (line.startsWith('## ')) { secao = line.slice(3).trim(); continue; }
    const m = line.match(/^(\d+):(\d+)-(\d+):(\d+)\s*\|\s*(.+)$/);
    if (!m) throw new Error(`linha inválida: ${line}`);
    const ini = { c: +m[1], v: +m[2] }, fim = { c: +m[3], v: +m[4] };
    out.push({ id: pid(id, ini), titulo: m[5].trim(), secao, referencia: fmt(id, ini, fim), ini, fim });
  }
  return out;
}

// Cobertura: perícopes contíguas, sem lacuna nem sobreposição, do 1,1 ao último versículo.
function checkCoverage(id, list, bible, errs) {
  let exp = { c: 1, v: 1 };
  const next = (p) => (p.v < bible[p.c - 1].length ? { c: p.c, v: p.v + 1 } : { c: p.c + 1, v: 1 });
  for (const p of list) {
    if (cmp(p.ini, exp) !== 0) errs.push(`${id}: esperava início em ${exp.c}:${exp.v}, veio ${p.ini.c}:${p.ini.v} (${p.titulo})`);
    if (cmp(p.fim, p.ini) < 0) errs.push(`${p.id}: fim antes do início`);
    if (p.fim.c > bible.length || p.fim.v > bible[p.fim.c - 1].length) errs.push(`${p.id}: fim fora do livro`);
    exp = next(p.fim);
  }
  if (exp.c !== bible.length + 1) errs.push(`${id}: a divisão termina antes do fim do livro (${exp.c}:${exp.v})`);
}

const inRange = (p, c, v) => cmp(p.ini, { c, v }) <= 0 && cmp({ c, v }, p.fim) <= 0;
const overlaps = (a, b) => cmp(a.ini, b.fim) <= 0 && cmp(b.ini, a.fim) <= 0;

async function catenaFor(id, per) {
  const p = join(DATA, 'catena', `${id}.json`);
  if (!existsSync(p)) return [];
  const cat = await json(p);
  return cat.blocos.filter((b) => overlaps(b, per));
}

async function cmdIndex(id) {
  const bible = await json(join(DATA, 'books', `${id}.json`));
  const list = await parseDivision(id);
  const errs = [];
  checkCoverage(id, list, bible, errs);
  if (errs.length) { errs.forEach((e) => console.error('✗', e)); process.exit(1); }
  await mkdir(join(EST, id), { recursive: true });
  const secoes = [...new Set(list.map((p) => p.secao))];
  await writeFile(join(EST, id, 'index.json'), JSON.stringify({ livro: id, secoes, pericopes: list }, null, 1));
  // Lista de livros com estudo, para o app não buscar índices que não existem.
  const livros = (await readdir(EST, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  await writeFile(join(EST, 'livros.json'), JSON.stringify(livros));
  console.log(`${id}: ${list.length} perícopes em ${secoes.length} seções → docs/data/estudo/${id}/index.json`);
}

const PRIOR = ['Crisóstomo', 'Agostinho', 'Jerônimo', 'Gregório', 'Ambrósio', 'Hilário', 'Leão', 'Beda', 'Orígenes', 'Cirilo', 'Remígio', 'Rábano'];

async function cmdContexto(id, key) {
  const [c, v] = key.split(/[.:,]/).map(Number);
  const idx = await json(join(EST, id, 'index.json'));
  const per = idx.pericopes.find((p) => p.ini.c === c && p.ini.v === v) || idx.pericopes.find((p) => inRange(p, c, v));
  if (!per) throw new Error('perícope não encontrada');
  const bible = await json(join(DATA, 'books', `${id}.json`));
  const i = idx.pericopes.indexOf(per);
  console.log(`# ${per.id} · ${per.referencia} · ${per.titulo}`);
  console.log(`Seção: ${per.secao}`);
  console.log(`Anterior: ${idx.pericopes[i - 1]?.titulo || '—'} · Próxima: ${idx.pericopes[i + 1]?.titulo || '—'}\n`);
  console.log('## Texto (Matos Soares)');
  for (let ch = per.ini.c; ch <= per.fim.c; ch++) {
    const a = ch === per.ini.c ? per.ini.v : 1;
    const z = ch === per.fim.c ? per.fim.v : bible[ch - 1].length;
    for (let vv = a; vv <= z; vv++) console.log(`${ch}:${vv} ${bible[ch - 1][vv - 1]}`);
  }
  for (const b of await catenaFor(id, per)) {
    console.log(`\n## Catena ${b.catena} (Matos Soares ${b.ini.c}:${b.ini.v}–${b.fim.c}:${b.fim.v})`);
    // Trechos longos são cortados (MAX caracteres) para economizar tokens; a ideia central vem no início.
    const MAX = +(process.env.MAX || 700);
    const cut = (s) => (s.length > MAX ? s.slice(0, MAX) + '…' : s);
    // PER (opcional): no máximo PER trechos por bloco, priorizando os grandes Padres; os índices #k ficam os originais.
    const PER = +(process.env.PER || 0);
    const rank = (a) => { const r = PRIOR.findIndex((p) => a.includes(p)); return (r < 0 ? PRIOR.length : r) + (a.startsWith('Pseudo') ? 6 : 0); };
    let keep = b.trechos.map((t, k) => k);
    if (PER && keep.length > PER) keep = keep.sort((x, y) => rank(b.trechos[x].autor) - rank(b.trechos[y].autor) || x - y).slice(0, PER).sort((x, y) => x - y);
    for (const k of keep) { const t = b.trechos[k]; console.log(`[${b.catena}#${k}] ${t.autor}${t.obra ? ` (${t.obra})` : ''}: ${cut(t.texto)}`); }
    if (keep.length < b.trechos.length) console.log(`(+${b.trechos.length - keep.length} trechos omitidos)`);
  }
}

// ---------------------------------------------------------------------------
// Fase 6: contexto histórico. Imprime só material verificável: a IA escreve
// docs/data/contexto/{ID}/{c}.{v}.json usando apenas o que sai aqui.
// ---------------------------------------------------------------------------

const CBASE = join(ROOT, 'scripts', 'contexto-base');
const CTX = join(DATA, 'contexto');
const SEM_EASTON = new Set(['Jesus Christ', 'God', 'Holy Spirit']);
// Nome do Theographic/OpenBible → grafia de Whiston (chaves do índice de Josefo).
const WHISTON = {
  'Herod Antipas': 'Herod', Herod: 'Herod', Herodias: 'Herodias', 'Daughter of Herodias': 'Salome', Salome: 'Salome',
  Archelaus: 'Archelaus', 'Pontius Pilate': 'Pilate', Caiaphas: 'Caiaphas', Annas: 'Ananus', Cyrenius: 'Cyrenius',
  Lysanias: 'Lysanias', Abilene: 'Abila', Tiberius: 'Tiberius', Augustus: 'Augustus', 'John the Baptist': 'Baptist',
  'Mount Gerizim': 'Gerizzim', Capernaum: 'Capharnaum', Bethsaida: 'Bethsaida', Tiberias: 'Tiberias',
  'Sea of Tiberias': 'Tiberias', Gennesaret: 'Gennesareth', Gadara: 'Gadara', Gerasa: 'Gerasa', Decapolis: 'Decapolis',
  Jericho: 'Jericho', Samaria: 'Samaria', Idumea: 'Idumea', Trachonitis: 'Trachonitis', Ituraea: 'Iturea',
  Siloam: 'Siloam', 'Mount of Olives': 'Olives', Kidron: 'Cedron', 'Brook Kidron': 'Cedron', Tyre: 'Tyre',
  Sidon: 'Sidon', 'Caesarea Philippi': 'Cesarea', Cana: 'Cana', Emmaus: 'Emmaus', Bethlehem: 'Bethlehem',
  // Atos
  'Herod Agrippa I': 'Agrippa', Agrippa: 'Agrippa', Felix: 'Felix', 'Portius Festus': 'Festus', 'Claudius (4th Roman Emperor)': 'Claudius',
  Theudas: 'Theudas', 'Judas (of Galilee)': 'Judas the Galilean', 'Ananias (High Priest)': 'Ananias', Drusilla: 'Drusilla',
  Bernice: 'Bernice', Gamaliel: 'Gamaliel', Caesarea: 'Cesarea', Joppa: 'Joppa', Damascus: 'Damascus', Tarsus: 'Tarsus',
  Lydda: 'Lydda', Lod: 'Lydda', Gaza: 'Gaza', Azotus: 'Azotus', Ashdod: 'Azotus', Antipatris: 'Antipatris', Aphek: 'Antipatris',
  Cyprus: 'Cyprus', 'Antioch (Syria)': 'Antioch', Antioch: 'Antioch', Alexandria: 'Alexandria', Ptolemais: 'Ptolemais',
  Seleucia: 'Seleucia', Puteoli: 'Puteoli', Crete: 'Crete', Athens: 'Athens', Ephesus: 'Ephesus', Rome: 'Rome',
  // Epístolas e Apocalipse
  Laodicea: 'Laodicea', Pergamum: 'Pergamus', Galatia: 'Galatia', Corinth: 'Corinth', Philippi: 'Philippi',
  Spain: 'Spain', Dalmatia: 'Dalmatia', Melchisedec: 'Melchisedec', Balaam: 'Balaam', 'Korah (Levite)': 'Corah', Rahab: 'Rahab',
  Jephthah: 'Jephtha', Gideon: 'Gideon', Samson: 'Samson', 'Enoch (father of Methuselah)': 'Enoch',
};
// Palavras do Matos Soares (já sem acento) → chave de Josefo.
const TEMAS = [
  [/\bfariseu/, 'Pharisees'], [/\bsaduceu/, 'Sadducees'], [/\bsamarit/, 'Samaritans'], [/\bpublican/, 'publican'],
  [/\btribut/, 'tribute'], [/\brecenseamento|\bcenso\b/, 'taxing'], [/\bpascoa\b/, 'Passover'],
  [/\btabernaculos\b/, 'feast of tabernacles'], [/\bdedicacao\b/, 'Lights'], [/\bpontific|sumo sacerdote|principe dos sacerdotes/, 'high priest'],
  [/\bsinedrio|\bconselho\b/, 'Sanhedrim'], [/\bcesar\b/, 'Caesar'], [/\btemplo\b/, 'Temple'], [/\bpretorio\b/, 'Antonia'],
  [/\bherodian/, 'Herod'],
  [/\bfome\b/, 'famine'], [/\begipcio\b/, 'Egyptian'], [/\bsicarios\b/, 'Sicarii'],
];
const foldPt = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

async function cmdContextoHist(id, key) {
  const [c, v] = key.split(/[.:,]/).map(Number);
  const baseP = join(CBASE, `${id}.json`);
  if (!existsSync(baseP)) throw new Error(`falta scripts/contexto-base/${id}.json: rode "node scripts/build-contexto.mjs base ${id}"`);
  const base = await json(baseP);
  const per = base.pericopes.find((p) => p.id === `${id}.${c}.${v}`) || base.pericopes.find((p) => p.versos.includes(`${c}:${v}`));
  if (!per) throw new Error('perícope não encontrada');
  const MAX = +(process.env.MAX || 600); // corte dos verbetes do Easton
  const JMAX = +(process.env.JMAX || 1200); // parágrafo maior que isso sai em recortes
  const JOS = +(process.env.JOS || 5); // quantos parágrafos de Josefo
  const cut = (s, n) => (s.length > n ? s.slice(0, n) + '…' : s);
  const books = {};
  const ms = async (B, k) => {
    books[B] ||= await json(join(DATA, 'books', `${B}.json`));
    const [cc, vv] = k.split(':').map(Number);
    return books[B][cc - 1]?.[vv - 1] ?? '';
  };
  const out = (s = '') => console.log(s);
  // CURTO=1: sem texto bíblico, paralelos só como referência, pessoas da tabela padrão sem verbete, Josefo sem ruído.
  const CURTO = !!process.env.CURTO;
  const padrao = CURTO ? new Set(Object.values(await json(join(ROOT, 'scripts', 'contexto-pessoas.json'))).map((t) => t.fonte).filter(Boolean)) : new Set();

  out(`# ${per.id} · ${per.referencia} · ${per.titulo}`);
  if (!CURTO) {
    out('Regra: toda frase aponta para um trecho impresso aqui. `original` = cópia exata (substring) do texto entre «».\n');
    out('## Texto (Matos Soares)');
    for (const k of per.versos) out(`${k} ${await ms(id, k)}`);
  }

  out('\n## Quando (Theographic: estimativas, sempre "c.")');
  for (const e of per.eventos) {
    out(`- [${e.fonte}] ano ${e.ano ?? '?'} · duração ${e.duracao ?? '?'} · versos ${e.versos.join(' ')} (${e.total_versos} no total, com os paralelos)`);
  }
  if (!per.eventos.length) out('- (nenhum evento)');
  out(`- ano marcado nos versículos: ${Object.entries(per.anos_versos).map(([a, vs]) => `${a} (${vs.length} v.)`).join(' · ') || '—'}`);

  const paralelos = {};
  for (const e of per.eventos) for (const [B, vs] of Object.entries(e.paralelos || {})) for (const k of vs) (paralelos[B] ||= new Set()).add(k);
  if (Object.keys(paralelos).length) {
    out('\n## Paralelos no Matos Soares (pelos eventos do Theographic; citar como "ms:MAT 8:28")');
    // PAR (opcional): no máximo PAR versículos por livro paralelo; os demais só como referência.
    const PAR = CURTO ? 0 : +(process.env.PAR || 0);
    if (CURTO) { for (const [B, set] of Object.entries(paralelos)) out(`${B}: ${[...set].join(' ')}`); }
    else
    for (const [B, set] of Object.entries(paralelos)) {
      const ks = [...set];
      for (const k of PAR ? ks.slice(0, PAR) : ks) out(`[ms:${B} ${k}] ${await ms(B, k)}`);
      if (PAR && ks.length > PAR) out(`  (+${ks.length - PAR} versículos de ${B}: ${ks.slice(PAR).join(' ')})`);
    }
  }

  out('\n## Onde');
  for (const l of per.lugares) {
    const o = l.openbible;
    out(`- ${l.nome ?? '?'} (${l.en}) · versos ${l.versos.join(' ')} · ${l.tipo ?? ''} [${l.fonte}]`);
    if (o) out(`    [${o.fonte}] identificação: ${o.ident ?? '—'} · lat ${o.lat} lon ${o.lon}${o.outras.length ? ` · outras: ${o.outras.join('; ')}` : ''}`);
    for (const e of l.easton) out(`    [${e.fonte}] «${cut(e.texto, MAX)}»`);
  }
  const jaOB = new Set(per.lugares.map((l) => l.openbible?.fonte).filter(Boolean));
  const alt = (o) => (o.alternativa_de ? ` (leitura alternativa ao lugar ${o.alternativa_de}, segundo o OpenBible)` : '');
  for (const o of per.openbible.filter((x) => !jaOB.has(x.fonte) || x.alternativa_de))
    out(`- ${o.nome ?? '?'}${alt(o)} [${o.fonte}] · versos ${o.versos.join(' ')} · identificação: ${o.ident ?? '—'} · lat ${o.lat} lon ${o.lon}${o.outras.length ? ` · outras: ${o.outras.join('; ')}` : ''}`);
  if (!per.lugares.length && !per.openbible.length) out('- (nenhum lugar)');
  for (const o of per.openbible_paralelos || [])
    out(`- (só nos paralelos ${o.refs.join(', ')}) ${o.nome ?? '?'}${alt(o)} [${o.fonte}] · identificação: ${o.ident ?? '—'} · lat ${o.lat} lon ${o.lon}`);

  out('\n## Quem');
  for (const p of per.pessoas) {
    out(`- ${p.nome ?? '?'} (${p.en}) · versos ${p.versos.join(' ')} [${p.fonte}]`);
    if (!SEM_EASTON.has(p.en)) for (const e of p.easton) out(padrao.has(e.fonte) ? `    [${e.fonte}] (na tabela padrão)` : `    [${e.fonte}] «${cut(e.texto, MAX)}»`);
  }
  if (!per.pessoas.length) out('- (ninguém marcado)');

  // Josefo: parágrafos que citam os nomes e temas da perícope, os mais específicos primeiro.
  const jos = await json(join(CBASE, 'josefo.json'));
  const texto = foldPt((await Promise.all(per.versos.map((k) => ms(id, k)))).join(' '));
  const chaves = new Set();
  for (const x of [...per.pessoas, ...per.lugares, ...per.openbible]) {
    const en = String(x.en).replace(/ \d+$/, '');
    if (WHISTON[en]) chaves.add(WHISTON[en]);
  }
  for (const [re, k] of TEMAS) if (re.test(texto)) chaves.add(k);
  const score = new Map();
  for (const k of chaves) {
    const ids = jos.indice[k] || [];
    for (const pid of ids) {
      const s = score.get(pid) || { n: 0, ks: [] };
      s.n += 1 / ids.length;
      s.ks.push(k);
      score.set(pid, s);
    }
  }
  // Desempate: parágrafos da época do NT (Antiguidades 14–20 e Guerra) antes dos demais.
  const era = (pid) => (pid.startsWith('Guerra') || +pid.split(/[ .]/)[1] >= 14 ? 1 : 0);
  // Parágrafos de referência de cada tema (a descrição das seitas etc.) vêm antes de tudo.
  const PREFER = {
    Pharisees: ['Ant 18.1.3', 'Guerra 2.8.14'], Sadducees: ['Ant 18.1.4', 'Guerra 2.8.14'], Essens: ['Ant 18.1.5'],
    Samaritans: ['Ant 11.8.6'], taxing: ['Ant 18.1.1'], Cyrenius: ['Ant 18.1.1'], Pilate: ['Ant 18.3.1', 'Ant 18.3.2', 'Guerra 2.9.2'],
    Caiaphas: ['Ant 18.2.2', 'Ant 18.4.3'], Ananus: ['Ant 18.2.1', 'Ant 18.2.2'], Archelaus: ['Ant 17.13.2'],
    // Atos
    Theudas: ['Ant 20.5.1'], 'Judas the Galilean': ['Ant 18.1.1', 'Ant 20.5.2'], famine: ['Ant 20.2.5', 'Ant 20.5.2'],
    Egyptian: ['Ant 20.8.6', 'Guerra 2.13.5'], Sicarii: ['Guerra 2.13.3'], Felix: ['Ant 20.7.1', 'Ant 20.8.5'],
    Festus: ['Ant 20.8.9'], Drusilla: ['Ant 20.7.2'], Ananias: ['Ant 20.5.2', 'Ant 20.9.2'], Agrippa: ['Ant 19.8.2'],
  };
  const pref = new Set([...chaves].flatMap((k) => PREFER[k] || []));
  for (const pid of pref) if (jos.paragrafos[pid] && !score.has(pid)) score.set(pid, { n: 0, ks: [...chaves].filter((k) => PREFER[k]?.includes(pid)) });
  // Parágrafos que só batem por palavra genérica e nunca serviram (CURTO=1 os descarta).
  const RUIDO = new Set(['Guerra 4.4.7', 'Ant 12.5.5', 'Ant 14.1.2', 'Ant 14.1.3', 'Ant 14.4.4', 'Ant 14.4.5', 'Ant 14.5.4', 'Ant 14.7.3', 'Ant 14.10.3', 'Ant 15.3.9', 'Ant 15.6.5', 'Ant 16.1.2', 'Ant 16.2.4', 'Guerra 1.3.5', 'Guerra 3.9.7', 'Ant 12.8.1']);
  if (CURTO) for (const pid of RUIDO) score.delete(pid);
  const top = [...score].sort((a, b) => pref.has(b[0]) - pref.has(a[0]) || b[1].ks.length - a[1].ks.length || era(b[0]) - era(a[0]) || b[1].n - a[1].n).slice(0, JOS);
  out(`\n## Josefo (Whiston; chaves: ${[...chaves].join(', ') || '—'}) · [colchetes] = acréscimo do tradutor`);
  // Parágrafo longo: recortes (substrings exatas) em volta de cada chave, separados por " … ".
  const trechos = (t, ks) => {
    if (t.length <= JMAX) return `«${t}»`;
    const W = 280;
    const win = [[0, 200]];
    for (const k of ks) {
      const re = new RegExp(`\\b${k}`, k[0] === k[0].toUpperCase() ? 'g' : 'gi');
      let m, n = 0;
      while ((m = re.exec(t)) && n++ < 2) win.push([Math.max(0, m.index - W), Math.min(t.length, m.index + W)]);
    }
    win.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const w of win) {
      if (merged.length && w[0] <= merged.at(-1)[1]) merged.at(-1)[1] = Math.max(merged.at(-1)[1], w[1]);
      else merged.push([...w]);
    }
    return merged.map(([a, b]) => `«${t.slice(a, b)}»`).join(' … ');
  };
  for (const [pid, s] of top) out(`- [josefo:${pid}] (${s.ks.join(', ')}) ${trechos(jos.paragrafos[pid], s.ks)}`);
  if (!top.length) out('- (nenhum parágrafo)');
  out(`\nArquivo: docs/data/contexto/${id}/${per.versos[0].replace(':', '.')}.json · depois: node scripts/estudo.mjs check-contexto ${id}`);
}

// Validador da aba Contexto (etapa 6.5). Confere cada fato contra as fontes baixadas.
const ORIGENS_CTX = new Set(['fonte', 'calculo', 'ia+fonte']);
let FONTES = null;
async function fontesCtx() {
  if (FONTES) return FONTES;
  const { VENDOR, cleanDict } = await import('./build-contexto.mjs');
  if (!existsSync(join(VENDOR, 'theographic', 'people.json'))) throw new Error('faltam as fontes: node scripts/build-contexto.mjs fetch');
  const th = async (f) => json(join(VENDOR, 'theographic', `${f}.json`));
  const [people, places, events, easton] = await Promise.all(['people', 'places', 'events', 'easton'].map(th));
  const count = {};
  for (const e of easton) count[e.fields.dictLookup] = (count[e.fields.dictLookup] || 0) + 1;
  const ob = (await readFile(join(VENDOR, 'openbible', 'ancient.jsonl'), 'utf8')).trim().split('\n').map((l) => JSON.parse(l));
  const jos = await json(join(CBASE, 'josefo.json'));
  FONTES = {
    cleanDict,
    event: new Map(events.map((e) => [e.fields.title, e.fields])),
    person: new Map(people.map((p) => [p.fields.slug, p.fields])),
    place: new Map(places.map((p) => [p.fields.slug, p.fields])),
    easton: new Map(easton.map((e) => [count[e.fields.dictLookup] > 1 ? `${e.fields.dictLookup}#${e.fields.itemNum}` : e.fields.dictLookup, cleanDict(e.fields.dictText)])),
    openbible: new Map(ob.map((x) => {
      const r = x.identifications?.[0]?.resolutions?.[0];
      const [lon, lat] = (r?.lonlat || '').split(',').map(Number);
      return [x.friendly_id, { lat, lon, ident: cleanDict(x.identifications?.[0]?.description || '') }];
    })),
    josefo: jos.paragrafos,
  };
  return FONTES;
}

const haversine = (a, b) => {
  const R = 6371, rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

async function checkContexto(id, errs, stats) {
  const dir = join(CTX, id);
  const idx = await json(join(EST, id, 'index.json'));
  const files = new Set(existsSync(dir) ? (await readdir(dir)).filter((f) => f.endsWith('.json')) : []);
  if (!files.size) { stats.pendentes = idx.pericopes.length; return; }
  const F = await fontesCtx();
  const bibles = {};
  const verse = async (B, c, v) => {
    if (!existsSync(join(DATA, 'books', `${B}.json`))) return null;
    bibles[B] ||= await json(join(DATA, 'books', `${B}.json`));
    return bibles[B][c - 1]?.[v - 1] ?? null;
  };
  // Texto de uma fonte citada, ou null se ela não existe.
  const textoFonte = async (src) => {
    const m = /^([a-z]+):(.+)$/.exec(String(src));
    if (!m) return null;
    const [, tipo, ref] = m;
    if (tipo === 'easton') return F.easton.get(ref) ?? null;
    if (tipo === 'josefo') return F.josefo[ref] ?? null;
    if (tipo === 'openbible') { const o = F.openbible.get(ref); return o ? o.ident : null; }
    if (tipo === 'ms') { const r = /^([1-3A-Z]{3}) (\d+):(\d+)$/.exec(ref); return r ? verse(r[1], +r[2], +r[3]) : null; }
    if (tipo === 'theographic') {
      const [kind, ...rest] = ref.split('/');
      const k = rest.join('/');
      const rec = kind === 'event' ? F.event.get(k) : kind === 'person' ? F.person.get(k) : kind === 'place' ? F.place.get(k) : null;
      return rec ? (rec.title || rec.displayTitle || k) : null;
    }
    return null;
  };
  const fold12 = (s) => foldPt(String(s)).replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter(Boolean);

  for (const per of idx.pericopes) {
    const f = `${per.ini.c}.${per.ini.v}.json`;
    if (!files.has(f)) { stats.pendentes++; continue; }
    files.delete(f);
    stats.feitas++;
    const e = (msg) => errs.push(`contexto ${per.id}: ${msg}`);
    let d;
    try { d = await json(join(dir, f)); } catch (x) { e(`JSON inválido (${x.message})`); continue; }
    if (d.revisado === true) stats.revisadas++;
    if (d.id !== per.id) e(`id "${d.id}" ≠ "${per.id}"`);
    if (typeof d.revisado !== 'boolean') e('revisado deve ser boolean');
    const extra = Object.keys(d).filter((k) => !['id', 'quando', 'lugares', 'pessoas', 'curiosidades', 'revisado'].includes(k));
    if (extra.length) e(`campos desconhecidos: ${extra.join(', ')}`);

    // 12 palavras seguidas iguais ao texto bíblico da perícope = cópia do texto (não permitido).
    const msWords = [];
    for (let c = per.ini.c; c <= per.fim.c; c++) {
      const last = c === per.fim.c ? per.fim.v : (bibles[id] ||= await json(join(DATA, 'books', `${id}.json`)))[c - 1].length;
      for (let v = c === per.ini.c ? per.ini.v : 1; v <= last; v++) msWords.push(...fold12(await verse(id, c, v)));
    }
    const grams = new Set();
    for (let i = 0; i + 12 <= msWords.length; i++) grams.add(msWords.slice(i, i + 12).join(' '));
    const semCopia = (campo, s) => {
      const w = fold12(s);
      for (let i = 0; i + 12 <= w.length; i++) if (grams.has(w.slice(i, i + 12).join(' '))) return e(`${campo}: copia o texto bíblico (12+ palavras seguidas)`);
    };
    const versosOk = (campo, vs) => {
      if (!Array.isArray(vs) || !vs.length) return e(`${campo}: versos ausentes`);
      for (const k of vs) {
        const m = /^(\d+):(\d+)$/.exec(k);
        if (!m || !inRange(per, +m[1], +m[2])) e(`${campo}: verso ${k} fora da perícope`);
      }
    };
    const fontesOk = async (campo, fonte) => {
      const list = [fonte].flat();
      if (!list.length || list.some((x) => typeof x !== 'string')) { e(`${campo}: fonte ausente`); return []; }
      const txts = [];
      for (const s of list) {
        const t = await textoFonte(s);
        if (t == null) e(`${campo}: fonte inexistente "${s}"`);
        else txts.push(t);
      }
      return txts;
    };
    const originalOk = (campo, original, txts, exigido) => {
      if (original == null) { if (exigido) e(`${campo}: falta "original" (origem ia+fonte/fonte)`); return; }
      if (typeof original !== 'string' || original.length < 8) return e(`${campo}: original inválido`);
      if (!txts.some((t) => t.includes(original))) e(`${campo}: original não é trecho exato da fonte: «${original.slice(0, 80)}»`);
    };

    // Quando
    if (d.quando != null) {
      const q = d.quando;
      if (!Number.isInteger(q.ano) || typeof q.aprox !== 'boolean') e('quando: ano (inteiro) e aprox (boolean)');
      const ev = /^theographic:event\/(.+)$/.exec(q.fonte || '');
      const rec = ev && F.event.get(ev[1]);
      if (!rec) e(`quando: fonte deve ser um evento do Theographic ("${q.fonte}")`);
      else if (Number(rec.startDate) !== q.ano) e(`quando: ano ${q.ano} ≠ ${rec.startDate} da fonte`);
      if (q.nota != null && typeof q.nota !== 'string') e('quando.nota: texto ou null');
    }

    // Onde
    for (const [i, l] of (d.lugares || []).entries()) {
      const campo = `lugares[${i}] ${l.nome}`;
      if (!l.nome) e(`${campo}: nome ausente`);
      versosOk(campo, l.versos);
      await fontesOk(campo, l.fonte);
      const ob = /^openbible:(.+)$/.exec(l.fonte || '');
      if (ob) {
        const o = F.openbible.get(ob[1]);
        if (o && (l.lat !== o.lat || l.lon !== o.lon)) e(`${campo}: coordenadas ≠ OpenBible (${o.lat}, ${o.lon})`);
        if (o && l.ident != null && l.ident !== o.ident) e(`${campo}: ident "${l.ident}" ≠ "${o.ident}"`);
      } else if (l.lat != null || l.lon != null) e(`${campo}: coordenadas só com fonte openbible`);
    }

    // Quem
    for (const [i, p] of (d.pessoas || []).entries()) {
      const campo = `pessoas[${i}] ${p.nome}`;
      if (!p.nome) e(`${campo}: nome ausente`);
      versosOk(campo, p.versos);
      if (!ORIGENS_CTX.has(p.origem) || p.origem === 'calculo') e(`${campo}: origem deve ser fonte ou ia+fonte`);
      if (typeof p.resumo !== 'string' || p.resumo.length < 10) e(`${campo}: resumo ausente`);
      const txts = await fontesOk(campo, p.fonte);
      originalOk(campo, p.original, txts, true);
      semCopia(campo, p.resumo);
    }

    // Curiosidades
    const cur = d.curiosidades || [];
    if (!Array.isArray(cur) || cur.length > 4) e('curiosidades: lista de 0 a 4');
    for (const [i, c] of cur.entries()) {
      const campo = `curiosidades[${i}] ${c.titulo}`;
      if (!c.titulo || typeof c.texto !== 'string' || c.texto.length < 20) e(`${campo}: titulo e texto`);
      if (!ORIGENS_CTX.has(c.origem)) e(`${campo}: origem "${c.origem}" (use fonte, calculo ou ia+fonte)`);
      const txts = await fontesOk(campo, c.fonte);
      originalOk(campo, c.original, txts, c.origem !== 'calculo');
      semCopia(campo, c.texto);
      // Distância: confere com as coordenadas de duas fontes openbible.
      const km = /(\d+(?:,\d)?)\s*km/.exec(c.texto || '');
      const obs = [c.fonte].flat().map((s) => /^openbible:(.+)$/.exec(s)?.[1]).filter(Boolean).map((x) => F.openbible.get(x)).filter(Boolean);
      if (c.origem === 'calculo' && km) {
        if (obs.length !== 2) e(`${campo}: distância precisa de exatamente duas fontes openbible`);
        else {
          const real = Math.round(haversine(obs[0], obs[1]) * 10) / 10;
          if (Math.abs(real - Number(km[1].replace(',', '.'))) > 0.05) e(`${campo}: distância ${km[1]} km ≠ ${String(real).replace('.', ',')} km`);
        }
      }
    }
    if (!d.quando && !(d.lugares || []).length && !(d.pessoas || []).length && !cur.length) e('arquivo vazio: sem dado nenhum, não crie o arquivo');
  }
  for (const f of files) errs.push(`contexto ${id}: arquivo sem perícope no índice: ${f}`);
}

const ORIGENS = new Set(['ia', 'ia+fonte', 'fonte', 'tabela', 'indice']);

async function checkBook(id, errs, stats) {
  const idx = await json(join(EST, id, 'index.json'));
  const bible = await json(join(DATA, 'books', `${id}.json`));
  checkCoverage(id, idx.pericopes, bible, errs);
  const fresh = await parseDivision(id).catch(() => null);
  if (fresh && JSON.stringify(fresh) !== JSON.stringify(idx.pericopes)) errs.push(`${id}: index.json desatualizado; rode "index ${id}"`);
  const catena = existsSync(join(DATA, 'catena', `${id}.json`)) ? (await json(join(DATA, 'catena', `${id}.json`))).blocos : [];
  const byRef = new Map(catena.map((b) => [b.catena, b]));
  const files = new Set((await readdir(join(EST, id))).filter((f) => f !== 'index.json'));

  for (const per of idx.pericopes) {
    const f = `${per.ini.c}.${per.ini.v}.json`;
    if (!files.has(f)) { stats.pendentes++; continue; }
    files.delete(f);
    stats.feitas++;
    const e = (m) => errs.push(`${per.id}: ${m}`);
    let d;
    try { d = await json(join(EST, id, f)); } catch (x) { e(`JSON inválido (${x.message})`); continue; }
    if (d.revisado === true) stats.revisadas++;
    for (const k of ['id', 'titulo', 'secao', 'referencia']) if (d[k] !== per[k]) e(`${k} difere do índice ("${d[k]}" ≠ "${per[k]}")`);
    if (JSON.stringify(d.ini) !== JSON.stringify(per.ini) || JSON.stringify(d.fim) !== JSON.stringify(per.fim)) e('ini/fim difere do índice');
    if ('versiculos' in d || 'texto' in d) e('o arquivo não pode conter texto bíblico');
    const S = d.quatro_sentidos || {};
    for (const k of ['literal', 'alegorico', 'moral', 'anagogico']) if (typeof S[k] !== 'string' || S[k].length < 80) e(`quatro_sentidos.${k} ausente ou curto`);
    const L = d.lectio_divina || {};
    if (typeof L.lectio_resumo !== 'string' || L.lectio_resumo.length < 60) e('lectio_resumo ausente ou curto');
    if (!Array.isArray(L.meditatio_perguntas) || L.meditatio_perguntas.length < 2) e('meditatio_perguntas: mínimo 2');
    if (typeof L.oratio_guia !== 'string' || L.oratio_guia.length < 40) e('oratio_guia ausente ou curto');
    const C = L.contemplatio_foco || {};
    if (!C.texto || !C.ref) e('contemplatio_foco precisa de texto e ref');
    else {
      // A frase de contemplação deve ser citação literal de Matos Soares (trechos separados por "…").
      const m = String(C.ref).match(/(\d+),(\d+)(?:-(\d+))?/);
      const norm = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
      const src = m ? norm(bible[+m[1] - 1].slice(+m[2] - 1, +(m[3] || m[2])).join(' ')) : '';
      if (!m || C.texto.split('…').some((seg) => norm(seg) && !src.includes(norm(seg)))) e(`contemplatio_foco não é citação literal de ${C.ref}`);
    }
    if (!d.liturgia || typeof d.liturgia.tema_central !== 'string' || !Array.isArray(d.liturgia.usos)) e('liturgia.tema_central / usos');
    if (typeof d.revisado !== 'boolean') e('revisado deve ser boolean');

    for (const [k, a] of Object.entries(d.ancoras || {})) {
      const m = k.match(/^(\d+):(\d+)$/);
      if (!m || !inRange(per, +m[1], +m[2])) { e(`âncora ${k} fora da perícope`); continue; }
      if (!Array.isArray(a.cic) || a.cic.some((n) => !Number.isInteger(n) || n < 1 || n > 2865)) e(`${k}: cic inválido`);
      if (a.cic?.length) e(`${k}: cic deve ficar vazio até o índice do Catecismo (fase 1.2)`);
      for (const p of a.padres || []) {
        const [ref, n] = String(p.catena || '').split('#');
        const b = byRef.get(ref);
        const t = b?.trechos[+n];
        if (!t) { e(`${k}: referência à Catena inexistente "${p.catena}"`); continue; }
        if (t.autor !== p.autor) e(`${k}: ${p.catena} é de "${t.autor}", não de "${p.autor}"`);
        if (!overlaps(b, per)) e(`${k}: ${p.catena} não cobre esta perícope`);
        if (typeof p.sintese !== 'string' || p.sintese.length < 30) e(`${k}: síntese de ${p.autor} ausente ou curta`);
      }
      if (a.nota != null && (typeof a.nota.texto !== 'string' || !ORIGENS.has(a.nota.origem))) e(`${k}: nota precisa de {texto, origem}`);
    }
  }
  for (const f of files) errs.push(`${id}: arquivo sem perícope no índice: ${f}`);
}

async function books(arg) {
  if (arg) return [arg];
  if (!existsSync(EST)) return [];
  return (await readdir(EST, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
}

const [cmd, a1, a2] = process.argv.slice(2);
if (cmd === 'index') await cmdIndex(a1);
else if (cmd === 'contexto') await cmdContexto(a1, a2);
else if (cmd === 'contexto-hist') await cmdContextoHist(a1, a2);
else if (cmd === 'check-contexto' || cmd === 'status-contexto') {
  const errs = [];
  const ids = a1 ? [a1] : ['MRK', 'MAT', 'LUK', 'JHN', 'ACT', 'ROM', '1CO', '2CO', 'GAL', 'EPH', 'PHP', 'COL', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM', 'HEB', 'JAS', '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD', 'REV',
    'GEN', 'EXO', 'LEV', 'NUM', 'DEU', 'JOS', 'JDG', 'RUT', '1SA', '2SA', '1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'EST', 'JOB', 'PSA', 'PRO', 'ECC', 'SNG', 'ISA', 'JER', 'LAM', 'EZE', 'DAN', 'HOS', 'JOE', 'AMO', 'OBA', 'JON', 'MIC', 'NAH', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL'];
  for (const id of ids) {
    const stats = { feitas: 0, pendentes: 0, revisadas: 0 };
    await checkContexto(id, errs, stats);
    console.log(`contexto ${id}: ${stats.feitas} feitas · ${stats.pendentes} pendentes · ${stats.revisadas} revisadas`);
    if (cmd === 'status-contexto') {
      const idx = await json(join(EST, id, 'index.json'));
      const next = idx.pericopes.find((p) => !existsSync(join(CTX, id, `${p.ini.c}.${p.ini.v}.json`)));
      if (next) console.log(`  próxima: ${next.id} · ${next.referencia} · ${next.titulo}`);
    }
  }
  if (errs.length) { errs.forEach((e) => console.error('✗', e)); process.exit(1); }
  console.log('Contexto: tudo certo.');
}
else if (cmd === 'check' || cmd === 'status') {
  const errs = [];
  for (const id of await books(a1)) {
    const stats = { feitas: 0, pendentes: 0, revisadas: 0 };
    await checkBook(id, errs, stats);
    console.log(`${id}: ${stats.feitas} feitas · ${stats.pendentes} pendentes · ${stats.revisadas} revisadas`);
    if (cmd === 'status') {
      const idx = await json(join(EST, id, 'index.json'));
      const next = idx.pericopes.find((p) => !existsSync(file(id, p.ini)));
      if (next) console.log(`  próxima: ${next.id} · ${next.referencia} · ${next.titulo}`);
    }
  }
  if (errs.length) { errs.forEach((e) => console.error('✗', e)); process.exit(1); }
  console.log('Estudo: tudo certo.');
} else {
  console.log('uso: node scripts/estudo.mjs index|contexto|check|status …');
}
