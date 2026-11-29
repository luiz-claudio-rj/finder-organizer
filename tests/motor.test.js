// Exemplos sintéticos: nenhum documento real. O boleto abaixo é o exemplo público de documentação do BB.
const REGRAS = JSON.parse(ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(
  ObjC.unwrap($.NSProcessInfo.processInfo.environment.objectForKey('RAIZ')) + '/src/regras.json', 4, null)));
const BOLETO = '00190.50095 40144.816069 06809.350314 3 37370000000100';

function f(extra) {
  return Object.assign({ caminho: '/t/' + (extra.nome || 'a.bin'), nome: 'a.bin', ext: 'bin', tamanho: 10, criado: 0, uti: [],
                         origem: [], capturaDeTela: false, padroes: {}, duplicado: false, instaladorUsado: null,
                         pasta: false, baixando: false }, extra);
}
// conta os dígitos verificadores por um caminho diferente do motor, para o teste não se validar sozinho
function mod11(num, fim) {
  let s = 0; const d = num.split('').reverse();
  d.forEach((c, i) => { s += (+c) * (2 + (i % 8)); });
  return fim(s % 11);
}
function chaveValida(uf, mes) {
  const base = uf + '26' + mes + '12345678000195' + '55' + '001' + '000012345' + '1' + '12345678';
  return base + mod11(base, r => (r < 2 ? 0 : 11 - r));
}
function arrecadacao(seg, mod) {              // 4 blocos de 11 dígitos, cada um com o seu DV
  const blocos = ['8' + '4' + seg + '00000001', '23456789012', '34567890123', '45678901234'];
  const m10 = n => { let s = 0; n.split('').reverse().forEach((c, i) => { let p = +c * (i % 2 ? 1 : 2); s += p > 9 ? p - 9 : p; }); return (10 - s % 10) % 10; };
  return blocos.map(b => b + '-' + (mod === 10 ? m10(b) : mod11(b, r => (r < 2 ? 0 : (r === 10 ? 1 : 11 - r))))).join(' ');
}
const grupoDe = fato => {
  const p = propor([fato], REGRAS);
  return p.grupos[0] ? p.grupos[0].destino : (p.atencao[0] ? '@lixeira' : 'ignorado');
};

teste('boleto: linha com pontos e espaços', () => verdade(linhaDigitavel('Pague: ' + BOLETO + ' até o vencimento')));
teste('boleto: 47 dígitos contíguos', () => verdade(linhaDigitavel(BOLETO.replace(/\D/g, ''))));
teste('boleto: um dígito verificador trocado não casa', () => verdade(!linhaDigitavel(BOLETO.replace('50095', '50096'))));
teste('boleto: CNPJ e telefones colados não viram boleto', () =>
  verdade(!linhaDigitavel('CNPJ 12.345.678/0001-95 Tel 21 99999-8888 21 98888-7777 CEP 24400-000 Pedido 12345678901234567890123456789012345678901234567')));
teste('boleto: zeros não casam', () => verdade(!linhaDigitavel('0'.repeat(47))));
teste('conta de concessionária: 48 dígitos, módulo 10', () => verdade(linhaDigitavel(arrecadacao('6', 10))));
teste('conta de concessionária: 48 dígitos, módulo 11', () => verdade(linhaDigitavel(arrecadacao('8', 11))));
teste('conta de concessionária: DV errado não casa', () => {
  const l = arrecadacao('6', 10); const ult = +l.slice(-1);
  verdade(!linhaDigitavel(l.slice(0, -1) + ((ult + 1) % 10)));
});
teste('NF-e: chave válida', () => verdade(chaveNFe('Chave de acesso ' + chaveValida('33', '11'))));
teste('NF-e: chave em grupos de 4', () => verdade(chaveNFe(chaveValida('35', '03').replace(/(\d{4})/g, '$1 ').trim())));
teste('NF-e: UF 99 não casa', () => verdade(!chaveNFe(chaveValida('99', '11'))));
teste('NF-e: mês 13 não casa', () => verdade(!chaveNFe(chaveValida('33', '13'))));
teste('NF-e: dígito verificador errado não casa', () => {
  const c = chaveValida('33', '11'); verdade(!chaveNFe(c.slice(0, 43) + ((+c[43] + 1) % 10)));
});

