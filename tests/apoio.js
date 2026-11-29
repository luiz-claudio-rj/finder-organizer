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

function pdfMin(texto) {
  const fluxo = 'BT /F1 12 Tf 40 700 Td (' + texto + ') Tj ET';
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '<< /Length ' + fluxo.length + ' >>\nstream\n' + fluxo + '\nendstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let s = '%PDF-1.4\n'; const pos = [];
  objs.forEach((o, i) => { pos.push(s.length); s += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const xref = s.length;
  s += 'xref\n0 6\n0000000000 65535 f \n' + pos.map(p => ('0000000000' + p).slice(-10) + ' 00000 n \n').join('');
  return s + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
}
// PDF de uma página protegido por senha, gravado pelo próprio sistema
function pdfComSenha(caminho, texto, senha) {
  ObjC.import('PDFKit');
  const claro = caminho + '.claro.pdf';
  $(pdfMin(texto)).writeToFileAtomicallyEncodingError(claro, true, 1, null);
  const d = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(claro));
  const o = $.NSMutableDictionary.alloc.init;
  o.setObjectForKey(senha, 'PDFDocumentUserPasswordOption'); o.setObjectForKey(senha + '-dono', 'PDFDocumentOwnerPasswordOption');
  d.writeToFileWithOptions(caminho, o);
  $.NSFileManager.defaultManager.removeItemAtPathError(claro, null);
  return caminho;
}
function estadoPDF(caminho) {
  const d = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(caminho));
  return d.isNil() ? null : { trancado: !!d.isLocked, paginas: Number(d.pageCount) };
}
