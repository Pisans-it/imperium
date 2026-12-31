#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:/opt/homebrew/opt/node@24/bin:/usr/local/opt/node@24/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
fail(){ printf '%s\n' "$*" >&2; exit 1; }
[[ "$(uname -s)" == Darwin ]] || fail "Questa versione è per macOS."
node_ok(){ command -v node >/dev/null && command -v npm >/dev/null && node -e 'process.exit(Number(process.versions.node.split(".")[0])>=24?0:1)'; }
chrome_ok(){ [[ -x '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' ]]; }
pw_ok(){ node -e 'process.exit(require("./dipendenze/node_modules/playwright/package.json").version==="1.65.2"?0:1)' 2>/dev/null; }
case "${1:-}" in
 check)
  if node_ok; then echo "Node $(node -v) e npm disponibili"; else echo "Installa Node.js 24 o successivo"; fi
  if chrome_ok; then echo "Chrome disponibile"; else echo "Installa Chrome in Applicazioni"; fi
  if node_ok && pw_ok; then echo "Playwright pronto"; else echo "Esegui 01-Installa.command"; fi
  if command -v claude >/dev/null; then echo "Claude Code disponibile"; else echo "Claude Code opzionale non rilevato"; fi
  if node_ok; then
   node --input-type=module -e 'import {inspect} from "./pannello/ai.mjs";try{console.log("FreeLLMAPI · modelli disponibili",(await inspect()).length)}catch(e){console.log(e.message)}'
  fi
  exit 0;;
 install)
  if ! node_ok || ! chrome_ok; then
   command -v brew >/dev/null || fail "Installa Node.js 24+ e Google Chrome dai siti ufficiali indicati in README.txt, poi riprova."
   echo "Con Homebrew verranno installati solo i componenti mancanti tra Node.js 24 e Chrome."
   read -r -p "Scrivi SI per continuare: " consent
   [[ "$consent" == SI ]] || exit 1
   if ! node_ok; then brew install node@24; fi
   if ! chrome_ok; then brew install --cask google-chrome; fi
  fi
  node_ok && chrome_ok || fail "Controlla Node.js 24+ e Google Chrome in Applicazioni."
  (cd dipendenze && npm ci --no-audit --no-fund --ignore-scripts)
  node alatin-local.mjs --test
  echo "Installazione completata. Apri Apri-Alatin.command."
  exit 0;;
esac
node_ok && chrome_ok && pw_ok || fail "Esegui prima 01-Installa.command."
case "$1" in
 panel)
  node pannello/avvio.mjs
  /usr/bin/open 'http://127.0.0.1:38731/' ;;
 remote)
  read -r -p "Profilo da collegare (1, 2 o 3): " profile
  [[ "$profile" =~ ^[123]$ ]] || fail "Profilo non valido."
  exec node imperium/pc/agent.mjs "$profile" ;;
 three)
  for n in 1 2 3; do /usr/bin/open -a Terminal "$PWD/imperium/Profilo-$n.command"; done ;;
 slot)
  [[ "$2" =~ ^[123]$ ]] || fail "Profilo non valido."
  exec node imperium/pc/agent.mjs "$2" ;;
 *) fail "Comando non valido." ;;
esac