teste('semAcento junta caixa, acento e forma decomposta', () => igual(semAcento('Cômprovante'.normalize('NFD')), 'comprovante'));
teste('nome ignora acento e caixa', () => verdade(casa({ nome: { contem: 'comprovante' } }, f({ nome: 'COMPROVANTE-Pix.pdf' }))));
teste('origem casa subdomínio e não casa sufixo parecido', () => {
  verdade(casa({ origem: ['nubank.com.br'] }, f({ origem: ['app.nubank.com.br'] })));
  verdade(!casa({ origem: ['nubank.com.br'] }, f({ origem: ['meunubank.com.br'] })));
});
teste('condição desconhecida ou vazia nunca casa', () => {
  verdade(!casa({ inventada: true }, f({}))); verdade(!casa({}, f({})));
});
teste('todas e qualquer aninhadas', () =>
  verdade(casa({ todas: [{ extensao: ['PDF'] }, { qualquer: [{ nome: { comeca_com: 'x' } }, { tamanho: { maior_que: 5 } }] }] }, f({ ext: 'pdf' }))));
teste('data: mais antigo que N dias', () =>
  verdade(casa({ data: { mais_antigo_que_dias: 30 } }, f({ criado: 0, agora: 40 * 86400000 }))));

teste('ordem: PDF de boleto vai para Boletos, não Documentos', () =>
  igual(grupoDe(f({ nome: 'x.pdf', ext: 'pdf', padroes: { linha_digitavel: true } })), 'Financeiro/Boletos'));
teste('ordem: boleto vence nota fiscal', () =>
  igual(grupoDe(f({ nome: 'conta.pdf', ext: 'pdf', padroes: { linha_digitavel: true, chave_nfe: true } })), 'Financeiro/Boletos'));
teste('comprovante de pagamento que traz a linha do boleto é comprovante', () =>
  igual(grupoDe(f({ nome: 'Comprovante de pagamento.pdf', ext: 'pdf', padroes: { linha_digitavel: true } })), 'Financeiro/Comprovantes'));
teste('nota fiscal em XML', () => igual(grupoDe(f({ nome: 'n.xml', ext: 'xml', padroes: { chave_nfe: true } })), 'Notas fiscais'));
teste('comprovante pelo nome', () => igual(grupoDe(f({ nome: 'Comprovante Pix.png', ext: 'png' })), 'Financeiro/Comprovantes'));
teste('comprovante pela origem, com o domínio no motivo', () => {
  const p = propor([f({ nome: 'x.pdf', ext: 'pdf', origem: ['app.nubank.com.br'] })], REGRAS);
  igual(p.grupos[0].destino, 'Financeiro/Comprovantes'); igual(p.grupos[0].motivo, 'Baixado de app.nubank.com.br');
});
teste('planilha baixada do banco não vira comprovante', () =>
  igual(grupoDe(f({ nome: 'lancamentos.csv', ext: 'csv', origem: ['itau.com.br'] })), 'Planilhas'));
