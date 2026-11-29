// Leituras do dia (aba Hoje). Da Liturgia Diária API usa-se SÓ a referência de cada leitura:
// o texto da CNBB que ela devolve é descartado; o app mostra o Matos Soares, na numeração da Vulgata.

import * as B from './bible.js';
import * as V from './versification.js';
import * as S from './study.js';

const API = 'https://liturgia.up.railway.app/v2/';
const TIMEOUT = 8000;
const CACHE = 'hoje:v2:';
const MAX_DIAS = 60;
const HORAS_HOJE = 6;

// Abreviaturas da CNBB (e variantes vistas na API) → códigos do app.
const CNBB = {
  Gn: 'GEN', Ex: 'EXO', Lv: 'LEV', Nm: 'NUM', Dt: 'DEU', Js: 'JOS', Jos: 'JOS', Jz: 'JDG', Rt: 'RUT',
  '1Sm': '1SA', '2Sm': '2SA', '1Rs': '1KI', '2Rs': '2KI', '1Cr': '1CH', '2Cr': '2CH', Esd: 'EZR', Ne: 'NEH',
  Tb: 'TOB', Jt: 'JDT', Jdt: 'JDT', Est: 'EST', '1Mc': '1MA', '2Mc': '2MA', Sl: 'PSA',
  Pr: 'PRO', Ecl: 'ECC', Ct: 'SNG', Sb: 'WIS', Eclo: 'SIR', Is: 'ISA', Jr: 'JER', Lm: 'LAM', Br: 'BAR',
  Ez: 'EZE', Dn: 'DAN', Os: 'HOS', Jl: 'JOE', Am: 'AMO', Ab: 'OBA', Jn: 'JON', Mq: 'MIC', Na: 'NAH',
  Hab: 'HAB', Sf: 'ZEP', Ag: 'HAG', Zc: 'ZEC', Ml: 'MAL',
  Mt: 'MAT', Mc: 'MRK', Lc: 'LUK', Jo: 'JHN', At: 'ACT', Rm: 'ROM', '1Cor': '1CO', '2Cor': '2CO', Gl: 'GAL',
  Ef: 'EPH', Fl: 'PHP', Cl: 'COL', '1Ts': '1TH', '2Ts': '2TH', '1Tm': '1TI', '2Tm': '2TI', Tt: 'TIT',
  Fm: 'PHM', Hb: 'HEB', Tg: 'JAS', '1Pd': '1PE', '2Pd': '2PE', '1Jo': '1JN', '2Jo': '2JN', '3Jo': '3JN',
  Jd: 'JUD', Ap: 'REV',
};
// "Jó" e "Jo" só diferem no acento: Jó é tratado antes; a forma sem acento fica com João.
const CNBB_FOLD = new Map(Object.entries(CNBB).map(([k, v]) => [B.fold(k), v]));

// Cânticos usados como salmo responsorial, quando a API dá só o capítulo (numeração do Matos Soares).
const CANTICOS = { 'LUK 1': [46, 55], '1SA 2': [1, 10], 'EXO 15': [1, 18], 'ISA 12': [1, 6] };

// Salmos que a Vulgata une e o Lecionário divide em A/B (numeração da Vulgata).
const PSA_PARTES = { '9A': [1, 21], '9B': [22, 39], '18A': [1, 7], '18B': [8, 15], '113A': [1, 8], '113B': [9, 26] };

export const TIPOS = {
  primeiraLeitura: { tipo: 'primeira', rotulo: '1ª leitura' },
  salmo: { tipo: 'salmo', rotulo: 'Salmo' },
  segundaLeitura: { tipo: 'segunda', rotulo: '2ª leitura' },
  evangelho: { tipo: 'evangelho', rotulo: 'Evangelho' },
};

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const cmp = (a, b) => a.c - b.c || a.v - b.v;

// ---------------------------------------------------------------------------
// Referências litúrgicas
// ---------------------------------------------------------------------------

