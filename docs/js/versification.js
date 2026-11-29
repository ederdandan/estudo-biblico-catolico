// Numeração moderna (Lecionário, Bíblia da CNBB) → numeração do Matos Soares (Vulgata).
// Dados em data/versificacao.json, gerados por scripts/build-versification.mjs.
// Serve ao app e aos scripts: no Node, passe os dados com setData().

let data = null;
let loading = null;

export function setData(d) {
  data = d;
}

export function load() {
  if (data) return Promise.resolve(data);
  if (!loading) {
    loading = fetch('data/versificacao.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (d ? (data = d) : null))
      .catch(() => null)
      .finally(() => (loading = null));
  }
  return loading;
}

const cmp = (a, b) => a.c - b.c || a.v - b.v;

// Versículo moderno → lista de versículos do Matos Soares (em ordem). Sem regra: o mesmo número.
// Mais de um resultado = o versículo moderno foi dividido (ex.: Jo 6,51 → 6,51-52; Is 63,19 → 63,19 e 64,1).
export function toMS(book, c, v) {
  const rules = data?.livros?.[book];
  const out = [];
  if (rules) {
    for (const [rc, v1, v2, C, V, step] of rules) {
      if (rc === c && v >= v1 && v <= v2) out.push({ c: C, v: V + (v - v1) * step });
    }
  }
  if (!out.length) out.push({ c, v });
  return out.sort(cmp);
}

// "Est 4,17" com letras (acréscimos gregos) → faixa da Vulgata (oração de Ester, Est 14).
export const esther417 = () => data?.ester_4_17 || { c: 14, v1: 1, v2: 19 };

// Faixa moderna → faixa do Matos Soares { ini, fim }.
// part: 'a' | 'b' | ... do primeiro e do último versículo ("16b"): se o versículo moderno
// virou dois na Vulgata, "b" no início fica com o segundo e "a" no fim fica com o primeiro.
// Sem a letra, inclui-se o vizinho inteiro (nunca um pedaço).
export function rangeToMS(book, a, b, partA = '', partB = '') {
  if (cmp(a, b) === 0 && !partB) partB = partA; // um versículo só: "63,19b"
  const A = toMS(book, a.c, a.v);
  const B = toMS(book, b.c, b.v);
  const candA = partA && partA !== 'a' && A.length > 1 ? [A[A.length - 1]] : A;
  const candB = partB === 'a' && B.length > 1 ? [B[0]] : B;
  const min = (xs) => xs.reduce((m, x) => (cmp(x, m) < 0 ? x : m));
  const max = (xs) => xs.reduce((m, x) => (cmp(x, m) > 0 ? x : m));
  const ini = min(candA), fim = max(candB);
  if (cmp(ini, fim) <= 0) return { ini, fim };
  // Inversão (Mt 5,4↔5,5): a faixa cobre tudo o que as pontas tocam.
  const all = [...candA, ...candB];
  return { ini: min(all), fim: max(all) };
}
