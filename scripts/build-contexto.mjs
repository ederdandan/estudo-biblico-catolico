#!/usr/bin/env node
// Fase 6: contexto histórico dos Evangelhos, a partir de fontes públicas.
//
//   node scripts/build-contexto.mjs fetch        baixa as fontes, na versão fixada abaixo
//   node scripts/build-contexto.mjs base MRK     base por perícope (etapa 6.2)
//   node scripts/build-contexto.mjs josefo       índice de parágrafos de Josefo (etapa 6.3)
//
// Os downloads ficam em scripts/vendor/contexto/ (fora do git). A versão de cada fonte
// fica fixada aqui (commit SHA ou número do Gutenberg) e é gravada em versoes.json.

import { mkdir, writeFile, readFile, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const VENDOR = join(ROOT, 'scripts', 'vendor', 'contexto');

// Theographic Bible Metadata (CC BY-SA 4.0): pessoas, lugares, eventos, versículos e o Easton.
const THEO_SHA = '4886c5adb73e2237463cc35d3e97cb4a8614fabd';
// OpenBible.info Bible Geocoding Data (CC BY 4.0): identificação moderna e coordenadas.
const OB_SHA = '7eb18a5ee62f27b9b93bd6689ea272d76dd23b8f';
// Flávio Josefo, trad. William Whiston (domínio público), Project Gutenberg.
const GUTENBERG = { antiguidades: 2848, guerra: 2850 };

const SOURCES = [
  ...['verses', 'people', 'places', 'events', 'easton'].map((f) => ({
    file: `theographic/${f}.json`,
    url: `https://raw.githubusercontent.com/robertrouse/theographic-bible-metadata/${THEO_SHA}/json/${f}.json`,
  })),
  {
    file: 'openbible/ancient.jsonl',
    url: `https://raw.githubusercontent.com/openbibleinfo/Bible-Geocoding-Data/${OB_SHA}/data/ancient.jsonl`,
  },
  ...Object.entries(GUTENBERG).map(([nome, n]) => ({
    file: `josefo/${nome}.txt`,
    url: `https://www.gutenberg.org/cache/epub/${n}/pg${n}.txt`,
  })),
];

async function fetchAll(force) {
  for (const s of SOURCES) {
    const dest = join(VENDOR, s.file);
    if (!force) {
      try {
        const st = await stat(dest);
        if (st.size > 0) {
          console.log(`já existe  ${s.file} (${(st.size / 1e6).toFixed(1)} MB)`);
          continue;
        }
      } catch {}
    }
    process.stdout.write(`baixando   ${s.file} ... `);
    const r = await fetch(s.url);
    if (!r.ok) throw new Error(`${r.status} ${s.url}`);
    const buf = Buffer.from(await r.arrayBuffer());
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, buf);
    console.log(`${(buf.length / 1e6).toFixed(1)} MB`);
  }
  const versoes = {
    baixado: new Date().toISOString().slice(0, 10),
    theographic: { repo: 'robertrouse/theographic-bible-metadata', sha: THEO_SHA, licenca: 'CC BY-SA 4.0' },
    openbible: { repo: 'openbibleinfo/Bible-Geocoding-Data', sha: OB_SHA, licenca: 'CC BY 4.0' },
    josefo: { tradutor: 'William Whiston', gutenberg: GUTENBERG, licenca: 'domínio público' },
  };
  await writeFile(join(VENDOR, 'versoes.json'), JSON.stringify(versoes, null, 2) + '\n');
  console.log('OK: versões gravadas em scripts/vendor/contexto/versoes.json');
}

export const readJson = async (f) => JSON.parse(await readFile(join(VENDOR, f), 'utf8'));

// ---------------------------------------------------------------------------
// Etapa 6.2: base por perícope (sem IA)
// ---------------------------------------------------------------------------