function bookOf(abbr) {
  const a = abbr.replace(/\s+/g, '');
  if (a === 'Jó') return 'JOB';
  return CNBB[a] || CNBB_FOLD.get(B.fold(a)) || null;
}

// Número de versículos de um capítulo do Matos Soares (0 se não existe).
const versesIn = (id, c) => B.book(id)?.verses?.[c - 1] || 0;

/**
 * Lê uma referência do Lecionário, como vem da API, e devolve as faixas JÁ na numeração do Matos Soares.
 *   "Is 63,16-17.19; 64,2-7"  "Lc 2, 22.39-40 (mais breve)"  "Sl 79(80)"  "Tb 6,10-11.7,1.9-17.8,4-9a"
 *   "Br 3, 9-15. 32–4, 4"  "Fl 2, 5-11"  "Ecl, 3,1-11"  "Lc 14,1.7-11¬¬"  "Jo 17, 1-11a"  "Est 4,17n.p-r"
 * → { livro, referencia, forma, alternativa, faixas: [{ ini:{c,v}, fim:{c,v}, parteIni, parteFim }] } ou null.
 * parteIni/parteFim = true quando a leitura começa/termina no meio do versículo ("16b", "11a"):
 * o versículo é mostrado inteiro e marcado "(parte)".
 */
