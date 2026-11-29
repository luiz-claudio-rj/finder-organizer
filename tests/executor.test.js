const TMP = ObjC.unwrap($.NSTemporaryDirectory()) + 'organizador-executor-' + Date.now();
const FM = $.NSFileManager.defaultManager;
let n = 0;
function pasta() { const p = TMP + '/caso' + (++n); criarPasta(p); return p; }
function grava(caminho, texto) { criarPasta(pastaDe(caminho)); $(texto || 'x').writeToFileAtomicallyEncodingError(caminho, true, 4, null); return caminho; }
function le(caminho) { const s = $.NSString.stringWithContentsOfFileEncodingError(caminho, 4, null); return s.isNil() ? null : ObjC.unwrap(s); }
function lista(dir) { const l = FM.contentsOfDirectoryAtPathError(dir, null); return l.isNil() ? null : ObjC.deepUnwrap(l).map(x => x.normalize('NFC')).sort(); }

teste('move e cria as pastas que faltam', () => {
  const p = pasta(), a = grava(p + '/conta.pdf', 'A'), b = grava(p + '/foto.png', 'B');
  const r = executar({ base: null, grupos: [{ destino: 'Financeiro/Boletos', caminhos: [a] }, { destino: 'Imagens', caminhos: [b] }], lixeira: [] });
  igual(r.falhas, []); igual(r.movimentos.length, 2);
  igual(le(p + '/Financeiro/Boletos/conta.pdf'), 'A'); igual(le(p + '/Imagens/foto.png'), 'B');
  igual(lista(p), ['Financeiro', 'Imagens']);
});
teste('nunca sobrescreve: vira "nome 2.ext"', () => {
  const p = pasta(); grava(p + '/Imagens/foto.png', 'ANTIGA'); const a = grava(p + '/foto.png', 'NOVA');
  executar({ base: null, grupos: [{ destino: 'Imagens', caminhos: [a] }], lixeira: [] });
  igual(le(p + '/Imagens/foto.png'), 'ANTIGA'); igual(le(p + '/Imagens/foto 2.png'), 'NOVA');
});
teste('dois arquivos de mesmo nome, de pastas diferentes, no mesmo destino: nenhum some', () => {
  const p = pasta(), a = grava(p + '/a/nota.txt', 'UM'), b = grava(p + '/b/nota.txt', 'DOIS'), c = grava(p + '/c/NOTA.txt', 'TRES');
  const r = executar({ base: p + '/saida', grupos: [{ destino: 'Documentos', caminhos: [a, b, c] }], lixeira: [] });
  igual(r.movimentos.length, 3);
  igual([le(p + '/saida/Documentos/nota.txt'), le(p + '/saida/Documentos/nota 2.txt'), le(p + '/saida/Documentos/NOTA 3.txt')], ['UM', 'DOIS', 'TRES']);
});
teste('nome com aspas, emoji, apóstrofo e acento decomposto: vai e volta', () => {
  const p = pasta(), nomes = ['relatório "final" 🎉.txt', "d'água $HOME `x`.txt", 'açaí'.normalize('NFD') + '.txt', '-rf *.txt'];
  const cs = nomes.map(x => grava(p + '/' + x, x));
  const r = executar({ base: null, grupos: [{ destino: 'Documentos', caminhos: cs }], lixeira: [] });
  igual(r.falhas, []); igual(lista(p), ['Documentos']); igual(lista(p + '/Documentos').length, 4);
  const d = desfazer(r);
  igual([d.voltaram, d.naoEncontrados, d.renomeados], [4, [], []]);
  igual(lista(p), nomes.map(x => x.normalize('NFC')).sort()); igual(le(cs[0]), nomes[0]);
});
teste('desfazer devolve tudo e remove as pastas que ficaram vazias', () => {
  const p = pasta(), a = grava(p + '/conta.pdf', 'A'), b = grava(p + '/foto.png', 'B');
  const r = executar({ base: null, grupos: [{ destino: 'Financeiro/Boletos', caminhos: [a] }, { destino: 'Imagens', caminhos: [b] }], lixeira: [] });
  grava(p + '/Financeiro/Boletos/.DS_Store', 'finder');
  igual(desfazer(r).voltaram, 2); igual(lista(p), ['conta.pdf', 'foto.png']);
});
teste('desfazer não remove pasta que já existia nem a que ganhou outro arquivo', () => {
  const p = pasta(); grava(p + '/Imagens/antiga.png'); const a = grava(p + '/foto.png'), b = grava(p + '/a.zip');
  const r = executar({ base: null, grupos: [{ destino: 'Imagens', caminhos: [a] }, { destino: 'Compactados', caminhos: [b] }], lixeira: [] });
  grava(p + '/Compactados/depois.zip');
  desfazer(r);
  igual(lista(p), ['Compactados', 'Imagens', 'a.zip', 'foto.png']); igual(lista(p + '/Imagens'), ['antiga.png']);
});
teste('desfazer com o lugar original ocupado: volta como "nome 2"', () => {
  const p = pasta(), a = grava(p + '/foto.png', 'ORIGINAL');
  const r = executar({ base: null, grupos: [{ destino: 'Imagens', caminhos: [a] }], lixeira: [] });
  grava(p + '/foto.png', 'INTRUSA');
  const d = desfazer(r);
  igual(d.renomeados, ['foto 2.png']); igual([le(p + '/foto.png'), le(p + '/foto 2.png')], ['INTRUSA', 'ORIGINAL']);
});
teste('desfazer: arquivo que saiu do lugar é listado, o resto volta', () => {
  const p = pasta(), a = grava(p + '/um.txt'), b = grava(p + '/dois.txt');
  const r = executar({ base: null, grupos: [{ destino: 'Documentos', caminhos: [a, b] }], lixeira: [] });
  FM.moveItemAtPathToPathError(p + '/Documentos/um.txt', p + '/fugiu.txt', null);
  const d = desfazer(r);
  igual([d.voltaram, d.naoEncontrados], [1, ['um.txt']]); igual(lista(p), ['dois.txt', 'fugiu.txt']);
});
teste('desfazer devolve arquivo editado depois', () => {
  const p = pasta(), a = grava(p + '/nota.txt', 'v1');
  const r = executar({ base: null, grupos: [{ destino: 'Documentos', caminhos: [a] }], lixeira: [] });
  grava(p + '/Documentos/nota.txt', 'v2 editada'); desfazer(r);
  igual(le(a), 'v2 editada');
});
teste('lixeira: vai para a lixeira do sistema e volta', () => {
  const p = pasta(), a = grava(p + '/organizador-teste-' + Date.now() + '.dmg', 'instalador');
  const r = executar({ base: null, grupos: [], lixeira: [a] });
  igual(r.falhas, []); igual(r.movimentos[0].lixeira, true); igual(r.bytesLixeira, 10);
  verdade(!existe(a), 'saiu da pasta'); verdade(r.movimentos[0].para.includes('/.Trash'), 'está na lixeira: ' + r.movimentos[0].para);
  igual(desfazer(r).voltaram, 1); igual(le(a), 'instalador');
});
teste('não repete o que a pasta atual já tem do destino', () => {
  const p = pasta(), a = grava(p + '/Financeiro/Boletos/conta.pdf', 'A'), b = grava(p + '/Financeiro/fatura.pdf', 'B'), c = grava(p + '/Documentos/x.pdf', 'C');
  igual(pastaDestino(a, 'Financeiro/Boletos/2026-11', null), p + '/Financeiro/Boletos/2026-11');
  igual(pastaDestino(b, 'Financeiro/Boletos', null), p + '/Financeiro/Boletos');
  igual(pastaDestino(c, 'Contratos', null), p + '/Documentos/Contratos');
  igual(pastaDestino(a, 'Financeiro/Boletos/2026-11', p + '/saida'), p + '/saida/Financeiro/Boletos/2026-11');
  verdade(jaNoLugar(grava(p + '/financeiro/BOLETOS/2026-11/z.pdf'), 'Financeiro/Boletos/2026-11', null));
  const r = executar({ base: null, grupos: [{ destino: 'Financeiro/Boletos/2026-11', caminhos: [a] }, { destino: 'Financeiro/Boletos', caminhos: [b] }], lixeira: [] });
  igual(r.falhas, []); igual(le(p + '/Financeiro/Boletos/2026-11/conta.pdf'), 'A'); igual(le(p + '/Financeiro/Boletos/fatura.pdf'), 'B');
  igual(lista(p + '/Financeiro'), ['Boletos']);
  desfazer(r); igual([le(a), le(b)], ['A', 'B']); igual(lista(p + '/Financeiro/Boletos'), ['2026-11', 'conta.pdf']);
});
teste('arquivo que já está na pasta de destino não é movido', () => {
  const p = pasta(), a = grava(p + '/Prints/tela.png');
  verdade(jaNoLugar(a, 'Prints', null)); verdade(!jaNoLugar(a, 'Imagens', null)); verdade(jaNoLugar(a, 'prints', p));
  verdade(jaNoLugar(grava(p + '/Financeiro/Boletos/b.pdf'), 'Financeiro/Boletos', null));
  const r = executar({ base: null, grupos: [{ destino: 'Prints', caminhos: [a] }], lixeira: [] });
  igual(r.movimentos, []); igual(lista(p + '/Prints'), ['tela.png']);
});
teste('arquivo sumido vira falha sem interromper os outros', () => {
  const p = pasta(), a = grava(p + '/fica.txt');
  const r = executar({ base: null, grupos: [{ destino: 'Documentos', caminhos: [p + '/sumiu.txt', a] }], lixeira: [] });
  igual(r.falhas.length, 1); igual(r.movimentos.length, 1);
});
teste('nome de pasta digitado pela pessoa não escapa do lugar', () => {
  igual(limparDestino('../../etc'), 'etc'); igual(limparDestino('/Financeiro//Boletos/'), 'Financeiro/Boletos');
  igual(limparDestino('  '), 'Outros'); igual(limparDestino('a:b'), 'a b'); igual(limparDestino('.oculta'), 'oculta');
  const p = pasta(), a = grava(p + '/dentro/x.txt');
  executar({ base: null, grupos: [{ destino: '../../fora', caminhos: [a] }], lixeira: [] });
  igual(lista(p + '/dentro'), ['fora']);
});
teste('pasta de destino que é atalho para outro lugar: o arquivo não sai do lugar', () => {
  const p = pasta(), fora = pasta(), a = grava(p + '/foto.png', 'A'), b = grava(p + '/doc.txt', 'B'), c = grava(p + '/x.zip', 'C');
  FM.createSymbolicLinkAtPathWithDestinationPathError(p + '/Imagens', fora, null);
  grava(p + '/Compactados', 'sou um arquivo, não uma pasta');
  const r = executar({ base: null, grupos: [{ destino: 'Imagens', caminhos: [a] }, { destino: 'Documentos', caminhos: [b] }, { destino: 'Compactados', caminhos: [c] }], lixeira: [] });
  igual(lista(fora), []); igual(r.falhas.length, 2); igual(r.movimentos.length, 1);
  igual(le(a), 'A'); igual(le(c), 'C'); igual(le(p + '/Documentos/doc.txt'), 'B');
});
teste('desfazer que falha pode ser tentado de novo', () => {
  const p = pasta(), a = grava(p + '/origem/x.txt', 'X'), b = grava(p + '/origem/y.txt', 'Y');
  const r = executar({ base: p + '/saida', grupos: [{ destino: 'Documentos', caminhos: [a, b] }], lixeira: [] });
  FM.removeItemAtPathError(p + '/origem', null); grava(p + '/origem', 'um arquivo no lugar da pasta');
  const d1 = desfazer(r);
  igual([d1.voltaram, d1.falhas.length, d1.restantes.length], [0, 2, 2]);
  FM.removeItemAtPathError(p + '/origem', null);
  const d2 = desfazer(Object.assign({}, r, { movimentos: d1.restantes }));
  igual([d2.voltaram, d2.restantes.length], [2, 0]); igual([le(a), le(b)], ['X', 'Y']);
});
teste('pasta criada para um arquivo que não entrou não fica para trás', () => {
  const p = pasta();
  const r = executar({ base: p, grupos: [{ destino: 'Vazia/Dentro', caminhos: [p + '/nao-existe.txt'] }], lixeira: [] });
  igual(r.falhas.length, 1); igual(lista(p), []); igual(r.pastasCriadas, []);
});
teste('uma falha não interrompe os outros arquivos', () => {
  const p = pasta(), longo = 'n'.repeat(250) + '.txt', a = grava(p + '/' + longo, 'A'), b = grava(p + '/ok.txt', 'B');
  grava(p + '/Documentos/' + longo, 'JA EXISTE');
  const r = executar({ base: null, grupos: [{ destino: 'Documentos', caminhos: [a, b] }], lixeira: [] });
  igual(r.falhas.length, 1); igual(le(p + '/Documentos/ok.txt'), 'B'); igual(le(a), 'A'); igual(le(p + '/Documentos/' + longo), 'JA EXISTE');
});
teste('histórico ilegível é guardado ao lado, não apagado', () => {
  criarPasta(pastaDeApoio()); $('{ "isto não é": ').writeToFileAtomicallyEncodingError(arquivoHistorico(), true, 4, null);
  igual(lerHistorico(), []);
  verdade(lista(pastaDeApoio()).some(n => n.startsWith('historico-ilegivel-')), 'cópia guardada');
  $(JSON.stringify([{ id: 'ok', movimentos: [] }, { id: 'sem-movimentos' }, null])).writeToFileAtomicallyEncodingError(arquivoHistorico(), true, 4, null);
  igual(lerHistorico().map(r => r.id), ['ok']);
  FM.removeItemAtPathError(arquivoHistorico(), null);
});
teste('nomeLivre conta a partir de 2 e respeita o lote', () => {
  const p = pasta(); grava(p + '/a.txt'); grava(p + '/a 2.txt');
  igual(nomeLivre(p, 'a.txt'), 'a 3.txt'); igual(nomeLivre(p, 'b'), 'b');
  const oc = {}; oc[(p + '/b').toLowerCase()] = true; igual(nomeLivre(p, 'B', oc), 'B 2');
});
teste('histórico: grava, lê do mais novo para o mais antigo e marca o desfeito', () => {
  const p = pasta(), a = grava(p + '/x.txt'), b = grava(p + '/y.txt');
  const r1 = executar({ base: null, grupos: [{ destino: 'Documentos', caminhos: [a] }], lixeira: [] }); r1.id = 'um';
  const r2 = executar({ base: null, grupos: [{ destino: 'Documentos', caminhos: [b] }], lixeira: [] }); r2.id = 'dois';
  gravarHistorico(r1); gravarHistorico(r2); gravarHistorico(executar({ base: null, grupos: [], lixeira: [] }));
  igual(lerHistorico().map(r => r.id), ['dois', 'um']);
  marcarDesfeito('um'); igual(lerHistorico().map(r => !!r.desfeito), [false, true]);
});
FM.removeItemAtPathError(TMP, null);

