#!/usr/bin/env node
// Lectio escrita para domingos e solenidades (aba Hoje): docs/data/lectio/{chave}.json
//
//   node scripts/lectio.mjs contexto 2026-11-29   chave do dia + texto Matos Soares das leituras + estudo do Evangelho
//   node scripts/lectio.mjs lista 2027-01-01 2027-12-31   domingos e solenidades, com a chave e se já há arquivo
//   node scripts/lectio.mjs check                 valida todos os arquivos (formato e citações literais)
//
// Formato:
// { "chave", "celebracao", "data_exemplo": "AAAA-MM-DD", "leituras": ["Is 63,16-17.19; 64,2-7", ...] (como na API),
//   "tema", "fio" (como as leituras se ligam, 120–220 palavras), "perguntas": [3, cruzando as leituras],
//   "oracao", "focos": [{ "texto", "ref" }] x2 (citações LITERAIS do Matos Soares; trechos separados por "…"),
//   "proposito", "origem": "ia", "revisado": false }

import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = join(ROOT, 'docs');
const DIR = join(DOCS, 'data', 'lectio');
const realFetch = globalThis.fetch;
globalThis.fetch = async (p, o) => {
  if (/^https?:/.test(p)) return realFetch(p, o);
  try {
    const t = await readFile(join(DOCS, p), 'utf8');
    return { ok: true, json: async () => JSON.parse(t) };
  } catch {
    return { ok: false, status: 404 };
  }
};
const B = await import(pathToFileURL(join(DOCS, 'js', 'bible.js')).href);
const D = await import(pathToFileURL(join(DOCS, 'js', 'daily.js')).href);
const ST = await import(pathToFileURL(join(DOCS, 'js', 'study.js')).href);
const V = await import(pathToFileURL(join(DOCS, 'js', 'versification.js')).href);
await Promise.all([B.loadIndex(), V.load()]);

const norm = (s) =>
  String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
const words = (s) => String(s || '').split(/\s+/).filter(Boolean).length;

async function contexto(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const r = await D.day(date);
  if (!r.ok) throw new Error(r.erro);
  const dia = r.dia;
  console.log(`# ${dateStr} · ${dia.liturgia} · cor ${dia.cor}`);
  const key = D.lectioKey(dia, date);
  console.log(`chave: ${key}${/-[ABC]$/.test(key) ? `   (se as leituras não mudam com o ano A/B/C, use: ${key.slice(0, -2)})` : ''}   (arquivo docs/data/lectio/<chave>.json)`);
  for (const l of dia.leituras) {
    if (!l.ref) { console.log(`\n## ${l.rotulo} ${l.referencia} — NÃO LIDA`); continue; }
    console.log(`\n## ${l.rotulo} · ${l.referencia} → MS ${D.fmtFaixas(l.ref.livro, l.ref.faixas)}${l.refrao ? ` · refrão MS ${l.refrao.c},${l.refrao.v}` : ''}`);
    const vs = D.versesOf(l.ref.livro, l.ref.faixas);
    for (const x of vs) console.log(`${x.c},${x.v}${x.parte ? '*' : ''} ${await B.verseText(l.ref.livro, x.c, x.v)}`);
    const mp = D.mainPericope(l);
    if (mp) {
      const st = await ST.pericope(l.ref.livro, mp.ini.c, mp.ini.v);
      if (st) console.log(`[estudo ${mp.referencia} «${mp.titulo}»] tema: ${st.liturgia?.tema_central} | perguntas: ${(st.lectio_divina?.meditatio_perguntas || []).join(' / ')}`);
    }
  }
}

async function verseRange(ref) {
  // "Mc 13,37", "Is 64,1-2", "Jo 1,14"
  const m = String(ref).match(/^(.+?)\s+(\d+),(\d+)(?:-(\d+))?$/);
  const bk = m && B.findBook(m[1]);
  if (!bk) return null;
  const out = [];
  for (let v = +m[3]; v <= +(m[4] || m[3]); v++) out.push(await B.verseText(bk.id, +m[2], v));
  return out.join(' ');
}

async function check() {
  const files = existsSync(DIR) ? (await readdir(DIR)).filter((f) => f.endsWith('.json')) : [];
  let bad = 0;
  for (const f of files) {
    const d = JSON.parse(await readFile(join(DIR, f), 'utf8'));
    const errs = [];
    const e = (x) => errs.push(x);
    if (d.chave + '.json' !== f) e('chave diferente do nome do arquivo');
    for (const k of ['celebracao', 'tema', 'fio', 'oracao', 'proposito']) if (typeof d[k] !== 'string' || !d[k].trim()) e(`${k} ausente`);
    if (words(d.fio) < 100 || words(d.fio) > 240) e(`fio com ${words(d.fio)} palavras (100–240)`);
    if (!Array.isArray(d.leituras) || d.leituras.length < 2) e('leituras: mínimo 2');
    else for (const r of d.leituras) if (!D.parseLiturgicalRef(r)) e(`leitura ilegível: ${r}`);
    if (!Array.isArray(d.perguntas) || d.perguntas.length !== 3) e('perguntas: exatamente 3');
    if (!Array.isArray(d.focos) || d.focos.length !== 2) e('focos: exatamente 2');
    else
      for (const foco of d.focos) {
        const src = foco?.ref && (await verseRange(foco.ref));
        if (!src) e(`foco sem referência válida: ${foco?.ref}`);
        else if (String(foco.texto).split('…').some((seg) => norm(seg) && !norm(src).includes(norm(seg)))) e(`foco não é citação literal de ${foco.ref}`);
      }
    if (d.origem !== 'ia' || typeof d.revisado !== 'boolean') e('origem "ia" e revisado boolean');
    if (errs.length) {
      bad++;
      console.log(`${f}:\n  ${errs.join('\n  ')}`);
    }
  }
  console.log(`Lectio escrita: ${files.length} arquivos. ${bad ? `${bad} com erro.` : 'tudo certo.'}`);
  if (bad) process.exit(1);
}

// Domingos e solenidades (e festas que caem no domingo) entre duas datas, com a chave e se já há arquivo.
async function lista(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  const end = new Date(y2, m2 - 1, d2);
  for (let d = new Date(y1, m1 - 1, d1); d <= end; d.setDate(d.getDate() + 1)) {
    const r = await D.day(new Date(d));
    if (!r.ok) { console.log(`${D.iso(d)} ERRO ${r.erro}`); continue; }
    const t = r.dia.liturgia || '';
    if (d.getDay() !== 0 && !/solenidade|ceia do senhor|paix[aã]o do senhor|vig[ií]lia pascal/i.test(t)) continue;
    const k = D.lectioKey(r.dia, new Date(d));
    const ok = existsSync(join(DIR, k + '.json')) || existsSync(join(DIR, k.replace(/-[ABC]$/, '') + '.json'));
    console.log(`${D.iso(d)} ${ok ? '✅' : '⏳'} ${k}  · ${t}`);
  }
}

const [cmd, arg, arg2] = process.argv.slice(2);
if (cmd === 'contexto' && arg) await contexto(arg);
else if (cmd === 'lista' && arg && arg2) await lista(arg, arg2);
else if (cmd === 'check') await check();
else console.log('Uso: node scripts/lectio.mjs contexto AAAA-MM-DD | lista AAAA-MM-DD AAAA-MM-DD | check');