export function parseLiturgicalRef(raw) {
  let s = String(raw ?? '').replace(/ /g, ' ').trim();
  if (!s) return null;
  const forma = (s.match(/\((mais longo|mais breve|forma longa|forma breve)\)/i) || [])[1]?.toLowerCase() || '';
  const [first, ...alts] = s.split(/\s+ou\s+/i);
  s = first.replace(/[–—−]/g, '-');
  // Versículo do refrão, quando a API o traz: "(R. 11b)", "(R. cf. 6)". "(R. cf. 1Cor 10,16)" não serve.
  const rr = s.match(/\(R\.\s*(?:cf\.\s*)?(\d+)([a-z]*)\)/);
  // Cânticos no lugar do salmo: "Sl Lc 1", "Sl 1Sm 2" → o livro de verdade.
  const cantico = /^Sl\s+(?=[1-3]?\s?\p{L})/u.test(s);
  s = s.replace(/^Sl\s+(?=[1-3]?\s?\p{L})/u, '');
  // Parênteses: só o número hebraico do salmo interessa ("79(80)", "115(116B)"); o resto
  // ("(mais longo)", "(R. cf. 7c)", "(Forma Longa)") sai.
  s = s.replace(/^Sl\s*\((\d+)\/(\d+)\)/, (_, a, b) => `Sl ${Math.min(a, b)}`); // "Sl (71/70)"
  s = s.replace(/^(Sl\s*\d+[A-Za-z]?)\s*\((\d+)[A-Za-z]?\)/, '$1[$2]').replace(/\([^)]*\)/g, ' ').replace(/\[(\d+)\]/, '($1)');
  s = s.replace(/\s+e\s+/g, '.');
  s = s.replace(/[^\p{L}\d\s,.;()\-]/gu, '').replace(/\s+/g, ' ').trim();

  const m = s.match(/^([1-3]?\s?\p{L}+)\s*,?\s*(.*)$/u);
  if (!m) return null;
  const livro = bookOf(m[1]) || B.findBook(m[1])?.id; // "2Samuel" por extenso
  if (!livro || !B.book(livro)) return null;
  let rest = m[2].replace(/\s+/g, '').replace(/-(?=[.;]|$)/g, '').replace(/(\d+[a-z]*)-(\d+[a-z]*)-/g, '$1-'); // "1a-2-3ab" → "1a-3ab"
  if (livro === 'PSA') rest = rest.replace(/;\d+(\(\d+\))?$/, ''); // "70(71); 12(13)": fica o primeiro salmo
  if (B.book(livro).verses.length === 1 && /^\d/.test(rest) && !rest.includes(',')) rest = `1,${rest}`; // "Fm 7-20"

  // Salmos: "79(80)" = Vulgata (Hebraico). Sem parênteses, o número é o da Vulgata.
  // "9B", "113b", "9A(9)": metade de um salmo que a Vulgata une (sem versículos = só aquela metade).
  let psaHeb = null;
  let psaPart = null;
  if (livro === 'PSA') {
    const p = rest.match(/^(\d+)([A-Za-z]?)(?:\((\d+)\))?(.*)$/);
    if (p) {
      if (p[3]) psaHeb = +p[3];
      if (p[2]) psaPart = PSA_PARTES[`${p[1]}${p[2].toUpperCase()}`] || null;
      rest = `${p[1]}${p[4]}`;
    }
  }
  const faixas = [];
  const push = (ini, fim, parteIni = false, parteFim = false) => {
    if (!ini || !fim) return;
    if (cmp(ini, fim) > 0) [ini, fim] = [fim, ini];
    const nf = versesIn(livro, fim.c);
    if (!versesIn(livro, ini.c) || !nf) return;
    fim = { c: fim.c, v: Math.min(fim.v, nf) };
    if (ini.v > versesIn(livro, ini.c)) return;
    faixas.push({ ini, fim, parteIni, parteFim });
  };

  if (psaPart && /^\d+$/.test(rest)) {
    const c = +rest;
    push({ c, v: psaPart[0] }, { c, v: psaPart[1] });
    return { livro, referencia: String(raw).trim(), forma, alternativa: alts.join(' ou ') || '', faixas };
  }

  // Só capítulo(s): "Sl 26", "Sl 79(80)". Cântico sem versículos ("Sl Lc 1"): o trecho do cântico.
  if (/^\d+$/.test(rest)) {
    const c = +rest;
    const k = cantico && CANTICOS[`${livro} ${c}`];
    push({ c, v: k ? k[0] : 1 }, { c, v: k ? k[1] : versesIn(livro, c) });
    return faixas.length ? { livro, referencia: String(raw).trim(), forma, alternativa: alts.join(' ou ') || '', faixas } : null;
  }
  const psalm = livro === 'PSA' ? +rest.match(/^\d+/)?.[0] || null : null;

  const conv = (c1, v1, pa, c2, v2, pb) => {
    if (livro === 'PSA') {
      // Com o número hebraico, os versículos seguem a contagem hebraica (com título): mapear.
      if (psaHeb) {
        const r = V.rangeToMS('PSA', { c: psaHeb, v: v1 }, { c: psaHeb, v: v2 }, pa, pb);
        return push(r.ini, r.fim, !!pa, !!pb);
      }
      return push({ c: c1, v: v1 }, { c: c2, v: v2 }, !!pa, !!pb);
    }
    if (livro === 'EST' && c1 === 4 && v1 === 17 && (pa || pb)) {
      // Acréscimos gregos (4,17a–kk): oração de Mardoqueu e de Ester → Vulgata 13–14.
      const e = V.esther417();
      return push({ c: e.c, v: e.v1 }, { c: e.c, v: e.v2 });
    }
    const r = V.rangeToMS(livro, { c: c1, v: v1 }, { c: c2, v: v2 }, pa, pb);
    push(r.ini, r.fim, !!pa, !!pb);
  };

  let cap = null;
  let esther = false;
  for (const tok of rest.split(/[.;]/)) {
    if (!tok) continue;
    const r = tok.match(/^(?:(\d+),)?(\d+)([a-z]*)(?:-(?:(\d+),)?(\d+)([a-z]*))?$/);
    if (!r) continue; // lixo, ou letras soltas da Ester ("p-r", "aa-bb" depois de "4,17n")
    if (r[1]) cap = +r[1];
    if (cap == null) continue; // número solto antes de qualquer capítulo: lixo
    const c1 = cap, v1 = +r[2], pa = r[3] || '';
    let c2 = c1, v2 = v1, pb = pa;
    if (r[5]) {
      if (r[4]) c2 = cap = +r[4];
      v2 = +r[5];
      pb = r[6] || '';
    }
    if (livro === 'EST' && c1 === 4 && v1 === 17 && pa) {
      if (esther) continue;
      esther = true;
    }
    conv(c1, v1, pa, c2, v2, pb); // versículo isolado com letra ("49a"): marca as duas pontas
  }
  if (!faixas.length) return null;
  const out = { livro, referencia: String(raw).trim(), forma, alternativa: alts.join(' ou ') || '', faixas: mergeFaixas(faixas) };
  if (rr && psalm) {
    const t = psaHeb ? V.toMS('PSA', psaHeb, +rr[1]) : [{ c: psalm, v: +rr[1] }];
    const x = rr[2] && rr[2] !== 'a' ? t[t.length - 1] : t[0];
    if (x.v <= versesIn('PSA', x.c)) out.refrao = x;
  }
  return out;
}