teste('extrato em planilha vai para Extratos', () => igual(grupoDe(f({ nome: 'extrato.csv', ext: 'csv' })), 'Financeiro/Extratos'));
teste('WhatsApp pelo nome', () => igual(grupoDe(f({ nome: 'WhatsApp Image 2026-11-01.jpeg', ext: 'jpeg' })), 'WhatsApp'));
teste('recebido pelo app: WhatsApp pega o que não tem o nome padrão, mas o assunto vence o canal', () => {
  igual(grupoDe(f({ nome: 'lista de compras.pdf', ext: 'pdf', app: 'WhatsApp' })), 'WhatsApp');
  igual(grupoDe(f({ nome: 'IMG_0012.jpg', ext: 'jpg', app: 'whatsapp' })), 'WhatsApp');
  igual(grupoDe(f({ nome: 'conta.pdf', ext: 'pdf', app: 'WhatsApp', padroes: { linha_digitavel: true } })), 'Financeiro/Boletos');
  igual(grupoDe(f({ nome: 'Contrato social.pdf', ext: 'pdf', app: 'WhatsApp' })), 'Contratos');
  igual(grupoDe(f({ nome: 'foto.jpg', ext: 'jpg', app: 'Brave' })), 'Imagens');
  verdade(!casa({ recebido_por: ['WhatsApp'] }, f({ app: '' })));
});
teste('prints de outros apps e gravações de tela', () => {
  igual(grupoDe(f({ nome: 'SCR-20261128.png', ext: 'png', app: 'Shottr' })), 'Prints');
  igual(grupoDe(f({ nome: 'Gravação de Tela 2026-11-28 às 10.00.00.mov', ext: 'mov' })), 'Prints');
  igual(grupoDe(f({ nome: 'manual.pdf', ext: 'pdf', app: 'Shottr' })), 'Documentos');
});
teste('print pelo metadado', () => igual(grupoDe(f({ nome: 'Captura.png', ext: 'png', capturaDeTela: true })), 'Prints'));
teste('tipo: imagem, vídeo, planilha, compactado, instalador', () => {
  igual(grupoDe(f({ nome: 'a.heic', ext: 'heic' })), 'Imagens'); igual(grupoDe(f({ nome: 'a.MOV', ext: 'MOV' })), 'Vídeos');
  igual(grupoDe(f({ nome: 'a.xlsx', ext: 'xlsx' })), 'Planilhas'); igual(grupoDe(f({ nome: 'a.zip', ext: 'zip' })), 'Compactados');
  igual(grupoDe(f({ nome: 'a.dmg', ext: 'dmg' })), 'Instaladores');
});
teste('tipo pelo UTType quando a extensão é desconhecida', () => igual(grupoDe(f({ nome: 'a.jxl', ext: 'jxl', uti: ['public.image'] })), 'Imagens'));
teste('resto vai para Outros', () => igual(grupoDe(f({ nome: 'a.xyz', ext: 'xyz' })), 'Outros'));
teste('sem extensão vai para Outros', () => igual(grupoDe(f({ nome: 'Makefile', ext: '' })), 'Outros'));

