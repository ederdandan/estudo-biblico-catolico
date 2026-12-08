// Camada de estudo por perícopes: índice por livro (data/estudo/<LIVRO>/index.json)
// e um arquivo por perícope (data/estudo/<LIVRO>/<c>.<v>.json). Livros sem estudo devolvem null.

const indexCache = new Map(); // id -> Promise<index|null>
const periCache = new Map(); // "MRK.1.1" -> Promise<pericope|null>

const getJson = (url) =>
  fetch(url)
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);

let livros = null; // Promise<Set<string>>
const hasStudy = (id) => {
  if (!livros) {
    livros = getJson('data/estudo/livros.json').then((l) => new Set(Array.isArray(l) ? l : []));
    livros.then((s) => s.size || (livros = null));
  }
  return livros.then((s) => s.has(id));
};

export async function bookIndex(id) {
  if (!(await hasStudy(id))) return null;
  if (!indexCache.has(id)) {
    const p = getJson(`data/estudo/${id}/index.json`);
    p.then((x) => x || indexCache.delete(id)); // sem estudo ou offline: tenta de novo depois
    indexCache.set(id, p);
  }
  return indexCache.get(id);
}

export function pericope(id, c, v) {
  const key = `${id}.${c}.${v}`;
  if (!periCache.has(key)) {
    const p = getJson(`data/estudo/${id}/${c}.${v}.json`);
    p.then((x) => x || periCache.delete(key));
    periCache.set(key, p);
  }
  return periCache.get(key);
}

const cmp = (a, b) => a.c - b.c || a.v - b.v;
export const contains = (p, c, v) => cmp(p.ini, { c, v }) <= 0 && cmp({ c, v }, p.fim) <= 0;

// Perícope que contém o versículo, com as vizinhas.
export function locate(index, c, v) {
  const i = index.pericopes.findIndex((p) => contains(p, c, v));
  if (i < 0) return null;
  return { cur: index.pericopes[i], prev: index.pericopes[i - 1] || null, next: index.pericopes[i + 1] || null, i };
}

// Títulos que começam neste capítulo: { [versículo]: { p, novaSecao } }.
export function headingsFor(index, c) {
  const out = {};
  index.pericopes.forEach((p, i) => {
    if (p.ini.c !== c) return;
    const before = index.pericopes[i - 1];
    out[p.ini.v] = { p, novaSecao: !before || before.secao !== p.secao };
  });
  return out;
}

// Contexto histórico (Fase 6): data/contexto/<LIVRO>/<c>.<v>.json, no NT e no AT protocanônico.
// Perícope sem arquivo devolve null e a aba Contexto não aparece.
const CTX_BOOKS = new Set(['MAT', 'MRK', 'LUK', 'JHN', 'ACT', 'ROM', '1CO', '2CO', 'GAL', 'EPH', 'PHP', 'COL', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM', 'HEB', 'JAS', '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD', 'REV',
  'GEN', 'EXO', 'LEV', 'NUM', 'DEU', 'JOS', 'JDG', 'RUT', '1SA', '2SA', '1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'EST', 'JOB', 'PSA', 'PRO', 'ECC', 'SNG', 'ISA', 'JER', 'LAM', 'EZE', 'DAN', 'HOS', 'JOE', 'AMO', 'OBA', 'JON', 'MIC', 'NAH', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL',
]);
const ctxCache = new Map();
export function contexto(id, c, v) {
  if (!CTX_BOOKS.has(id)) return Promise.resolve(null);
  const key = `${id}.${c}.${v}`;
  if (!ctxCache.has(key)) {
    const p = getJson(`data/contexto/${id}/${c}.${v}.json`);
    ctxCache.set(key, p);
  }
  return ctxCache.get(key);
}