// Junta faixas que se tocam ou se sobrepõem (ex.: "6,10-11.7,1" depois da conversão).
function mergeFaixas(fs) {
  const out = [];
  for (const f of fs) {
    const last = out[out.length - 1];
    const touches = last && cmp(f.ini, last.ini) >= 0 &&
      (cmp(f.ini, last.fim) <= 0 || (f.ini.c === last.fim.c && f.ini.v === last.fim.v + 1));
    if (touches) {
      if (cmp(f.fim, last.fim) > 0) {
        last.fim = f.fim;
        last.parteFim = f.parteFim;
      }
      continue;
    }
    out.push({ ...f });
  }
  return out;
}

// Versículos (no Matos Soares) de uma lista de faixas, em ordem: [{c, v, parte}].
export function versesOf(livro, faixas) {
  const out = [];
  const seen = new Set(); // "3ac-4.3b": o mesmo versículo não aparece duas vezes
  for (const f of faixas) {
    for (let c = f.ini.c; c <= f.fim.c; c++) {
      const a = c === f.ini.c ? f.ini.v : 1;
      const z = c === f.fim.c ? f.fim.v : versesIn(livro, c);
      for (let v = a; v <= z; v++) {
        const parte = (f.parteIni && c === f.ini.c && v === f.ini.v) || (f.parteFim && c === f.fim.c && v === f.fim.v);
        if (seen.has(`${c}:${v}`)) continue;
        seen.add(`${c}:${v}`);
        out.push({ c, v, parte });
      }
    }
  }
  return out;
}

// Formata as faixas na numeração do Matos Soares: "Is 63,16-17.19; 64,3-8".
export function fmtFaixas(livro, faixas) {
  const ab = B.book(livro)?.abbrev || livro;
  let cap = null;
  const parts = faixas.map((f) => {
    let s = '';
    if (f.ini.c !== cap) s += (cap == null ? '' : '; ') + `${f.ini.c},`;
    else s += '.';
    s += f.ini.v;
    if (f.fim.c !== f.ini.c) s += `-${f.fim.c},${f.fim.v}`;
    else if (f.fim.v !== f.ini.v) s += `-${f.fim.v}`;
    cap = f.fim.c;
    return s;
  });
  return `${ab} ${parts.join('')}`;
}