teste('duplicado vai para Atenção com o grupo alternativo, fora dos cartões', () => {
  const p = propor([f({ nome: 'a (1).pdf', ext: 'pdf', duplicado: true })], REGRAS);
  igual(p.grupos.length, 0); igual(p.atencao.length, 1);
  igual(p.atencao[0].tipo, 'duplicado'); igual(p.atencao[0].grupo.destino, 'Documentos');
});
teste('instalador usado mostra o nome do app', () => {
  const p = propor([f({ nome: 'Figma.dmg', ext: 'dmg', instaladorUsado: 'Figma' })], REGRAS);
  igual(p.atencao[0].motivo, 'Parece o instalador do Figma, que já está em Aplicativos');
  igual(p.atencao[0].grupo.destino, 'Instaladores');
});
teste('uma cópia sempre fica: o arquivo mantido de um conjunto de duplicados não é sugerido para a lixeira', () => {
  const p = propor([f({ nome: 'Figma.dmg', ext: 'dmg', instaladorUsado: 'Figma', copias: ['/t/Figma (1).dmg'] }),
                    f({ nome: 'Figma (1).dmg', ext: 'dmg', instaladorUsado: 'Figma', duplicado: true })], REGRAS);
  igual(p.atencao.map(a => a.i), [1]); igual(p.grupos[0].destino, 'Instaladores'); igual(p.grupos[0].itens, [0]);
});
teste('pasta e arquivo baixando ficam de fora', () => {
  const p = propor([f({ nome: 'Pasta', pasta: true }), f({ nome: 'x.crdownload', ext: 'crdownload', baixando: true })], REGRAS);
  igual(p.grupos.length, 0); igual(p.ignorados.map(x => x.porque), ['pastas, apps e atalhos não são movidos', 'ainda está sendo baixado']);
});
teste('mesmo destino junta os motivos sem repetir', () => {
  const p = propor([f({ nome: 'Comprovante.pdf', ext: 'pdf' }), f({ nome: 'x.pdf', ext: 'pdf', origem: ['itau.com.br'] }),
                    f({ nome: 'comprovante2.pdf', ext: 'pdf' })], REGRAS);
  igual(p.grupos.length, 1); igual(p.grupos[0].itens, [0, 1, 2]);
  igual(p.grupos[0].motivo, 'O nome contém "comprovante" · Baixado de itau.com.br');
});
teste('grupos saem na ordem das regras, Outros por último', () => {
  const p = propor([f({ nome: 'a.xyz', ext: 'xyz' }), f({ nome: 'b.zip', ext: 'zip' }), f({ nome: 'c.pdf', ext: 'pdf', padroes: { linha_digitavel: true } })], REGRAS);
  igual(p.grupos.map(g => g.destino), ['Financeiro/Boletos', 'Compactados', 'Outros']);
});
teste('vencimento do boleto: fator antigo e fator depois de 2025', () => {
  igual(new Date(vencimentoBoleto(BOLETO, Date.UTC(2008, 0, 1))).toISOString().slice(0, 10), '2007-12-31');
  // o mesmo fator 3737, lido perto de 2032, cai na contagem nova (22/02/2025 + 2737 dias)
  igual(new Date(vencimentoBoleto(BOLETO, Date.UTC(2032, 7, 1))).toISOString().slice(0, 10), '2032-08-21');
  igual(vencimentoBoleto('sem boleto aqui', 0), null);
  igual(vencimentoBoleto(arrecadacao('6', 10), 0), null);
});
teste('boleto leva a marca de uma pasta por mês', () => {
  const p = propor([f({ nome: 'c.pdf', ext: 'pdf', padroes: { linha_digitavel: true } })], REGRAS);
  igual([p.grupos[0].destino, p.grupos[0].subpasta], ['Financeiro/Boletos', 'mes']);
});
teste('fatura: pelo nome e pelo texto; com linha digitável continua boleto', () => {
  igual(grupoDe(f({ nome: 'Fatura_MP_20260810.pdf', ext: 'pdf' })), 'Financeiro/Faturas');
  igual(grupoDe(f({ nome: 'x.pdf', ext: 'pdf', texto: semAcento('Resumo da fatura  Vencimento 10/12  Pagamento mínimo R$ 50') })), 'Financeiro/Faturas');
  igual(grupoDe(f({ nome: 'x.pdf', ext: 'pdf', texto: 'a palavra fatura aparece solta, sem mais nada' })), 'Documentos');
  igual(grupoDe(f({ nome: 'fatura energia.pdf', ext: 'pdf', padroes: { linha_digitavel: true } })), 'Financeiro/Boletos');
});
teste('extrato, contrato e currículo', () => {
  igual(grupoDe(f({ nome: 'Extrato novembro.pdf', ext: 'pdf' })), 'Financeiro/Extratos');
  igual(grupoDe(f({ nome: 'x.pdf', ext: 'pdf', texto: 'extrato de conta corrente saldo anterior' })), 'Financeiro/Extratos');
  // falar de extrato e de saldo no meio de um e-mail ou de um relatório não faz do arquivo um extrato
  igual(grupoDe(f({ nome: 'x.pdf', ext: 'pdf', texto: 'segue o extrato pedido; o saldo fechou negativo no mes' })), 'Documentos');
  igual(grupoDe(f({ nome: 'Contrato de locação.pdf', ext: 'pdf' })), 'Contratos');
  igual(grupoDe(f({ nome: 'x.pdf', ext: 'pdf', texto: 'de um lado a contratante e de outro a contratada' })), 'Contratos');
  igual(grupoDe(f({ nome: 'contrato.png', ext: 'png' })), 'Imagens');
  igual(grupoDe(f({ nome: 'Currículo 2026.docx', ext: 'docx' })), 'Currículos');
  igual(grupoDe(f({ nome: 'CV - Fulano.pdf', ext: 'pdf' })), 'Currículos');
  igual(grupoDe(f({ nome: 'cvs-relatorio.pdf', ext: 'pdf' })), 'Documentos');
});
teste('nota fiscal pelo nome e pelo texto', () => {
  igual(grupoDe(f({ nome: 'NFSe_123.pdf', ext: 'pdf' })), 'Notas fiscais');
  igual(grupoDe(f({ nome: 'danfe 5541.pdf', ext: 'pdf' })), 'Notas fiscais');
  igual(grupoDe(f({ nome: 'x.pdf', ext: 'pdf', texto: 'prefeitura municipal nota fiscal de servico eletronica' })), 'Notas fiscais');
  igual(grupoDe(f({ nome: 'confere.pdf', ext: 'pdf' })), 'Documentos');
});
teste('código e dados', () => {
  igual(['sql', 'json', 'sh', 'html', 'py'].map(e => grupoDe(f({ nome: 'a.' + e, ext: e }))), Array(5).fill('Código e dados'));
  igual(grupoDe(f({ nome: 'nfe.xml', ext: 'xml', padroes: { chave_nfe: true } })), 'Notas fiscais');
  igual(grupoDe(f({ nome: 'config.xml', ext: 'xml' })), 'Código e dados');
  igual(grupoDe(f({ nome: 'leia.md', ext: 'md' })), 'Documentos');
});
teste('conteudo: sem nenhuma chave conhecida não casa', () => verdade(!casa({ conteudo: {} }, f({ texto: 'qualquer' }))));

