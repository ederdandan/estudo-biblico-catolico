#!/usr/bin/env bash
# Base histórica de várias perícopes, enxuta: sem texto bíblico (TXT=1 mostra) e sem repetir
# verbetes do Easton já vistos na sessão (lista em $CTX_SEEN, padrão: scripts/contexto-base/.seen-ID).
# uso: bash scripts/ctx-show.sh ROM 1.1 1.18 2.1     (zerar a lista: rm scripts/contexto-base/.seen-ROM)
cd "$(dirname "$0")/.." || exit 1
ID=$1; shift
SEEN="${CTX_SEEN:-scripts/contexto-base/.seen-$ID}"; touch "$SEEN"
for k in "$@"; do MAX=${MAX:-400} JMAX=${JMAX:-900} node scripts/estudo.mjs contexto-hist "$ID" "$k" | grep -v "^Regra\|^Arquivo"; done | awk -v seen="$SEEN" -v txt="${TXT:-0}" '
BEGIN{while((getline l < seen)>0) S[l]=1}
/^## Texto/{intxt=1; if(txt!=1){print "## Texto (omitido)"; next}}
/^## Quando/{intxt=0}
intxt && txt!=1 {next}
/^- (Deus|Jesus|Espírito Santo) /{next}
/^    \[openbible:/{next}
match($0,/\[easton:[^\]]*\]/){id=substr($0,RSTART,RLENGTH); if(id in S){next} S[id]=1; print id >> seen}
{print substr($0,1,460)}'