// Perícopes do estudo que as faixas tocam, em ordem e sem repetir.
export async function pericopesOf(livro, faixas) {
  const idx = await S.bookIndex(livro);
  if (!idx) return [];
  const out = [];
  for (const p of idx.pericopes) {
    if (faixas.some((f) => cmp(p.ini, f.fim) <= 0 && cmp(f.ini, p.fim) <= 0)) out.push(p);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Refrão do salmo → versículo do Matos Soares (por semelhança de palavras; o texto da CNBB não é exibido)
// ---------------------------------------------------------------------------

const STOP = new Set(
  ('para pela pelo pelos pelas como mais quem quando onde porque pois sobre entre todo toda todos todas ' +
    'vossa vosso vossos vossas nossa nosso nossos nossas minha meus minhas teus tuas sua seus suas este esta ' +
    'esse essa isto isso aquele aquela seja sejam será serão está estão eles elas nele nela dele dela senhor')
    .split(' '),
);
const words = (t) =>
  new Set(
    B.fold(String(t))
      .replace(/[^a-z\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3 && !STOP.has(w))
      .map((w) => w.slice(0, 5)),
  );

export async function refrainVerse(psalm, refrao) {
  if (!refrao) return null;
  const ch = await B.chapter('PSA', psalm);
  if (!ch) return null;
  // O refrão às vezes vem seguido da primeira estrofe ("R. … – Ó pastor…"): só a parte antes do travessão.
  const r = words(String(refrao).split(/\s[–—-]\s/)[0]);
  if (r.size < 2) return null;
  let best = null;
  ch.forEach((t, i) => {
    const w = words(t);
    let n = 0;
    for (const x of r) if (w.has(x)) n++;
    const score = n / Math.sqrt(r.size * (w.size || 1));
    // Pelo menos 2 palavras e 40% das palavras do refrão: melhor não achar do que achar errado.
    if (n >= 2 && n / r.size >= 0.4 && score >= 0.3 && (!best || score > best.score)) best = { v: i + 1, score };
  });
  return best ? { c: psalm, v: best.v } : null;
}

// ---------------------------------------------------------------------------
// API + cache
// ---------------------------------------------------------------------------

function readCache(key) {
  try {
    return JSON.parse(localStorage.getItem(CACHE + key) || 'null');
  } catch {
    return null;
  }
}

function writeCache(key, value) {
  try {
    localStorage.setItem(CACHE + key, JSON.stringify(value));
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(CACHE)) keys.push(k);
    }
    keys.sort();
    while (keys.length > MAX_DIAS) localStorage.removeItem(keys.shift());
  } catch {
    /* cheio ou bloqueado: segue sem cache */
  }
}

async function fetchApi(d) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT);
  try {
    const res = await fetch(`${API}?dia=${d.getDate()}&mes=${d.getMonth() + 1}&ano=${d.getFullYear()}`, { signal: ctl.signal });
    const j = await res.json().catch(() => null);
    if (!j) throw new Error(`HTTP ${res.status}`);
    return j;
  } finally {
    clearTimeout(timer);
  }
}

// Resposta da API → modelo do app (sem texto da CNBB).
export async function normalize(j) {
  await Promise.all([V.load(), B.loadIndex?.()].filter(Boolean));
  const leituras = [];
  for (const [campo, info] of Object.entries(TIPOS)) {
    const lista = [].concat(j.leituras?.[campo] ?? j[campo] ?? []).filter((x) => x && typeof x === 'object');
    let anterior = null;
    for (const l of lista) {
      let ref = parseLiturgicalRef(l.referencia);
      // "mais breve 10, 42-45": a segunda forma às vezes vem sem o livro.
      if (!ref && anterior && /^\s*(mais|forma)\s+(breve|longa?|longo)/i.test(l.referencia || '')) {
        const ab = B.book(anterior.livro)?.abbrev || '';
        ref = parseLiturgicalRef(`${ab} ${String(l.referencia).replace(/^\s*(mais|forma)\s+\S+\s*/i, '')}`);
        if (ref) ref.forma = /breve/i.test(l.referencia) ? 'mais breve' : 'mais longo';
      }
      if (ref) anterior = ref;
      const item = { ...info, referencia: String(l.referencia || '').trim(), ref };
      if (ref) {
        const vs = versesOf(ref.livro, ref.faixas);
        // n = quantos versículos da leitura caem na perícope (a principal é a de maior n).
        item.pericopes = (await pericopesOf(ref.livro, ref.faixas)).map((p) => ({
          id: p.id, ini: p.ini, fim: p.fim, titulo: p.titulo, referencia: p.referencia,
          n: vs.filter((x) => cmp(p.ini, x) <= 0 && cmp(x, p.fim) <= 0).length,
        }));
      }
      if (info.tipo === 'salmo' && ref?.livro === 'PSA') item.refrao = ref.refrao || (await refrainVerse(ref.faixas[0].ini.c, l.refrao));
      leituras.push(item);
    }
  }
  return {
    data: j.data || '',
    liturgia: j.liturgia || '',
    cor: String(j.cor || '').toLowerCase(),
    leituras,
  };
}