export const BASE = join(ROOT, 'scripts', 'contexto-base');
const NOMES = join(ROOT, 'scripts', 'contexto-nomes.json');
const OSIS = {
  MAT: 'Matt', MRK: 'Mark', LUK: 'Luke', JHN: 'John', ACT: 'Acts',
  ROM: 'Rom', '1CO': '1Cor', '2CO': '2Cor', GAL: 'Gal', EPH: 'Eph', PHP: 'Phil', COL: 'Col',
  '1TH': '1Thess', '2TH': '2Thess', '1TI': '1Tim', '2TI': '2Tim', TIT: 'Titus', PHM: 'Phlm',
  HEB: 'Heb', JAS: 'Jas', '1PE': '1Pet', '2PE': '2Pet', '1JN': '1John', '2JN': '2John', '3JN': '3John',
  JUD: 'Jude', REV: 'Rev',
  // Antigo Testamento (Fase 7): só os protocanônicos; os deuterocanônicos não estão no Theographic.
  GEN: 'Gen', EXO: 'Exod', LEV: 'Lev', NUM: 'Num', DEU: 'Deut', JOS: 'Josh', JDG: 'Judg', RUT: 'Ruth',
  '1SA': '1Sam', '2SA': '2Sam', '1KI': '1Kgs', '2KI': '2Kgs', '1CH': '1Chr', '2CH': '2Chr', EZR: 'Ezra', NEH: 'Neh',
  EST: 'Esth', JOB: 'Job', PSA: 'Ps', PRO: 'Prov', ECC: 'Eccl', SNG: 'Song', ISA: 'Isa', JER: 'Jer', LAM: 'Lam',
  EZE: 'Ezek', DAN: 'Dan', HOS: 'Hos', JOE: 'Joel', AMO: 'Amos', OBA: 'Obad', JON: 'Jonah', MIC: 'Mic', NAH: 'Nah',
  HAB: 'Hab', ZEP: 'Zeph', HAG: 'Hag', ZEC: 'Zech', MAL: 'Mal',
};
const OSIS_RE = new RegExp(`^(${Object.values(OSIS).join('|')})\\.`);
const OSIS_ID = Object.fromEntries(Object.entries(OSIS).map(([k, v]) => [v, k]));
// O Theographic e o OpenBible numeram como a KJV (eng.vrs); versificacao.json parte da numeração
// moderna (hebraica no AT, org.vrs). No AT: KJV → hebraica (regras do eng.vrs, UBS, MIT) → Matos Soares.
// Títulos dos Salmos (v. 0 na KJV) não existem no Theographic; Dn 3,24-90 e Est 10,4–16,24 do MS
// (acréscimos gregos) ficam sem versículo do Theographic.
const UBS_ID = { EZK: 'EZE', JOL: 'JOE', NAM: 'NAH' };
let ENG = null;
export async function engToOrg() {
  if (ENG) return ENG;
  ENG = new Map(); // "ID c:v" KJV → [{c, v}] hebraico
  const txt = await readFile(join(ROOT, 'scripts', 'vendor', 'eng.vrs'), 'utf8');
  for (const l of txt.split(/\r?\n/)) {
    const m = l.match(/^([1-3A-Z]{3}) (\d+):(\d+)(?:-(\d+))? = \1 (\d+):(\d+)(?:-(\d+))?\s*$/);
    if (!m) continue;
    const B = UBS_ID[m[1]] || m[1];
    if (!OSIS[B]) continue;
    const [c, v1, v2, C, w1] = [m[2], m[3], m[4] || m[3], m[5], m[6]].map(Number);
    for (let v = v1; v <= v2; v++) {
      const k = `${B} ${c}:${v}`;
      (ENG.get(k) || ENG.set(k, []).get(k)).push({ c: C, v: w1 + (v - v1) });
    }
  }
  return ENG;
}
// Dn 3: a numeração moderna do versificacao.json (CNBB) segue a Vulgata em Dn 3, não a hebraica,
// então KJV Dn 3,24-30 e 4,1-3 vão direto para MS 3,91-100 (o hebraico teria 3,24-33).
const KJV_MS = { DAN: [[3, 24, 30, 3, 91], [4, 1, 3, 3, 98]] };
// Versículo KJV (osis do Theographic/OpenBible) → versículos do Matos Soares.
export const kjvToMS = (toMS, B, c, v) => {
  for (const [rc, v1, v2, C, V] of KJV_MS[B] || []) if (rc === c && v >= v1 && v <= v2) return [{ c: C, v: V + v - v1 }];
  return (ENG.get(`${B} ${c}:${v}`) || [{ c, v }]).flatMap((x) => toMS(B, x.c, x.v));
};
export const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Texto do Easton como a aba o cita: links markdown "[Mark 10:46](/mark#...)" viram "Mark 10:46".
// Quebras de parágrafo viram um espaço. O validador (6.5) compara `original` com este mesmo texto limpo.
export const cleanDict = (s) =>
  String(s ?? '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const SEM_CONFERIR = new Set(['God', 'Jesus Christ', 'Holy Spirit']);
const GENERICAS = new Set('filha filho filhos mulher terra monte mar lugar porta portico dos das'.split(' '));

async function loadSources() {
  const [verses, people, places, events, easton] = await Promise.all(
    ['verses', 'people', 'places', 'events', 'easton'].map((f) => readJson(`theographic/${f}.json`)),
  );
  const byId = (arr) => new Map(arr.map((x) => [x.id, x]));
  // Verbetes com o mesmo título (Kadesh, Salmon) ganham "#n" no identificador.
  const count = {};
  for (const e of easton) count[e.fields.dictLookup] = (count[e.fields.dictLookup] || 0) + 1;
  const eastonId = (e) =>
    count[e.fields.dictLookup] > 1 ? `${e.fields.dictLookup}#${e.fields.itemNum}` : e.fields.dictLookup;
  const ob = (await readFile(join(VENDOR, 'openbible', 'ancient.jsonl'), 'utf8'))
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l));
  return {
    verseByOsis: new Map(verses.map((v) => [v.fields.osisRef, v])),
    verseById: byId(verses),
    people: byId(people),
    places: byId(places),
    events: byId(events),
    easton: byId(easton),
    eastonId,
    openbible: ob,
    obById: new Map(ob.map((x) => [x.id, x])),
  };
}

