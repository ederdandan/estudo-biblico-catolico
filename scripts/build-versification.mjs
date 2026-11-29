#!/usr/bin/env node
// Gera docs/data/versificacao.json: numeração MODERNA (a do Lecionário e da Bíblia da CNBB)
// → numeração do Matos Soares (Vulgata). Usado pelo app (docs/js/versification.js) e pelos scripts.
//
// O que a CNBB usa (conferido na Liturgia Diária API):
//   AT protocanônico: hebraica (Mq 5,1 = Belém; Is 9,1; Gn 32,23; Jl 4; Ml 3,19-24) → regras do vul.vrs
//   Salmos: hebraica entre parênteses, "Sl 79(80)"; os versículos contam o título, como na Vulgata
//   Dn 3 (24-90, 91-100), Dn 13 e 14, Eclesiástico, Baruc 6: já seguem a Vulgata → identidade
//   Ester: 1–10 hebraico; "Est 4,17" com letras = oração de Ester = Vulgata 14
//   Tobias e Judite: texto grego → scripts/vendor/alinhamento-deutero.json (align-deutero.mjs)
//   NT: grego (NA), com as poucas diferenças do vul.vrs + Mt 5,4↔5,5, Mt 17,15, 3Jo 15
//
// Fonte das regras: scripts/vendor/{vul,org}.vrs (UBS/Paratext, licença MIT, LICENSE-versification_json).
// Uso: node scripts/build-versification.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const VENDOR = join(ROOT, 'scripts', 'vendor');
const OUT = join(ROOT, 'docs', 'data', 'versificacao.json');
const UBS = { EZK: 'EZE', JOL: 'JOE', NAM: 'NAH' }; // código UBS → nosso

const index = JSON.parse(readFileSync(join(ROOT, 'docs', 'data', 'index.json'), 'utf8'));
const MS = Object.fromEntries(index.books.map((b) => [b.id, b.verses]));
const msHas = (id, c, v) => !!MS[id] && c >= 1 && c <= MS[id].length && v >= 1 && v <= MS[id][c - 1];

function parseVrs(path) {
  const max = {};
  const pairs = []; // [livroVul, c, v, livroOrg, c, v]
  for (const raw of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const l = raw.trim();
    if (!l || l.startsWith('#')) continue;
    if (l.includes('=')) {
      const [L, R] = l.split('=').map((s) => s.trim());
      const side = (s) => {
        const m = s.match(/^(\S+) (\d+):(\d+)(?:-(\d+))?$/);
        if (!m) throw new Error(`regra inesperada: ${l}`);
        const vs = [];
        for (let v = +m[3]; v <= +(m[4] || m[3]); v++) vs.push(v);
        return { b: UBS[m[1]] || m[1], c: +m[2], vs };
      };
      const a = side(L), b = side(R);
      if (a.b !== b.b || !MS[a.b]) continue; // regras entre livros (DAG, S3Y, LJE…) não interessam
      const n = Math.max(a.vs.length, b.vs.length);
      if (a.vs.length !== b.vs.length && a.vs.length !== 1 && b.vs.length !== 1) throw new Error(`faixas desiguais: ${l}`);
      for (let i = 0; i < n; i++) pairs.push([a.b, a.c, a.vs[Math.min(i, a.vs.length - 1)], b.b, b.c, b.vs[Math.min(i, b.vs.length - 1)]]);
    } else {
      const [b, ...cs] = l.split(/\s+/);
      max[UBS[b] || b] = cs.map((x) => +x.split(':')[1]);
    }
  }
  return { max, pairs };
}

const vul = parseVrs(join(VENDOR, 'vul.vrs'));
const org = parseVrs(join(VENDOR, 'org.vrs'));

// Regras do vul.vrs que NÃO valem para o Matos Soares / CNBB.
const skip = ([vb, vc, vv, ob, oc, ov]) =>
  vb !== ob || vv === 0 || ov === 0 || // outro livro (S3Y, SUS, BEL, LJE) ou título "verso 0"
  (vb === 'DAN' && [3, 13, 14].includes(vc)) || // CNBB já usa a numeração da Vulgata em Dn 3, 13, 14
  (vb === 'BAR' && vc === 6) ||
  (vb === 'JDG' && vc === 21) || // MS tem 25 versículos, como o hebraico
  vb === 'JON' || // MS segue o hebraico em Jonas (1,16; 2,1 = o peixe)
  (vb === 'PSA' && [15, 43, 115, 147].includes(vc)); // tratados abaixo, conferidos no Matos Soares

// map[id]["c:v" moderno] = [[c, v], ...] no Matos Soares. Ausente = mesmo número.
const map = {};
const put = (id, c, v, targets) => ((map[id] ??= {})[`${c}:${v}`] = targets);
const add = (id, c, v, t) => {
  const k = `${c}:${v}`;
  ((map[id] ??= {})[k] ??= []).some((x) => x[0] === t[0] && x[1] === t[1]) || map[id][k].push(t);
};
for (const p of vul.pairs) if (!skip(p)) add(p[3], p[4], p[5], [p[1], p[2]]);