/**
 * Leituras de um dia. Devolve { ok: true, dia } ou { ok: false, erro: 'offline' | 'sem-liturgia' }.
 * Cache por data: dias passados não expiram; hoje e o futuro expiram em 6 h.
 */
export async function day(date = new Date()) {
  const key = iso(date);
  const hit = readCache(key);
  const fresh = hit && (key < iso(new Date()) || Date.now() - hit.t < HORAS_HOJE * 3600e3);
  if (fresh) return { ok: true, dia: hit.dia };
  try {
    const j = await fetchApi(date);
    if (j.erro || !j.leituras) {
      if (hit) return { ok: true, dia: hit.dia };
      return { ok: false, erro: 'sem-liturgia' };
    }
    const dia = await normalize(j);
    writeCache(key, { t: Date.now(), dia });
    return { ok: true, dia };
  } catch {
    if (hit) return { ok: true, dia: hit.dia, velho: true };
    return { ok: false, erro: 'offline' };
  }
}

// ---------------------------------------------------------------------------
// Lectio escrita (domingos e solenidades): data/lectio/{chave}.json
// ---------------------------------------------------------------------------

// Ano litúrgico (A/B/C) de uma data: o ano que termina no Advento seguinte. 2025-26 = A, 2026-27 = B.
export function cycle(d) {
  const y = d.getFullYear();
  const adv = adventStartOf(y);
  const n = d >= adv ? y + 1 : y;
  return 'ABC'[(((n - 2026) % 3) + 3) % 3];
}
function adventStartOf(y) {
  const xmas = new Date(y, 11, 25);
  const fourth = new Date(y, 11, 25 - (xmas.getDay() || 7));
  return new Date(fourth.getFullYear(), fourth.getMonth(), fourth.getDate() - 21);
}

// Chave da celebração: o título da API normalizado; aos domingos (e em CICLICAS), + ciclo ("1o-domingo-do-advento-B").
// Sem arquivo com o ciclo, writtenLectio tenta a chave sem ele.
// Vale para todos os anos em que a mesma celebração cair (no domingo, com o mesmo ciclo).
export function lectioKey(dia, d) {
  const slug = B.fold(String(dia.liturgia || ''))
    .replace(/[º°ª]/g, 'o')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  if (!slug) return null;
  return d.getDay() === 0 || CICLICAS.test(slug) ? `${slug}-${cycle(d)}` : slug;
}
// Celebrações fora do domingo cujas leituras mudam com o ano A/B/C.
const CICLICAS = /corpo-e-sangue-de-cristo|sagrado-coracao-de-jesus|vigilia-pascal/;

const lectioCache = new Map();
export function writtenLectio(key) {
  if (!key) return Promise.resolve(null);
  if (!lectioCache.has(key)) {
    // "…-B" sem arquivo → a chave sem o ano: solenidades de leituras fixas que caem no domingo.
    const get = (k) => fetch(`data/lectio/${k}.json`).then((r) => (r.ok ? r.json() : null));
    const plain = key.replace(/-[ABC]$/, '');
    const p = get(key)
      .then((x) => x || (plain !== key ? get(plain) : null))
      .catch(() => null);
    p.then((x) => x || lectioCache.delete(key));
    lectioCache.set(key, p);
  }
  return lectioCache.get(key);
}

// A perícope principal de uma leitura: a que contém mais versículos dela.
export const mainPericope = (l) => (l.pericopes || []).reduce((m, p) => (!m || p.n > m.n ? p : m), null);

export { iso };