// Identificação moderna e coordenadas de um lugar do OpenBible (a primeira, a de maior pontuação).
function obInfo(x) {
  const id0 = x.identifications?.[0];
  const res = id0?.resolutions?.[0];
  const [lon, lat] = (res?.lonlat || '').split(',').map(Number);
  return {
    fonte: `openbible:${x.friendly_id}`,
    ident: id0 ? cleanDict(id0.description) : null,
    lat: Number.isFinite(lat) ? lat : null,
    lon: Number.isFinite(lon) ? lon : null,
    outras: (x.identifications || []).slice(1, 4).map((i) => cleanDict(i.description)),
    alternativa_de: x.alternativa_de || null,
  };
}

async function base(ID) {
  const osis = OSIS[ID];
  if (!osis) throw new Error(`Livro sem base do Theographic: ${Object.keys(OSIS).join(' ')}`);
  const idx = JSON.parse(await readFile(join(ROOT, 'docs', 'data', 'estudo', ID, 'index.json'), 'utf8'));
  const book = JSON.parse(await readFile(join(ROOT, 'docs', 'data', 'books', `${ID}.json`), 'utf8'));
  const { setData, toMS } = await import('../docs/js/versification.js');
  setData(JSON.parse(await readFile(join(ROOT, 'docs', 'data', 'versificacao.json'), 'utf8')));
  await engToOrg();
  let nomes = {};
  try {
    nomes = JSON.parse(await readFile(NOMES, 'utf8'));
  } catch {}
  const S = await loadSources();

  // Cada versículo do Theographic (numeração KJV) → versículos do Matos Soares.
  const msOf = new Map(); // "c:v" MS → [verse records]
  const msKeysOf = new Map(); // osisRef → ["c:v" MS]
  for (const [ref, v] of S.verseByOsis) {
    if (!ref.startsWith(osis + '.')) continue;
    const [, c, n] = ref.split('.').map(Number);
    const keys = kjvToMS(toMS, ID, c, n).map((x) => `${x.c}:${x.v}`);
    msKeysOf.set(ref, keys);
    for (const k of keys) (msOf.get(k) || msOf.set(k, []).get(k)).push(v);
  }
  // OpenBible por versículo (osis moderno); obOfAll cobre os quatro Evangelhos, para os paralelos.
  // Leituras alternativas do OpenBible (alternate_roots) entram com `alternativa_de`.
  const obOfAll = new Map();
  for (const x of S.openbible)
    for (const v of x.verses || []) {
      if (!OSIS_RE.test(v.osis || '')) continue;
      const arr = obOfAll.get(v.osis) || obOfAll.set(v.osis, []).get(v.osis);
      arr.push(x);
      for (const alt of Object.keys(v.alternate_roots || {})) {
        const a = S.obById.get(alt);
        if (a) arr.push({ ...a, alternativa_de: x.friendly_id });
      }
    }
  const obOf = obOfAll;

  const faltam = new Map(); // nome inglês → tipo, para a tabela de nomes
  const ptName = (tipo, en) => {
    const pt = nomes[tipo]?.[en];
    if (!pt) faltam.set(`${tipo}:${en}`, { tipo, en });
    return pt ? [pt].flat() : null; // [exibido, ...variantes]
  };
  const avisos = [];

  const out = { livro: ID, versoes: await readJson('versoes.json'), pericopes: [] };
  for (const p of idx.pericopes) {
    const keys = [];
    for (let c = p.ini.c; c <= p.fim.c; c++) {
      const last = c === p.fim.c ? p.fim.v : book[c - 1].length;
      for (let v = c === p.ini.c ? p.ini.v : 1; v <= last; v++) keys.push(`${c}:${v}`);
    }
    const inPeri = new Set(keys);
    const recs = [...new Set(keys.flatMap((k) => msOf.get(k) || []))];
    const versosDe = (rec) => (msKeysOf.get(rec.fields.osisRef) || []).filter((k) => inPeri.has(k));
    const texto = fold(keys.map((k) => { const [c, v] = k.split(':').map(Number); return book[c - 1][v - 1]; }).join(' '));

    const acc = (map, id, rec) => {
      const e = map.get(id) || map.set(id, new Set()).get(id);
      for (const k of versosDe(rec)) e.add(k);
    };
    const pessoasM = new Map(), lugaresM = new Map(), eventosM = new Map(), anos = new Map();
    for (const r of recs) {
      for (const id of r.fields.people || []) acc(pessoasM, id, r);
      for (const id of r.fields.places || []) acc(lugaresM, id, r);
      for (const id of r.fields.event || []) acc(eventosM, id, r);
      if (r.fields.yearNum != null) acc(anos, r.fields.yearNum, r);
    }
    const sortK = (a) => [...a].sort((x, y) => { const [a1, b1] = x.split(':').map(Number), [a2, b2] = y.split(':').map(Number); return a1 - a2 || b1 - b2; });
    const easton = (ids) =>
      (ids || []).map((id) => S.easton.get(id)).filter(Boolean).map((e) => ({ fonte: `easton:${S.eastonId(e)}`, texto: cleanDict(e.fields.dictText) }));
    // Basta uma palavra própria do nome (sem a terminação) aparecer na perícope. Deus, Jesus e o
    // Espírito são marcados pelo Theographic também em pronomes e títulos: não se conferem.
    const confere = (tipo, en, pts) => {
      if (!pts) return null;
      if (SEM_CONFERIR.has(en)) return pts[0];
      const ws = pts.flatMap((pt) => fold(pt).split(/\s+/)).filter((w) => w.length >= 3 && !GENERICAS.has(w));
      if (!ws.some((w) => texto.includes(w.slice(0, Math.max(3, w.length - 2)))))
        avisos.push(`${p.id}: ${tipo} "${pts[0]}" (${en}) não aparece no texto da perícope`);
      return pts[0];
    };

    const pessoas = [...pessoasM].map(([id, vs]) => {
      const f = S.people.get(id)?.fields || {};
      const nome = confere('pessoa', f.displayTitle, ptName('pessoas', f.displayTitle));
      return { en: f.displayTitle, nome, slug: f.slug, fonte: `theographic:person/${f.slug}`, versos: sortK(vs), anos: f.minYear != null ? [f.minYear, f.maxYear] : null, easton: easton(f.eastons) };
    });
    const lugares = [...lugaresM].map(([id, vs]) => {
      const f = S.places.get(id)?.fields || {};
      const nome = confere('lugar', f.displayTitle, ptName('lugares', f.displayTitle));
      const obId = f.openBibleUri?.split('/').pop();
      const obx = obId && S.obById.get(obId);
      return {
        en: f.displayTitle, nome, slug: f.slug, fonte: `theographic:place/${f.slug}`, tipo: f.featureType || null,
        versos: sortK(vs), openbible: obx ? obInfo(obx) : null, easton: easton(f.eastons),
      };
    });
    const obPar = new Map();
    const eventos = [...eventosM].map(([id, vs]) => {
      const f = S.events.get(id)?.fields || {};
      // Paralelos: versículos do mesmo evento nos outros Evangelhos, já no Matos Soares.
      const par = {};
      for (const vid of f.verses || []) {
        const ref = S.verseById.get(vid)?.fields.osisRef || '';
        const [bk, c, v] = ref.split('.');
        const B = OSIS_ID[bk];
        if (!B || B === ID) continue;
        const msRefs = kjvToMS(toMS, B, +c, +v).map((x) => `${x.c}:${x.v}`);
        for (const k of msRefs) (par[B] ||= new Set()).add(k);
        // Lugares do OpenBible nos paralelos (ex.: Gadara e Gergesa só em Mt 8,28).
        for (const x of obOfAll.get(ref) || []) {
          const key = x.id + (x.alternativa_de ? '~alt' : '');
          const o = obPar.get(key) || obPar.set(key, { x, refs: new Set() }).get(key);
          for (const k of msRefs) o.refs.add(`${B} ${k}`);
        }
      }
      const paralelos = Object.fromEntries(Object.entries(par).map(([B, s]) => [B, sortK(s)]));
      return { titulo: f.title, ano: f.startDate != null ? Number(f.startDate) : null, duracao: f.duration || null, fonte: `theographic:event/${f.title}`, versos: sortK(vs), total_versos: (f.verses || []).length, paralelos };
    });
    // OpenBible pelos versículos (inclui lugares que o Theographic não marca, ex.: Gerasa).
    const obM = new Map();
    for (const r of recs)
      for (const x of obOf.get(r.fields.osisRef) || []) {
        const key = x.id + (x.alternativa_de ? '~alt' : '');
        const e = obM.get(key) || obM.set(key, { x, vs: new Set() }).get(key);
        for (const k of versosDe(r)) e.vs.add(k);
      }
    const openbible = [...obM.values()].map(({ x, vs }) => {
      const nome = ptName('lugares', x.friendly_id.replace(/ \d+$/, ''))?.[0] ?? null;
      return { ...obInfo(x), en: x.friendly_id, nome, versos: sortK(vs) };
    });

    out.pericopes.push({
      id: p.id, referencia: p.referencia, titulo: p.titulo, versos: keys,
      kjv: recs.map((r) => r.fields.osisRef),
      anos_versos: Object.fromEntries([...anos].map(([a, vs]) => [a, sortK(vs)])),
      eventos, pessoas, lugares, openbible,
      openbible_paralelos: [...obPar].filter(([k]) => !obM.has(k) && !obM.has(k.replace('~alt', ''))).map(([, v]) => v).map(({ x, refs }) => ({
        ...obInfo(x), en: x.friendly_id, nome: ptName('lugares', x.friendly_id.replace(/ \d+$/, ''))?.[0] ?? null, refs: [...refs],
      })),
    });
  }

  await mkdir(BASE, { recursive: true });
  await writeFile(join(BASE, `${ID}.json`), JSON.stringify(out, null, 1) + '\n');
  const n = (k) => out.pericopes.reduce((s, p) => s + p[k].length, 0);
  console.log(`OK: ${out.pericopes.length} perícopes → scripts/contexto-base/${ID}.json`);
  console.log(`    eventos ${n('eventos')} · pessoas ${n('pessoas')} · lugares ${n('lugares')} · OpenBible ${n('openbible')}`);
  if (faltam.size) {
    console.log(`\nFaltam ${faltam.size} nomes em scripts/contexto-nomes.json:`);
    for (const { tipo, en } of faltam.values()) console.log(`  ${tipo}: ${en}`);
  }
  if (avisos.length) {
    console.log(`\n${avisos.length} avisos (conferir a tabela de nomes):`);
    for (const a of avisos) console.log('  ' + a);
  }
}