// Salmos cujo número de versículos no Matos Soares difere do vul.vrs: deslocamento simples.
const shift = (id, oc, o1, o2, mc, m1) => {
  for (let v = o1; v <= o2; v++) put(id, oc, v, [[mc, m1 + v - o1]]);
};
shift('PSA', 16, 1, 11, 15, 1); // MS 15 tem 11 versículos (= Sl 16 hebraico)
shift('PSA', 44, 1, 27, 43, 1); // MS 43 tem 27 (= Sl 44)
shift('PSA', 116, 1, 9, 114, 1);
shift('PSA', 116, 10, 19, 115, 1); // na Vulgata o Sl 115 recomeça no v. 1
shift('PSA', 147, 1, 11, 146, 1);
shift('PSA', 147, 12, 20, 147, 1);

put('GEN', 5, 32, [[5, 31]]); // MS une 5,31-32

// NT: o que falta no vul.vrs.
put('MAT', 5, 4, [[5, 5]]); // os que choram (MS 5,5)
put('MAT', 5, 5, [[5, 4]]); // os mansos (MS 5,4)
put('MAT', 17, 15, [[17, 14]]); // MS 17,14 = 17,14-15
put('3JN', 1, 15, [[1, 14]]);

// Ester: "Est 4,17" com letras (4,17a–z, aa–kk) = acréscimos gregos; no Lecionário, a oração de Ester (Vulgata 14).
const ESTER_4_17 = { c: 14, v1: 1, v2: 19 };

// Tobias e Judite: alinhamento.
const deut = JSON.parse(readFileSync(join(VENDOR, 'alinhamento-deutero.json'), 'utf8'));
for (const [id, m] of Object.entries(deut)) {
  for (const [k, t] of Object.entries(m)) {
    const [c, v] = k.split(':').map(Number);
    if (c !== t[0] || v !== t[1]) put(id, c, v, [t]);
  }
}

// ---- Conferência: todo destino existe no Matos Soares; todo versículo moderno conhecido cai em algum lugar.
const problemas = [];
for (const [id, m] of Object.entries(map)) {
  for (const [k, ts] of Object.entries(m)) for (const [c, v] of ts) if (!msHas(id, c, v)) problemas.push(`${id} ${k} → ${c}:${v} (não existe)`);
}
const IDENT = new Set(['SIR', 'BAR', 'EST', 'TOB', 'JDT']); // domínio moderno não vem do org.vrs
for (const [id, chs] of Object.entries(org.max)) {
  if (!MS[id] || IDENT.has(id)) continue;
  chs.forEach((n, i) => {
    for (let v = 1; v <= n; v++) {
      const k = `${i + 1}:${v}`;
      if (map[id]?.[k]) continue;
      if (id === 'DAN' && i + 1 === 3 && v > 23) continue; // números da Vulgata em Dn 3
      if (!msHas(id, i + 1, v)) problemas.push(`${id} ${k}: sem regra e não existe no MS`);
    }
  });
}
if (problemas.length) {
  console.log(`${problemas.length} problemas:\n  ` + problemas.slice(0, 40).join('\n  '));
  process.exit(1);
}

// ---- Compressão: [c, v1, v2, C, V, passo] = moderno c:v1..v2 → MS C:(V + (v − v1) × passo).
const livros = {};
for (const [id, m] of Object.entries(map)) {
  const same = (k) => m[k].length === 1 && `${m[k][0][0]}:${m[k][0][1]}` === k; // mesmo número: dispensa regra
  const keys = Object.keys(m).filter((k) => !same(k)).map((k) => k.split(':').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const rules = [];
  let cur = null;
  for (const [c, v] of keys) {
    const ts = m[`${c}:${v}`];
    if (ts.length > 1 || !cur || cur[0] !== c || cur[2] !== v - 1) {
      cur = null;
    } else {
      const [C, V] = ts[0];
      const step = C === cur[3] ? V - (cur[4] + (cur[2] - cur[1]) * cur[5]) : null;
      if (cur[2] === cur[1] && C === cur[3] && (V === cur[4] || V === cur[4] + 1)) cur[5] = V - cur[4];
      else if (step !== cur[5]) cur = null;
      if (cur) { cur[2] = v; continue; }
    }
    for (const [C, V] of ts) rules.push((cur = [c, v, v, C, V, 1]));
    if (ts.length > 1) cur = null;
  }
  livros[id] = rules;
}
const doc = {
  descricao: 'Numeração moderna (Lecionário/CNBB) → Matos Soares (Vulgata). Regra: [cap, v1, v2, capMS, vMS, passo]; sem regra = mesmo número.',
  fonte: 'UBS versification_json vul.vrs/org.vrs (MIT) + ajustes conferidos no Matos Soares; Tobias/Judite por alinhamento Douay-Rheims × Brenton',
  ester_4_17: ESTER_4_17,
  livros,
};
writeFileSync(OUT, JSON.stringify(doc));
const nr = Object.values(livros).reduce((s, r) => s + r.length, 0);
console.log(`OK: ${Object.keys(livros).length} livros, ${nr} regras → ${OUT}`);
