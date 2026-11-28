#!/bin/zsh
# Roda os testes com o osascript do macOS, sem instalar nada.
# Uso: zsh tests/rodar.sh [motor|analisador|executor]
cd "${0:A:h}/.."
quais=(${@:-motor analisador executor})
falhou=0
for t in $quais; do
  [[ -f tests/$t.test.js ]] || continue
  tmp=$(mktemp -t organizador-teste).js
  cat tests/apoio.js src/motor.js src/analisador.js src/executor.js tests/$t.test.js > $tmp 2>/dev/null
  print -P "%B$t%b"
  RAIZ="$PWD" osascript -l JavaScript $tmp 2>&1 | grep -v CG_PDF_VERBOSE || true
  [[ ${pipestatus[1]} == 0 ]] || falhou=1
  rm -f $tmp
done
exit $falhou