// ---------------------------------------------------------------------------
// Etapa 6.3: Josefo em parágrafos ("Ant 18.5.2", "Guerra 2.9.2")
// ---------------------------------------------------------------------------

const ROMAN = { I: 1, V: 5, X: 10, L: 50 };
const roman = (s) =>
  [...s].reduce((t, ch, i, a) => t + (ROMAN[ch] < (ROMAN[a[i + 1]] || 0) ? -ROMAN[ch] : ROMAN[ch]), 0);

// Palavras-chave para a busca (inglês de Whiston). A IA só recebe parágrafos que contêm uma delas.
export const JOSEFO_CHAVES = [
  'Herod', 'Herodias', 'Salome', 'Philip', 'Archelaus', 'Antipas', 'Aretas', 'Macherus', 'Pilate', 'Caiaphas',
  'Ananus', 'Cyrenius', 'Lysanias', 'Abila', 'Tiberius', 'Augustus', 'Caesar', 'Baptist', 'Pharisees',
  'Sadducees', 'Essens', 'Samaritans', 'Gerizzim', 'Temple', 'Capharnaum', 'Bethsaida', 'Julias', 'Tiberias',
  'Gennesareth', 'Gadara', 'Gerasa', 'Decapolis', 'Jericho', 'Galilee', 'Judea', 'Samaria', 'Idumea',
  'Trachonitis', 'Iturea', 'Siloam', 'Olives', 'Cedron', 'Antonia', 'Passover', 'feast of tabernacles',
  'Lights', 'publican', 'tribute', 'taxing', 'high priest', 'Sanhedrim', 'Jesus', 'James', 'Christ', 'Tyre',
  'Sidon', 'Cesarea', 'Cana', 'Emmaus', 'Jordan', 'Bethlehem',
  // Atos
  'Agrippa', 'Felix', 'Festus', 'Claudius', 'Theudas', 'Judas the Galilean', 'Judas of Galilee', 'Gaulonite', 'Ananias',
  'Drusilla', 'Bernice', 'Egyptian', 'famine', 'Joppa', 'Damascus', 'Tarsus', 'Lydda', 'Gaza', 'Azotus', 'Antipatris',
  'Cyprus', 'Antioch', 'Alexandria', 'Ptolemais', 'Gamaliel', 'Sicarii', 'Helena', 'Seleucia', 'Puteoli', 'Dicearchia',
  'Crete', 'Athens', 'Ephesus', 'Rome',
  // Epístolas e Apocalipse
  'Laodicea', 'Pergamus', 'Galatia', 'Corinth', 'Philippi', 'Spain', 'Dalmatia', 'Melchisedec', 'Balaam',
  'Corah', 'Rahab', 'Jephtha', 'Gideon', 'Samson', 'Enoch',
];

