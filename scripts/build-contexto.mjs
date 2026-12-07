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

const [cmd, ...args] = process.argv.slice(2);
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === join(process.argv[1]);
if (isMain) {
  const run = { fetch: () => fetchAll(args.includes('--force')) }[cmd];
  if (!run) {
    console.log('Uso: node scripts/build-contexto.mjs fetch [--force]');
    process.exit(1);
  }
  run().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