// ── nome mais claro ──
const LUZ = 'Ampla Energia e Serviços S. A.\nAvenida Oscar Niemeyer, 2000\nCNPJ 33.050.071/0001-58\nNOTA FISCAL DE ENERGIA ELÉTRICA\nCliente:\nFULANO DE TAL LTDA\nVENCIMENTO 04/09/2026';
teste('emissor: razão social encurtada', () => {
  igual(emissorDe(LUZ), 'Ampla Energia');
  igual(emissorDe('CARNÊ DE PAGAMENTO\nFIBRA + SERVICOS DE TELECOMUNICACOES LTDA\nEfí Pagamentos S.A.'), 'Fibra');
  igual(emissorDe('Fatura de Água\nCNPJ 43.776.517/0001-80\nCia de Saneamento Basico do Estado de S.P.\nCliente:\nBANCO BRADESCO S.A.'), 'Sabesp');
});
teste('emissor: pula o banco e o cliente, e cai no beneficiário', () => {
  igual(emissorDe('BANCO ITAÚ S.A.\nPagador\nJOAO SILVA LTDA\nBeneficiário: Padaria Estrela Ltda CNPJ 11.222.333/0001-44'), 'Padaria Estrela');
  igual(emissorDe('Beneficiário ESCOLA NOVA Local de pagamento QUALQUER BANCO'), 'Escola Nova');
  igual(emissorDe('nada aqui\nsó texto'), '');
});
teste('tipo de conta e vencimento escrito', () => {
  const c = dadosDaConta(LUZ, null);
  igual(c.tipo, 'Fatura Luz');
  igual(c.vencimento, Date.UTC(2026, 8, 4));
  igual(dadosDaConta('Vencimento\n99/99/2026', null).vencimento, null);
  igual(dadosDaConta(LUZ, 123).vencimento, 123, 'o vencimento da linha digitável vale mais');
});
teste('nome genérico', () => {
  verdade(nomeGenerico('Fatura (1)')); verdade(nomeGenerico('boleto_38291')); verdade(nomeGenerico('download'));
  verdade(!nomeGenerico('Fatura aguas do Rio 112026')); verdade(!nomeGenerico('Contrato aluguel')); verdade(nomeGenerico('Fatura_MP_20260810')); verdade(nomeGenerico('2026-08-4a83a050199b925d081dfefe0c7776c5')); verdade(nomeGenerico('NFSe_696420_15'));
  verdade(nomeGenerico('7e21eda9-c943-4391-9f6b-fa29fe2bf366')); verdade(nomeGenerico('fatura internet')); verdade(nomeGenerico('relatorio (2)'));
  verdade(nomeGenerico('JOAO DA SILVA', ' joao da silva – cpf')); verdade(!nomeGenerico('JOAO DA SILVA', ''));
});
teste('nome sugerido: fatura com empresa, tipo e vencimento', () => {
  const conta = dadosDaConta(LUZ, null);
  igual(nomeSugerido({ nome: 'Fatura (1).pdf', conta }, 'fatura'), 'Fatura Luz - Ampla Energia - venc. 2026-09-04');
  igual(nomeSugerido({ nome: 'x.pdf', conta: { emissor: 'Padaria Estrela', tipo: '', vencimento: null } }, 'boleto'), 'Boleto - Padaria Estrela');
});
teste('nome sugerido: não mexe em nome que já cita a empresa, nem fora dos grupos de conta', () => {
  const conta = dadosDaConta(LUZ, null);
  igual(nomeSugerido({ nome: 'conta ampla agosto.pdf', conta }, 'fatura'), '');
  igual(nomeSugerido({ nome: 'CEEE Equatorial - 06102026.pdf', conta }, 'fatura'), '');
  igual(nomeSugerido({ nome: 'Fatura (1).pdf', conta: { emissor: 'Padaria Estrela', tipo: '', vencimento: null } }, 'documentos'), '');
  igual(nomeSugerido({ nome: 'Fatura (1).pdf' }, 'fatura'), '');
});
teste('emissor: casos vistos em contas de verdade', () => {
  igual(emissorDe('RESIDENCIAL X\nLUMAR ADMINISTRAÇÃO DE CONDOMÍNIOS LTDA - 23.761.675/0001-59 / CNPJ:'), 'Lumar');
  igual(emissorDe('AGUAS DO RIO 4 SPE S.A\nCNPJ/MF: 42.644.220/0001-06'), 'Aguas do Rio');
  igual(emissorDe('Beneficiário Agência/Código Beneficiário Motivos de não entrega\nRESIDENCIAL ROSA SPE LTDA - 51.420.318/0001-\nPagador FULANO'), 'Residencial Rosa');
  // o cliente também é empresa e aparece antes: quem emitiu está só na linha do beneficiário
  igual(emissorDe('CLASSIFICAÇÃO: RESIDENCIAL\nACME SOLUCOES EM TECNOLOGIA LTDA\nCNPJ: **.***.980/000*-**\nBENEFICIÁRIO COMPANHIA ESTADUAL DE DISTRIBUIÇÃO ELÉTRICA UNIDADE CONSUMIDORA 6.668.010-68\nAGÊNCIA/CÓDIGO BENEFICIÁRIO\nNOME DO PAGADOR/CPF/CNPJ/ENDEREÇO ACME SOLUCOES EM TECNOLOGIA LTDA 43.564.980/0001-68'), 'CEEE');
  igual(emissorDe('Beneficiário COMPANHIA MUNICIPAL DE LIMPEZA URBANA Local de pagamento'), 'Companhia Municipal de Limpeza Urbana');
});
teste('tipo de conta: boleto de condomínio que cita energia elétrica e internet banking não vira luz nem internet', () => {
  igual(tipoDeConta('taxa condominial energia eletrica area comum internet banking'), 'Boleto Condomínio');
  igual(tipoDeConta('pague pelo internet banking'), '');
  igual(tipoDeConta('classe: residencial segmento: gas nat. residencial'), 'Fatura Gás');
});
teste('nome sugerido: arquivo salvo com o nome de quem paga', () => {
  const conta = dadosDaConta('ESCOLA NOVA LTDA\nPagador JOAO DA SILVA – CPF 111', Date.UTC(2026, 6, 20));
  igual(nomeSugerido({ nome: 'JOAO DA SILVA.pdf', conta }, 'boleto'), 'Boleto - Escola Nova - venc. 2026-07-20');
});
teste('nome sugerido: sem empresa, só troca nome genérico e só com vencimento', () => {
  const semEmpresa = { emissor: '', tipo: 'Fatura Luz', vencimento: Date.UTC(2026, 8, 4) };
  igual(nomeSugerido({ nome: 'Fatura.pdf', conta: semEmpresa }, 'fatura'), 'Fatura Luz - venc. 2026-09-04');
  igual(nomeSugerido({ nome: 'luz da casa nova.pdf', conta: semEmpresa }, 'fatura'), '');
  igual(nomeSugerido({ nome: 'Fatura.pdf', conta: { emissor: '', tipo: 'Fatura Luz', vencimento: null } }, 'fatura'), '');
});
teste('nome sugerido: print e WhatsApp', () => {
  igual(nomeSugerido({ nome: 'Captura de Tela 2026-11-28 às 14.32.10.png' }, 'print'), 'Print 2026-11-28 14h32');
  igual(nomeSugerido({ nome: 'Screenshot 2026-11-28 at 2.05.10 PM.png' }, 'print'), 'Print 2026-11-28 14h05');
  igual(nomeSugerido({ nome: 'WhatsApp Image 2026-11-20 at 10.15.22.jpeg' }, 'whatsapp'), 'WhatsApp Foto 2026-11-20 10h15');
  igual(nomeSugerido({ nome: 'Contrato aluguel.pdf' }, 'contrato'), '');
});