function parseJosefo(txt, sigla) {
  const lines = txt.split(/\r?\n/);
  const ini = lines.findIndex((l) => /^\*\*\* START/.test(l));
  const fim = lines.findIndex((l) => /^\*\*\* END/.test(l));
  const out = new Map();
  let book = 0, chap = 0, par = 0, buf = null, skip = true;
  const flush = () => {
    if (buf) {
      const id = `${sigla} ${book}.${chap}.${par}`;
      const t = buf.join(' ').replace(/\s+/g, ' ').trim();
      // O índice (sumário) repete os títulos sem texto; o corpo vem depois e prevalece.
      if (!out.has(id) || out.get(id).length < t.length) out.set(id, t);
    }
    buf = null;
  };
  for (const l of lines.slice(ini + 1, fim)) {
    let m;
    if ((m = /^BOOK ([IVXL]+)\./.exec(l))) {
      flush();
      book = roman(m[1]);
      chap = 0;
      par = 0;
      skip = false;
    } else if ((m = /^CHAPTER (\d+)\./.exec(l))) {
      flush();
      chap = +m[1];
      par = 0;
      skip = false;
    } else if (/FOOTNOTES/.test(l)) {
      flush();
      skip = true;
    } else if (!skip && book && chap && (m = /^(\d+)\. (.*)$/.exec(l)) && +m[1] === par + 1) {
      flush();
      par = +m[1];
      buf = [m[2]];
    } else if (buf && !skip) buf.push(l);
  }
  flush();
  return out;
}

