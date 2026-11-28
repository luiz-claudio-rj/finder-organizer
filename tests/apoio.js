// apoio.js — o mínimo para testar: teste(), igual(), verdade() e o relatório final.
ObjC.import('Foundation'); ObjC.import('stdlib');
var __falhas = [], __total = 0;
function teste(nome, fn) {
  __total++;
  try { fn(); } catch (e) { __falhas.push(nome + ': ' + (e && e.message ? e.message : e)); }
}
function igual(a, b, msg) {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x !== y) throw new Error((msg ? msg + ' — ' : '') + 'esperado ' + y + ', veio ' + x);
}
function verdade(v, msg) { if (!v) throw new Error(msg || 'esperado verdadeiro'); }
function relatorio() {
  if (__falhas.length) {
    const txt = __falhas.map(f => '  ✗ ' + f).join('\n') + '\n  ' + __falhas.length + ' de ' + __total + ' falharam\n';
    $.NSFileHandle.fileHandleWithStandardOutput.writeData($(txt).dataUsingEncoding(4));
    $.exit(1);
  }
  return '  ✓ ' + __total + ' testes';
}
