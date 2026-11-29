#!/usr/bin/env node
// Tobias e Judite: o Lecionário (CNBB) segue o texto grego; o Matos Soares, a Vulgata, que é
// outro texto, com outra divisão. O vul.vrs não mapeia esses livros. Aqui o mapa sai de um
// alinhamento por semelhança de palavras entre duas traduções inglesas de domínio público:
//   Douay-Rheims (numeração da Vulgata, igual à do Matos Soares)   https://ebible.org/Scriptures/engDRA_vpl.zip
//   Brenton (Septuaginta, numeração grega)                         https://ebible.org/Scriptures/eng-Brenton_vpl.zip
//
// Uso: node scripts/align-deutero.mjs <engDRA_vpl.txt> <eng-Brenton_vpl.txt>
// Saída: scripts/vendor/alinhamento-deutero.json  { "TOB": { "2:9": [2, 10], ... }, "JDT": {...} }
// (só versículos gregos; cada um aponta UM versículo da Vulgata). Rodar de novo só se mudar o método.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'vendor', 'alinhamento-deutero.json');
const BOOKS = ['TOB', 'JDT'];

function vpl(path) {
  const out = {};
  for (const l of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = l.match(/^(\S+) (\d+):(\d+) (.*)$/);
    if (m) ((out[m[1]] ??= {})[+m[2]] ??= {})[+m[3]] = m[4];
  }
  return out;
}
const flat = (x) =>
  Object.keys(x).map(Number).sort((a, b) => a - b)
    .flatMap((c) => Object.keys(x[c]).map(Number).sort((a, b) => a - b).map((v) => ({ c, v, t: x[c][v] })));

const STOP = new Set(
  ('the and of to in that he his him them they unto for with was is be not shall which all thou thee thy my me ' +
    'it from as by but this are were have had will when then said say an at so their there ye you your who what ' +
    'upon into or did do on also out we our us her she its these those let no nor more than up one').split(' '),
);
const words = (t) =>
  new Set(t.toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.slice(0, 5)));
const sim = (x, y) => {
  let n = 0;
  for (const w of x.w) if (y.w.has(w)) n++;
  return n / Math.sqrt((x.w.size || 1) * (y.w.size || 1));
};

// Alinhamento monótono: cada versículo grego i casa com um versículo j da Vulgata, j não decresce.
// Vários gregos no mesmo j custam um pouco; saltar versículos da Vulgata (acréscimos dela) é livre.
function align(a, b) {
  const n = a.length, m = b.length, NEG = -1e9;
  const S = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(NEG));
  const P = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  S[0].fill(0);
  for (let i = 1; i <= n; i++) {
    let best = NEG, bj = 0;
    for (let j = 1; j <= m; j++) {
      if (S[i - 1][j - 1] > best) { best = S[i - 1][j - 1]; bj = j - 1; }
      const s = sim(a[i - 1], b[j - 1]);
      if (best >= S[i - 1][j] - 0.05) { S[i][j] = best + s; P[i][j] = bj; }
      else { S[i][j] = S[i - 1][j] - 0.05 + s; P[i][j] = j; }
    }
  }
  let j = 0, bs = NEG;
  for (let k = 1; k <= m; k++) if (S[n][k] > bs) { bs = S[n][k]; j = k; }
  const map = new Array(n);
  for (let i = n; i >= 1; i--) { map[i - 1] = j; j = P[i][j]; }
  return map;
}

const [draP, brP] = process.argv.slice(2);
if (!draP || !brP) {
  console.error('Uso: node scripts/align-deutero.mjs <engDRA_vpl.txt> <eng-Brenton_vpl.txt>');
  process.exit(1);
}
const dra = vpl(draP), br = vpl(brP);
const result = {};
for (const id of BOOKS) {
  const a = flat(br[id]).map((x) => ({ ...x, w: words(x.t) }));
  const b = flat(dra[id]).map((x) => ({ ...x, w: words(x.t) }));
  const map = align(a, b);
  result[id] = {};
  let low = 0;
  a.forEach((x, i) => {
    const y = b[map[i] - 1];
    result[id][`${x.c}:${x.v}`] = [y.c, y.v];
    if (sim(x, y) < 0.15) low++;
  });
  console.log(`${id}: ${a.length} versículos gregos; ${low} com pouca semelhança (ficam pela posição)`);
}
writeFileSync(OUT, JSON.stringify(result));
console.log('→', OUT);
