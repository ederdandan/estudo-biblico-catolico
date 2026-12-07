// Gera docs/data/contexto/{LIVRO}/{c}.{v}.json a partir de uma especificação curta,
// preenchendo o que já está na base (ano do evento, coordenadas do OpenBible, pessoas recorrentes).
// uso: node scripts/ctx-gen.mjs LIVRO spec.json   → depois: node scripts/estudo.mjs check-contexto LIVRO
//
// spec.json = [ { "id": "14.13",
//   "e": "Feeding of Five Thousand"        título do evento do Theographic, ou null (sem "quando")
//   "n": "nota opcional"                    sem "n": nota automática se o ano dos versículos for outro
//   "l": ["Capernaum@4:13", ...]            friendly_id do OpenBible @ versos (separados por vírgula)
//   "p": ["pedro@10:2", {objeto completo}]  chave de scripts/contexto-pessoas.json @ versos
//   "c": [[titulo, texto, origem, fonte|[fontes], original|null], ...] } ]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [B, specFile] = process.argv.slice(2);
const base = JSON.parse(readFileSync(join('scripts/contexto-base', `${B}.json`), 'utf8'));
const tab = JSON.parse(readFileSync('scripts/contexto-pessoas.json', 'utf8'));
const spec = JSON.parse(readFileSync(specFile, 'utf8'));
const dir = join('docs/data/contexto', B);
mkdirSync(dir, { recursive: true });
const at = (s) => { const [k, v = ''] = s.split('@'); return [k, v ? v.split(',') : []]; };

for (const s of spec) {
  const per = base.pericopes.find((p) => p.id === `${B}.${s.id}`);
  if (!per) throw new Error(`${s.id}: perícope não existe`);
  let quando = null;
  if (s.e) {
    const ev = per.eventos.find((e) => e.titulo === s.e);
    if (!ev || ev.ano == null) throw new Error(`${s.id}: evento "${s.e}" ausente ou sem ano`);
    const anoV = Object.entries(per.anos_versos).sort((a, b) => b[1].length - a[1].length)[0]?.[0];
    const nota = s.n !== undefined ? s.n : anoV && +anoV !== ev.ano ? `O evento está datado de c. ${ev.ano}; os versículos, de c. ${anoV}.` : null;
    quando = { ano: ev.ano, aprox: true, nota, fonte: ev.fonte };
  }
  const obs = [...per.lugares.map((l) => l.openbible).filter(Boolean), ...per.openbible, ...(per.openbible_paralelos || [])];
  const lugares = (s.l || []).map((x) => {
    const [fid, versos] = at(x);
    const o = obs.find((o) => o.fonte === `openbible:${fid}`);
    if (!o) throw new Error(`${s.id}: lugar openbible:${fid} não está na base da perícope`);
    const nome = per.lugares.find((l) => l.openbible?.fonte === o.fonte)?.nome ?? o.nome;
    return { nome, versos, ident: o.ident, lat: o.lat, lon: o.lon, fonte: o.fonte };
  });
  const pessoas = (s.p || []).map((x) => {
    if (typeof x !== 'string') return x;
    const [k, versos] = at(x);
    const t = tab[k];
    if (!t) throw new Error(`${s.id}: pessoa "${k}" fora da tabela`);
    return { nome: t.nome, versos, resumo: t.resumo, original: t.original, origem: 'ia+fonte', fonte: t.fonte };
  });
  const curiosidades = (s.c || []).map(([titulo, texto, origem, fonte, original = null]) => ({ titulo, texto, origem, fonte, original }));
  const doc = { id: `${B}.${s.id}`, quando, lugares, pessoas, curiosidades, revisado: false };
  writeFileSync(join(dir, `${s.id}.json`), JSON.stringify(doc, null, 2) + '\n');
}
console.log(`${spec.length} arquivo(s) gerado(s) em ${dir}`);
