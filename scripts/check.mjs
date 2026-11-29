#!/usr/bin/env node
// Verificações rápidas da lógica (referências, busca, planos, versículo do dia).
// Uso: node scripts/check.mjs

import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const DOCS = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs');
globalThis.fetch = async (p) => {
  try {
    const text = await readFile(join(DOCS, p), 'utf8');
    return { ok: true, json: async () => JSON.parse(text) };
  } catch {
    return { ok: false, status: 404 };
  }
};

const B = await import('../docs/js/bible.js');
const P = await import('../docs/js/plans.js');
await B.loadIndex();

const ref = (s) => {
  const r = B.parseRef(s);
  return r && [r.b, r.c, r.v, r.v2];
};
assert.deepEqual(ref('Jo 3,16'), ['JHN', 3, 16, null]);
assert.deepEqual(ref('joao 3:16-18'), ['JHN', 3, 16, 18]);
assert.deepEqual(ref('Jó 3'), ['JOB', 3, null, null]);
assert.deepEqual(ref('1 Cor 13,4-7'), ['1CO', 13, 4, 7]);
assert.deepEqual(ref('1cor 13'), ['1CO', 13, null, null]);
assert.deepEqual(ref('Gênesis'), ['GEN', 1, null, null]);
assert.deepEqual(ref('genesis 50'), ['GEN', 50, null, null]);
assert.deepEqual(ref('Sl 118,105'), ['PSA', 118, 105, null]);
assert.deepEqual(ref('Salmo 22'), ['PSA', 22, null, null]);
assert.deepEqual(ref('Apocalipse 22,21'), ['REV', 22, 21, null]);
assert.deepEqual(ref('Eclo 2,6'), ['SIR', 2, 6, null]);
assert.deepEqual(ref('Ecl 3'), ['ECC', 3, null, null]);
assert.deepEqual(ref('Mt 5.3'), ['MAT', 5, 3, null]);
assert.equal(ref('Gn 51'), null);
assert.equal(ref('Jo 3,999'), null);
assert.equal(ref('amor de Deus'), null);
assert.equal(B.fmtRef('JHN', 3, [18, 16, 17, 20]), 'Jo 3,16-18.20');
assert.equal(B.psalmHebrew(22), '23');
assert.equal(B.psalmHebrew(9), '9–10');
assert.equal(B.psalmHebrew(150), null);

let r = await B.search('Deus amou de tal modo', { mode: 'exact' });
assert.ok(r.some((x) => x.b === 'JHN' && x.c === 3 && x.v === 16), 'Jo 3,16 na busca exata');
r = await B.search('espirito santo', {});
assert.ok(r.length > 50, 'busca sem acento');
const one = r[0];
assert.equal(B.fold(one.t.slice(one.ranges[0][0], one.ranges[0][1])), 'espirito');
r = await B.search('amor', { whole: true, scope: 'NT' });
assert.ok(r.every((x) => B.book(x.b).testament === 'NT'));
assert.ok(r.every((x) => !/amore/i.test(B.fold(x.t)) || /(^|[^a-z])amor([^a-z]|$)/.test(B.fold(x.t))));
console.log('busca "Senhor":', (await B.search('Senhor', {})).length, 'versículos');

for (const p of P.PLANS) {
  const days = P.schedule(p.id);
  const all = days.flat();
  const expected = p.select().reduce((s, b) => s + b.chapters, 0);
  assert.equal(days.length, p.days, `${p.id}: dias`);
  assert.equal(all.length, expected, `${p.id}: capítulos`);
  assert.ok(days.every((d) => d.length), `${p.id}: sem dias vazios`);
  console.log(p.id, '-> dia 1:', P.dayLabel(days[0]), '| último:', P.dayLabel(days[days.length - 1]));
}

for (const k of P.VOTD) {
  const [b, c, vv] = k.split('.');
  const [v1, v2 = v1] = vv.split('-').map(Number);
  for (let v = v1; v <= v2; v++) assert.ok(await B.verseText(b, +c, v), `VOTD inexistente: ${k}`);
}
console.log('VOTD ok:', P.VOTD.length);
// Versificação moderna (Lecionário/CNBB) → Matos Soares.
const V = await import('../docs/js/versification.js');
await V.load();
const ms = (b, c, v) => V.toMS(b, c, v).map((x) => `${x.c},${x.v}`).join(' ');
const rg = (b, c1, v1, c2, v2, pa, pb) => {
  const r = V.rangeToMS(b, { c: c1, v: v1 }, { c: c2, v: v2 }, pa, pb);
  return `${r.ini.c},${r.ini.v}-${r.fim.c},${r.fim.v}`;
};
assert.equal(rg('ISA', 64, 2, 64, 7), '64,3-64,8'); // 1º Advento B
assert.equal(rg('ISA', 63, 19, 63, 19, 'b'), '64,1-64,1'); // Is 63,19b
assert.equal(ms('ISA', 9, 1), '9,2'); // Natal: "O povo que andava nas trevas"
assert.equal(ms('PSA', 80, 4), '79,4');
assert.equal(ms('PSA', 80, 20), '79,20');
assert.equal(ms('PSA', 116, 10), '115,1');
assert.equal(ms('PSA', 147, 12), '147,1');
assert.equal(ms('JHN', 6, 51), '6,51 6,52');
assert.equal(rg('JHN', 6, 51, 6, 51, 'b'), '6,52-6,52'); // Jo 6,51b
assert.equal(ms('JHN', 6, 58), '6,59');
assert.equal(ms('MAT', 5, 4), '5,5');
assert.equal(ms('MAT', 5, 5), '5,4');
assert.equal(rg('MAT', 5, 1, 5, 12), '5,1-5,12');
assert.equal(rg('MAT', 5, 4, 5, 5), '5,4-5,5');
assert.equal(ms('JOE', 3, 1), '2,28'); // Jl 3,1 (efusão do Espírito)
assert.equal(rg('JOE', 4, 12, 4, 21), '3,12-3,21');
assert.equal(rg('MAL', 3, 19, 3, 20), '4,1-4,2'); // 33º Domingo C
assert.equal(ms('MIC', 5, 1), '5,2'); // Belém
assert.equal(ms('GEN', 32, 23), '32,22');
assert.equal(ms('MRK', 9, 1), '8,39');
assert.equal(ms('DAN', 3, 91), '3,91'); // Dn 3 já na numeração da Vulgata
assert.equal(ms('SIR', 27, 5), '27,5'); // Eclo: a CNBB usa a Vulgata
assert.equal(ms('WIS', 6, 1), '6,2'); // "Escutai, ó reis"
assert.equal(ms('LUK', 15, 11), '15,11');
console.log('Versificação ok');
console.log('Tudo certo.');
