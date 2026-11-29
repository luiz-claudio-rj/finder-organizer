const RAIZ_REGRAS = ObjC.unwrap($.NSProcessInfo.processInfo.environment.objectForKey("RAIZ")) + "/src/regras.json";
const TMP = ObjC.unwrap($.NSTemporaryDirectory()) + 'organizador-analisador-' + Date.now();
const FM = $.NSFileManager.defaultManager;
FM.createDirectoryAtPathWithIntermediateDirectoriesAttributesError(TMP, true, $(), null);
function grava(nome, texto) { $(texto).writeToFileAtomicallyEncodingError(TMP + '/' + nome, true, 4, null); return TMP + '/' + nome; }
function pdfCom(texto) {                      // PDF mínimo de uma página, com a tabela de referências certa
  const fluxo = 'BT /F1 12 Tf 40 700 Td (' + texto.replace(/[()\\]/g, '\\$&') + ') Tj ET';
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '<< /Length ' + fluxo.length + ' >>\nstream\n' + fluxo + '\nendstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  let s = '%PDF-1.4\n'; const pos = [];
  objs.forEach((o, i) => { pos.push(s.length); s += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const xref = s.length;
  s += 'xref\n0 6\n0000000000 65535 f \n' + pos.map(p => ('0000000000' + p).slice(-10) + ' 00000 n \n').join('');
  return s + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
}
function origem(caminho, urls) {              // grava o atributo como o navegador grava: plist binário
  const d = $.NSPropertyListSerialization.dataWithPropertyListFormatOptionsError($(urls), 200, 0, null);
  const hex = ObjC.unwrap(d.description).replace(/[<> ]/g, '');
  rodar('/usr/bin/xattr', ['-wx', 'com.apple.metadata:kMDItemWhereFroms', hexDe(d), caminho]);
}
function hexDe(d) {
  const b64 = ObjC.unwrap(d.base64EncodedStringWithOptions(0)), bin = $.NSData.alloc.initWithBase64EncodedStringOptions(b64, 0);
  let h = ''; const p = bin.bytes;
  for (let i = 0; i < bin.length; i++) h += ('0' + (p[i] & 255).toString(16)).slice(-2);
  return h;
}

teste('nome, extensão e tamanho', () => {
  const f = fatoDe(grava('Relatório Final.TXT', 'abc'));
  igual([f.nome, f.ext, f.tamanho, f.pasta], ['Relatório Final.TXT', 'txt', 3, false]);
});
teste('arquivo sem extensão e arquivo oculto', () => {
  igual(fatoDe(grava('Makefile', 'x')).ext, ''); igual(fatoDe(grava('.oculto', 'x')).ext, '');
});
teste('origem do download vira domínio, sem www e sem repetir', () => {
  const c = grava('extrato.pdf', 'x');
  origem(c, ['https://www.nubank.com.br/a/b.pdf', 'https://app.nubank.com.br/', 'https://www.nubank.com.br/outra']);
  igual(fatoDe(c).origem, ['nubank.com.br', 'app.nubank.com.br']);
});
teste('app que recebeu o arquivo, com o AirDrop pelo nome conhecido', () => {
  const a = grava('recebido.pdf', 'x'), b = grava('airdrop.jpg', 'x');
  rodar('/usr/bin/xattr', ['-w', 'com.apple.quarantine', '0083;65f00000;WhatsApp;', a]);
  rodar('/usr/bin/xattr', ['-w', 'com.apple.quarantine', '0081;65f00000;sharingd;ABC-123', b]);
  igual([fatoDe(a).app, fatoDe(b).app, fatoDe(grava('local.txt', 'x')).app], ['WhatsApp', 'AirDrop', '']);
});
teste('arquivo sem atributo de origem', () => igual(fatoDe(grava('semorigem.txt', 'x')).origem, []));
teste('PDF com linha digitável', () => {
  const f = fatoDe(grava('conta.pdf', pdfCom('Linha: 00190.50095 40144.816069 06809.350314 3 37370000000100')));
  igual(f.padroes.linha_digitavel, true); igual(f.padroes.chave_nfe, false);
});
teste('PDF de boleto: guarda o vencimento e o começo do texto, sem acento', () => {
  const f = fatoDe(grava('venc.pdf', pdfCom('Vencimento: 00190.50095 40144.816069 06809.350314 3 37370000000100')));
  verdade(f.vencimento > 0, 'tem vencimento'); verdade(f.texto.startsWith('vencimento: 00190'), f.texto);
});
teste('PDF sem nada de especial', () => igual(fatoDe(grava('carta.pdf', pdfCom('Prezado cliente, segue a carta.'))).padroes.linha_digitavel, false));
teste('PDF com lixo dentro não trava e cai no tipo', () => {
  const f = fatoDe(grava('quebrado.pdf', 'isto nao e um pdf \u0000\u0001\u0002'));
  igual(f.padroes.linha_digitavel, false); igual(propor([f], JSON.parse(textoArquivo(RAIZ_REGRAS))).grupos[0].destino, 'Documentos');
});
teste('XML de nota fiscal', () => {
  const base = '3326111234567800019555001000012345112345678';
  let s = 0; base.split('').reverse().forEach((c, i) => { s += (+c) * (2 + (i % 8)); });
  const dv = s % 11 < 2 ? 0 : 11 - (s % 11);
  igual(fatoDe(grava('nfe.xml', '<nfeProc><chNFe>' + base + dv + '</chNFe></nfeProc>')).padroes.chave_nfe, true);
});
teste('download pela metade fica marcado', () => igual(fatoDe(grava('filme.mkv.crdownload', 'x')).baixando, true));
teste('pasta e app são pasta; arquivo sumido também fica de fora', () => {
  FM.createDirectoryAtPathWithIntermediateDirectoriesAttributesError(TMP + '/Uma Pasta', true, $(), null);
  FM.createDirectoryAtPathWithIntermediateDirectoriesAttributesError(TMP + '/Falso.app/Contents', true, $(), null);
  igual(fatoDe(TMP + '/Uma Pasta').pasta, true); igual(fatoDe(TMP + '/Falso.app').pasta, true);
  igual(fatoDe(TMP + '/nao-existe.txt').pasta, true);
});
teste('captura de tela pelo nome', () => igual(fatoDe(grava('Captura de Tela 2026-11-28 às 10.00.00.png', 'x')).capturaDeTela, true));
teste('tipo pelo sistema', () => igual(fatoDe(grava('foto.heic', 'x')).uti, ['public.image']));
teste('duplicados: fica o original, o diferente de mesmo tamanho não entra', () => {
  const a = grava('contrato.pdf', 'conteudo igual'), b = grava('contrato (1).pdf', 'conteudo igual'),
        c = grava('contrato cópia.pdf', 'conteudo igual'), d = grava('outro.pdf', 'conteudo IGUAL');
  const fs = marcarDuplicados([b, a, c, d].map(fatoDe));
  igual(fs.map(f => f.duplicado), [true, false, true, false]);
  igual(fs[0].duplicadoDe, a); igual(fs[1].copias.sort(), [b, c].sort());
});
teste('duplicados com aspas e emoji no nome', () => {
  const a = grava('nota "final" 🎉.txt', 'mesmo'), b = grava('nota "final" 🎉 2.txt', 'mesmo');
  igual(marcarDuplicados([a, b].map(fatoDe)).map(f => f.duplicado), [false, true]);
});
teste('ano ou número no nome não faz o arquivo parecer cópia', () => {
  igual(['Relatório 2024.pdf', 'iPhone 15.pdf', 'Fatura-12.pdf', 'nota (1).pdf', 'nota 2.pdf', 'nota cópia.pdf'].map(pareceCopia), [false, false, false, true, true, true]);
});
teste('arquivos vazios não são duplicados', () => {
  igual(marcarDuplicados([grava('v1.txt', ''), grava('v2.txt', '')].map(fatoDe)).map(f => f.duplicado), [false, false]);
});
teste('instalador usado: casa pelo nome limpo', () => {
  const fs = ['Figma-125.1.5-arm64.dmg', 'googlechrome.dmg', 'Docker.dmg', 'zoomusInstallerFull.pkg', 'Desconhecido.dmg', 'go1.22.pkg', 'figma.zip']
    .map(n => fatoDe(grava(n, n)));
  marcarInstaladores(fs, ['Figma', 'Google Chrome', 'Docker', 'zoom.us', 'Go2Shell']);
  igual(fs.map(f => f.instaladorUsado), ['Figma', 'Google Chrome', 'Docker', 'zoom.us', null, null, null]);
});
teste('instalador usado: nome parecido não basta', () => {
  const fs = ['Codex.dmg', 'CodeRunner.dmg', 'ZoomIt.dmg', 'Pagesync.dmg', 'Numbers2Words.pkg', 'Final.pkg', 'Microsoft.pkg', 'Notion Calendar.dmg']
    .map(n => fatoDe(grava(n, n)));
  marcarInstaladores(fs, ['Code', 'zoom', 'Pages', 'Numbers', 'Final Cut Pro', 'Microsoft Word', 'Notion']);
  igual(fs.map(f => f.instaladorUsado), [null, null, null, null, null, null, null, null]);
});
teste('listarPasta: primeiro nível, sem ocultos', () => {
  const l = listarPasta(TMP).map(c => c.split('/').pop());
  verdade(l.includes('Makefile') && l.includes('Uma Pasta') && !l.includes('.oculto'));
});

teste('PDF com senha: fica marcado como trancado e sem texto', () => {
  SENHAS.tentar = []; SENHAS.de = {};
  const c = pdfComSenha(TMP + '/Fatura (7).pdf', 'Padaria Estrela Ltda', '1234');
  const f = fatoDe(c);
  verdade(f.trancado); verdade(!f.protegido); igual(f.texto, '');
});
teste('PDF com senha: abre com a senha digitada, lê a empresa e guarda a senha só na memória', () => {
  SENHAS.tentar = ['0000', '1234']; SENHAS.de = {};
  const c = pdfComSenha(TMP + '/Fatura (8).pdf', 'Padaria Estrela Ltda', '1234');
  const f = fatoDe(c);
  verdade(!f.trancado); verdade(f.protegido);
  igual(f.conta.emissor, 'Padaria Estrela');
  igual(SENHAS.de[c], '1234');
  verdade(JSON.stringify(f).indexOf('1234') < 0, 'a senha não entra no fato');
  SENHAS.tentar = []; SENHAS.de = {};
});
teste('PDF sem senha não fica marcado', () => {
  const f = fatoDe(grava('aberta.pdf', pdfCom('Padaria Estrela Ltda')));
  verdade(!f.trancado); verdade(!f.protegido); igual(f.conta.emissor, 'Padaria Estrela');
});
FM.removeItemAtPathError(TMP, null);
relatorio();
