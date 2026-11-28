#!/bin/zsh
# Roda os testes com o osascript do macOS, sem instalar nada.
# Uso: zsh tests/rodar.sh [motor|analisador|executor]
cd "${0:A:h}/.."
quais=($@); (( $#quais )) || quais=(motor analisador executor)
falhou=0
export ORG_APOIO=$(mktemp -d)   # os testes nunca tocam no histórico de verdade
for t in $quais; do
  [[ -f tests/$t.test.js ]] || continue
  tmp=$(mktemp -t organizador-teste).js
  cat tests/apoio.js src/motor.js src/analisador.js src/executor.js tests/$t.test.js > $tmp 2>/dev/null
  print -P "%B$t%b"
  saida=$(RAIZ="$PWD" osascript -l JavaScript $tmp 2>&1); cod=$?
  print -r -- "$saida" | grep -v CG_PDF_VERBOSE
  # sem "✓" na saída o interpretador caiu no meio: também é falha
  [[ $cod == 0 && $saida == *✓* ]] || { falhou=1; [[ $saida == *falharam* ]] || print "  ✗ os testes de $t não terminaram (saída $cod)"; }
  rm -f $tmp
done
exit $falhou