async function josefo() {
  const ant = parseJosefo(await readFile(join(VENDOR, 'josefo', 'antiguidades.txt'), 'utf8'), 'Ant');
  const gue = parseJosefo(await readFile(join(VENDOR, 'josefo', 'guerra.txt'), 'utf8'), 'Guerra');
  const paragrafos = Object.fromEntries([...ant, ...gue]);
  const indice = {};
  for (const k of JOSEFO_CHAVES) {
    const re = new RegExp(`\\b${k}`, k[0] === k[0].toUpperCase() ? '' : 'i');
    indice[k] = Object.keys(paragrafos).filter((id) => re.test(paragrafos[id]));
  }
  const conta = (s) => Object.keys(paragrafos).filter((k) => k.startsWith(s + ' ')).length;
  const livros = (s) => new Set(Object.keys(paragrafos).filter((k) => k.startsWith(s + ' ')).map((k) => k.split(/[ .]/)[1])).size;
  await mkdir(BASE, { recursive: true });
  await writeFile(
    join(BASE, 'josefo.json'),
    JSON.stringify({ fonte: (await readJson('versoes.json')).josefo, paragrafos, indice }, null, 1) + '\n',
  );
  console.log(`OK: Antiguidades ${conta('Ant')} parágrafos em ${livros('Ant')} livros · Guerra ${conta('Guerra')} em ${livros('Guerra')} livros`);
  console.log('    → scripts/contexto-base/josefo.json');
  for (const id of ['Ant 18.5.1', 'Ant 18.5.2', 'Ant 18.5.4', 'Ant 18.3.3', 'Guerra 2.9.2'])
    console.log(`    ${id}: ${(paragrafos[id] || '— FALTA —').slice(0, 90)}…`);
  console.log('    chaves sem resultado:', JOSEFO_CHAVES.filter((k) => !indice[k].length).join(', ') || 'nenhuma');
}

const [cmd, ...args] = process.argv.slice(2);
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === join(process.argv[1]);
if (isMain) {
  const run = { fetch: () => fetchAll(args.includes('--force')), base: () => base(args[0]), josefo }[cmd];
  if (!run) {
    console.log('Uso: node scripts/build-contexto.mjs fetch [--force] | base MRK | josefo');
    process.exit(1);
  }
  run().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