// ── renomear e tirar senha ──
teste('nome seguro: mantém a extensão e tira o que não pode', () => {
  igual(nomeSeguro('Fatura (1).pdf', 'Fatura Luz - Ampla'), 'Fatura Luz - Ampla.pdf');
  igual(nomeSeguro('Fatura (1).PDF', 'Conta de luz.pdf'), 'Conta de luz.PDF');
  igual(nomeSeguro('a.pdf', '../../etc/passwd'), '.. .. etc passwd.pdf'.replace(/^\.+\s*/, ''));
  igual(nomeSeguro('a.pdf', '   '), ''); igual(nomeSeguro('a.pdf', 'a.pdf'), ''); igual(nomeSeguro('a.pdf', 'a'), '');
  igual(nomeSeguro('semext', 'novo:nome'), 'novo nome');
});
teste('move com o nome novo e o desfazer devolve o nome antigo', () => {
  const p = pasta(), a = grava(p + '/Fatura (1).pdf', 'A');
  const r = executar({ base: null, grupos: [{ destino: 'Financeiro/Faturas', caminhos: [a] }], lixeira: [], nomes: { [a]: 'Fatura Luz - Ampla' } });
  igual(r.falhas, []); igual(le(p + '/Financeiro/Faturas/Fatura Luz - Ampla.pdf'), 'A');
  igual(r.movimentos[0].pedido, 'Fatura Luz - Ampla.pdf');
  igual(desfazer(r).voltaram, 1);
  igual(lista(p), ['Fatura (1).pdf']);
});
teste('nome novo que já existe no destino ganha número, sem sobrescrever', () => {
  const p = pasta(); grava(p + '/Faturas/Conta.pdf', 'ANTIGA'); const a = grava(p + '/x.pdf', 'NOVA'), b = grava(p + '/y.pdf', 'OUTRA');
  executar({ base: null, grupos: [{ destino: 'Faturas', caminhos: [a, b] }], lixeira: [], nomes: { [a]: 'Conta', [b]: 'Conta' } });
  igual([le(p + '/Faturas/Conta.pdf'), le(p + '/Faturas/Conta 2.pdf'), le(p + '/Faturas/Conta 3.pdf')], ['ANTIGA', 'NOVA', 'OUTRA']);
});
teste('arquivo que já está na pasta certa só troca de nome, e o desfazer destroca', () => {
  const p = pasta(), a = grava(p + '/Financeiro/Faturas/Fatura (1).pdf', 'A'), b = grava(p + '/Financeiro/Faturas/fica.pdf', 'B');
  const r = executar({ base: null, grupos: [{ destino: 'Financeiro/Faturas', caminhos: [a, b] }], lixeira: [], nomes: { [a]: 'Fatura Luz' } });
  igual(lista(p + '/Financeiro/Faturas'), ['Fatura Luz.pdf', 'fica.pdf']);
  igual(r.movimentos.length, 1); igual(r.pastasCriadas, []);
  desfazer(r);
  igual(lista(p + '/Financeiro/Faturas'), ['Fatura (1).pdf', 'fica.pdf']);
});
teste('tira a senha: fica uma cópia aberta no lugar e o desfazer traz o protegido de volta', () => {
  const p = pasta(); criarPasta(p);
  const a = pdfComSenha(p + '/Fatura.pdf', 'Padaria Estrela Ltda', '1234');
  igual(estadoPDF(a).trancado, true);
  const r = executar({ base: null, grupos: [{ destino: 'Faturas', caminhos: [a] }], lixeira: [], nomes: { [a]: 'Fatura - Padaria Estrela' }, senhas: { [a]: '1234' } });
  igual(r.falhas, []);
  const novo = p + '/Faturas/Fatura - Padaria Estrela.pdf';
  igual(estadoPDF(novo), { trancado: false, paginas: 1 });
  verdade(existe(r.movimentos[0].protegido), 'o protegido está na lixeira');
  verdade(JSON.stringify(r).indexOf('1234') < 0, 'a senha não entra no registro');
  igual(lista(p + '/Faturas'), ['Fatura - Padaria Estrela.pdf']);
  igual(desfazer(r).voltaram, 1);
  igual(lista(p), ['Fatura.pdf']); igual(estadoPDF(a).trancado, true);
});
teste('senha errada: o arquivo é movido, continua protegido e a falha é avisada', () => {
  const p = pasta(); criarPasta(p);
  const a = pdfComSenha(p + '/Fatura.pdf', 'x', '1234');
  const r = executar({ base: null, grupos: [{ destino: 'Faturas', caminhos: [a] }], lixeira: [], senhas: { [a]: '9999' } });
  igual(r.falhas.length, 1); igual(estadoPDF(p + '/Faturas/Fatura.pdf').trancado, true);
  igual(lista(p + '/Faturas'), ['Fatura.pdf']);
});
relatorio();
