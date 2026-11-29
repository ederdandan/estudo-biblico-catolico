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
// Referências do Lecionário (formatos reais da API) → faixas do Matos Soares.
const D = await import('../docs/js/daily.js');
const lit = (s) => {
  const r = D.parseLiturgicalRef(s);
  return r && `${r.livro} ` + r.faixas.map((f) => `${f.ini.c},${f.ini.v}${f.parteIni ? '*' : ''}-${f.fim.c},${f.fim.v}${f.parteFim ? '*' : ''}`).join(' ');
};
assert.equal(lit('Is 63,16-17.19; 64,2-7'), 'ISA 63,16-63,17 63,19-64,1 64,3-64,8');
assert.equal(lit('Is 63,16b-17.19b; 64,2-7'), 'ISA 63,16*-63,17 64,1*-64,1* 64,3-64,8');
assert.equal(lit('Sl 79(80)'), 'PSA 79,1-79,20');
assert.equal(lit('Sl 26'), 'PSA 26,1-26,14');
assert.equal(lit('Sl 79(80),2ac.3b.15-16'), 'PSA 79,2*-79,3* 79,15-79,16');
assert.equal(lit('Mc 13,33-37'), 'MRK 13,33-13,37');
assert.equal(lit('1Cor 1,3-9'), '1CO 1,3-1,9');
assert.equal(lit('1 Cor 15,54-58'), '1CO 15,54-15,58');
assert.equal(lit('Is 52, 7-10'), 'ISA 52,7-52,10');
assert.equal(lit('Lc 2, 22-40 (mais longo)'), 'LUK 2,22-2,40');
assert.equal(lit('Lc 2, 22.39-40 (mais breve)'), 'LUK 2,22-2,22 2,39-2,40');
assert.equal(D.parseLiturgicalRef('Lc 2, 22.39-40 (mais breve)').forma, 'mais breve');
assert.equal(lit('Eclo 3, 3-7. 14-17a'), 'SIR 3,3-3,7 3,14-3,17*');
assert.equal(lit('Dn 3, 14-20. 24. 49a. 91-92. 95'), 'DAN 3,14-3,20 3,24-3,24 3,49*-3,49* 3,91-3,92 3,95-3,95');
assert.equal(lit('Gn 1, 1-2, 2 (Forma Longa)'), 'GEN 1,1-2,2');
assert.equal(lit('Ex 14, 15–15, 1'), 'EXO 14,15-15,1');
assert.equal(lit('Br 3, 9-15. 32–4, 4'), 'BAR 3,9-3,15 3,32-4,4');
assert.equal(lit('Tb 6,10-11.7,1.9-17.8,4-9a'), 'TOB ' + lit('Tb 6,10-11.7,1.9-17.8,4-9a').split(' ').slice(1).join(' '));
assert.equal(lit('Ecl, 3,1-11'), 'ECC 3,1-3,11');
assert.equal(lit('Lc 14,1.7-11¬¬'), 'LUK 14,1-14,1 14,7-14,11');
assert.equal(lit('Fl 2, 5-11'), 'PHP 2,5-2,11');
assert.equal(lit('Jo 17, 1-11a'), 'JHN 17,1-17,11*');
assert.equal(lit('Jo 6,51-58'), 'JHN 6,51-6,59');
assert.equal(lit('Ml 3,19-20a'), 'MAL 4,1-4,2*');
assert.equal(lit('Mq 5, 1-4a'), 'MIC 5,2-5,5*');
assert.equal(lit('Est 4,17n.p-r.aa-bb.gg-hh'), 'EST 14,1-14,19');
assert.equal(lit('Jó 7,1-4.6-7'), 'JOB 7,1-7,4 7,6-7,7');
assert.equal(lit('Ap 18,1-2.21-23; 19,1-3.9'), 'REV 18,1-18,2 18,21-18,23 19,1-19,3 19,9-19,9');
assert.equal(lit('Ecl 1,2; 2,21-23'), 'ECC 1,2-1,2 2,21-2,23');
assert.equal(lit('At 2,1-11 ou At 2,1-13').startsWith('ACT 2,1-2,11'), true);
assert.equal(lit(''), null);
assert.equal(lit('Sl Lc 1'), 'LUK 1,46-1,55'); // Magnificat
assert.equal(lit('Sl 1Sm 2'), '1SA 2,1-2,10');
const dd = new Date(2026, 10, 29);
assert.equal(D.cycle(dd), 'B');
assert.equal(D.cycle(new Date(2026, 10, 28)), 'A');
assert.equal(D.lectioKey({ liturgia: '1º Domingo do Advento' }, dd), '1o-domingo-do-advento-B');
assert.equal(D.lectioKey({ liturgia: 'Santíssimo Corpo e Sangue de Cristo, Solenidade' }, new Date(2027, 4, 27)), 'santissimo-corpo-e-sangue-de-cristo-solenidade-B');
assert.equal(D.lectioKey({ liturgia: 'Anunciação do Senhor, Solenidade' }, new Date(2027, 3, 5)), 'anunciacao-do-senhor-solenidade');
assert.equal(lit('Sl 9B'), 'PSA 9,22-9,39');
assert.equal(lit('Sl 9A(9)'), 'PSA 9,1-9,21');
assert.equal(lit('Sl 113b'), 'PSA 113,9-113,26');
assert.equal(lit('Sl (71/70)'), 'PSA 70,1-70,24');
assert.equal(lit('2Samuel 12,1-7.10-17'), '2SA 12,1-12,7 12,10-12,17');
assert.equal(lit('Fm 7-20'), 'PHM 1,7-1,20');
assert.equal(lit('Sl 17(18),2-.3a.3bc-4.47.51ab (R. 2)'), 'PSA 17,2-17,4 17,47-17,47 17,51*-17,51*');
assert.equal(lit('Sl 14(15),1a-2-3ab.3cd-4ab.5 (R. 1b)'), 'PSA 14,1*-14,5');
assert.equal(lit('Sl 70(71); 12(13)'), 'PSA 70,1-70,24');
assert.equal(lit('Sl 77(78),3 e 4bc.6c-7.8 (R. cf. 7c)'), 'PSA 77,3-77,4* 77,6*-77,8');
assert.equal(lit('Sl 115(116B),12-13.15-16bc.17-18 (R. cf. 1Cor 10,16)'), 'PSA 115,3-115,4 115,6-115,9');
assert.deepEqual(D.parseLiturgicalRef('Sl 28(29),1a.2.3ac-4.3b.9b-10 (R. 11b)').refrao, { c: 28, v: 11 });
assert.deepEqual(D.parseLiturgicalRef('Sl 23(24),1-2.3-4ab.5-6 (R. cf. 6)').refrao, { c: 23, v: 6 });
assert.equal(lit('Xyz 1,1'), null);
console.log('Referências litúrgicas ok; Tb 6,10-11.7,1.9-17.8,4-9a →', lit('Tb 6,10-11.7,1.9-17.8,4-9a'));
const p80 = await D.refrainVerse(79, 'Iluminai a vossa face sobre nós, convertei-nos, para que sejamos salvos! – Ó pastor de Israel');
console.log('Refrão Sl 79 →', p80);
console.log('Tudo certo.');