const NFSE = 'PREFEITURA DO MUNICÍPIO\nNOTA FISCAL ELETRÔNICA DE SERVIÇOS - NFS-e\nRPS Nº 9 Série 11, emitido em 31/07/2026\nNúmero da Nota\n00000015\nData e Hora de Emissão\n31/07/2026 15:31:34\nPRESTADOR DE SERVIÇOS\nCPF/CNPJ: Inscrição Municipal:\n11.222.333/0001-44 0.069\nNome/Razão Social:\nMARIA SOUZA TECNOLOGIA DA INFORMACAO LTD\nEndereço:\nRUA X\nTOMADOR DE SERVIÇOS\nNome/Razão Social:\nACME SOLUCOES EM TECNOLOGIA LTDA.\n43.564.980/0001-68';
teste('nota fiscal: número, data, prestador e tomador', () => {
  igual(dadosDaNota(NFSE), { numero: '15', data: '2026-07-31', prestador: 'Maria Souza', tomador: 'Acme' });
  igual(dadosDaNota('uma carta qualquer'), null);
});
teste('nota fiscal: uma só usa quem emitiu; várias do mesmo emitente usam o cliente', () => {
  const um = [{ nome: 'NFSe_1.pdf', nota: dadosDaNota(NFSE) }];
  escolherParteDasNotas(um);
  igual(nomeSugerido(um[0], 'nota_fiscal_nome'), 'Nota fiscal 15 - Maria Souza - 2026-07-31');
  const dois = [{ nome: 'NFSe_1.pdf', nota: dadosDaNota(NFSE) }, { nome: 'NFSe_2.pdf', nota: dadosDaNota(NFSE.replace('00000015', '00000016')) }];
  escolherParteDasNotas(dois);
  igual(dois.map(f => nomeSugerido(f, 'nota_fiscal')), ['Nota fiscal 15 - Acme - 2026-07-31', 'Nota fiscal 16 - Acme - 2026-07-31']);
  igual(nomeSugerido({ nome: 'nota da reforma.pdf', nota: dadosDaNota(NFSE) }, 'nota_fiscal'), '');
});
teste('fatura de cartão: banco pelo texto e vencimento com o valor no meio', () => {
  const c = dadosDaConta('Fulano de Tal\nEssa é sua fatura de agosto\nVence em\nR$ 3.918,47\n10/08/2026\nLimite total\nPagamento mínimo\nMercado Pago', null);
  igual([c.tipo, c.emissor, c.vencimento], ['Fatura Cartão', 'Mercado Pago', Date.UTC(2026, 7, 10)]);
  igual(nomeSugerido({ nome: 'Fatura_MP_20260810_unlocked.pdf', conta: c }, 'fatura'), 'Fatura Cartão - Mercado Pago - venc. 2026-08-10');
});
teste('conta de consumo vale mesmo quando o arquivo caiu em outro grupo', () => {
  const conta = dadosDaConta(LUZ, null);
  igual(nomeSugerido({ nome: '2026-08-4a83a050199b925d081dfefe0c7776c5.pdf', conta }, 'nota_fiscal'), 'Fatura Luz - Ampla Energia - venc. 2026-09-04');
});
teste('título do PDF: só quando diz mais que o nome do arquivo', () => {
  igual(nomeSugerido({ nome: 'download (3).pdf', titulo: 'Manual da lavadora LG 11kg' }, 'documentos'), 'Manual da lavadora LG 11kg');
  igual(nomeSugerido({ nome: 'download.pdf', titulo: 'Microsoft Word - rascunho.docx' }, 'documentos'), '');
  igual(nomeSugerido({ nome: 'download.pdf', titulo: 'Documento' }, 'documentos'), '');
  igual(nomeSugerido({ nome: 'manual lavadora.pdf', titulo: 'Manual da lavadora LG 11kg' }, 'documentos'), '');
  igual(nomeSugerido({ nome: 'doc.pdf', titulo: 'Fatura Enel CE 08/2026' }, 'documentos'), 'Fatura Enel CE 08-2026');
});
relatorio();
