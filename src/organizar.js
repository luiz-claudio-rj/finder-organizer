// organizar.js — ponto de entrada. Recebe os caminhos, abre a janela e liga as peças.
// Roda de dois jeitos: dentro do Organizador.app (montado pelo app/montar.sh) e pela linha de
// comando (bin/organizador), que serve para testar e tem o modo SEM_JANELA=1, que só imprime.
ObjC.import('Cocoa');
ObjC.import('WebKit');

const ID_APP = 'io.github.luiz-claudio-rj.organizador';
const CASA = ObjC.unwrap($.NSHomeDirectory());
const noApp = () => { const b = $.NSBundle.mainBundle.bundleIdentifier; return !b.isNil() && ObjC.unwrap(b) === ID_APP; };

let win = null, wv = null, ctl = null, relogio = null, paginaPronta = false, pendente = null;
const E = { caminhos: [], fatos: [], fila: [], proposta: null, auto: '' };

// ───────── apoio ─────────
function recursos() { return ambiente('ORG_RECURSOS') || ObjC.unwrap($.NSBundle.mainBundle.resourcePath); }
function lerTexto(p) { const s = $.NSString.stringWithContentsOfFileEncodingError(p, 4, null); return s.isNil() ? null : ObjC.unwrap(s); }
function til(p) { return p === CASA ? '~' : (p.startsWith(CASA + '/') ? '~' + p.slice(CASA.length) : p); }
function registrarLog(txt) {
  try {
    const arq = ambiente('ORG_LOG') || CASA + '/Library/Logs/Organizador.log';
    criarPasta(pastaDe(arq));
    if (!existe(arq)) $('').writeToFileAtomicallyEncodingError(arq, true, 4, null);
    const h = $.NSFileHandle.fileHandleForWritingAtPath(arq);
    if (h.isNil()) return;
    h.seekToEndOfFile; h.writeData($(new Date().toISOString() + ' ' + txt + '\n').dataUsingEncoding(4)); h.closeFile;
  } catch (e) {}
}
// Regras da pessoa (Application Support), se existirem e forem válidas; senão, as que vêm com o app.
function lerRegras() {
  for (const p of [pastaDeApoio() + '/regras.json', recursos() + '/regras.json']) {
    const s = lerTexto(p);
    if (!s) continue;
    try { const r = JSON.parse(s); if (Array.isArray(r) && r.length) return r; } catch (e) { registrarLog('regras inválidas em ' + p + ': ' + e.message); }
  }
  return [];
}
function tamanhoTexto(b) {
  if (!(b > 0)) return '0 KB';
  const u = ['bytes', 'KB', 'MB', 'GB', 'TB']; let i = 0;
  while (b >= 1000 && i < u.length - 1) { b /= 1000; i++; }
  return (i < 2 ? Math.max(1, Math.round(b)) : b.toFixed(1).replace('.', ',')) + ' ' + u[i];
}
// Tira os repetidos pelo arquivo em si (volume + número do arquivo), não pelo texto do caminho: o mesmo
// arquivo pode chegar escrito de dois jeitos, e não pode aparecer como duplicado dele mesmo.
function semRepetir(caminhos) {
  const vistos = {}, saida = [];
  caminhos.forEach(c => {
    c = String(c);
    if (!c) return;
    let k = c.normalize('NFC');
    const at = $.NSFileManager.defaultManager.attributesOfItemAtPathError(c, null);
    if (!at.isNil()) k = ObjC.unwrap(at.objectForKey('NSFileSystemNumber')) + ':' + ObjC.unwrap(at.objectForKey('NSFileSystemFileNumber'));
    if (!vistos[k]) { vistos[k] = true; saida.push(c); }
  });
  return saida;
}

// Uma única pasta selecionada quer dizer "organize o que tem dentro dela": entram os arquivos soltos do
// primeiro nível. Com mais de um item selecionado, as pastas continuam de fora, como sempre.
function pastaComum(caminho) {
  const at = $.NSFileManager.defaultManager.attributesOfItemAtPathError(caminho, null);
  if (at.isNil() || ObjC.unwrap(at.objectForKey('NSFileType')) !== 'NSFileTypeDirectory') return false;
  return !$.NSWorkspace.sharedWorkspace.isFilePackageAtPath(caminho);          // app e documento em pacote não contam
}
function abrirPastaUnica(caminhos) {
  if (caminhos.length !== 1 || !pastaComum(caminhos[0])) return caminhos;
  return listarPasta(caminhos[0].replace(/\/+$/, ''));
}
function semRepetirTexto(lista) { return lista.filter((x, i) => lista.indexOf(x) === i); }

// ───────── proposta ─────────
// "2026-11": o mês do vencimento, quando o arquivo é uma conta com data, ou o mês do próprio arquivo
function mesDe(f) {
  const venc = f.vencimento || (f.conta && f.conta.vencimento) || 0;      // da linha digitável ou escrito na conta
  const d = new Date(venc || f.criado || Date.now());
  return venc ? d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2)
              : d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
}
const comMes = (g, f) => g.destino + (g.subpasta === 'mes' ? '/' + mesDe(f) : '');
function montarProposta(fatos, regras) {
  escolherParteDasNotas(fatos);
  const p = propor(fatos, regras), noLugar = {};
  // quem já está dentro de uma pasta com o nome do destino fica onde está
  p.grupos.forEach(g => {
    g.itens = g.itens.filter(i => {
      const c = fatos[i].caminho;
      // numa pasta "uma por mês", quem está solto na pasta principal ainda vai para a subpasta do mês;
      // quem já está dentro de uma subpasta de mês fica onde está
      const emMes = g.subpasta === 'mes' && /^\d{4}-\d{2}$/.test(nomeDe(pastaDe(c))) && jaNoLugar(c, g.destino + '/' + nomeDe(pastaDe(c)), null);
      if (!emMes && !jaNoLugar(c, comMes(g, fatos[i]), null)) return true;
      // já está na pasta certa: só continua na proposta se tiver um nome melhor para ganhar
      if (nomeSugerido(fatos[i], g.id)) { noLugar[i] = emMes ? nomeDe(pastaDe(c)) : true; return true; }
      p.ignorados.push({ i, porque: fatos[i].trancado ? 'já está no lugar; tem senha, não deu para ler' : 'já está no lugar' }); return false;
    });
  });
  p.grupos = p.grupos.filter(g => g.itens.length);
  p.atencao.forEach(a => {
    const f = fatos[a.i];
    if (f.duplicadoDe) a.original = 'igual a ' + nomeDe(f.duplicadoDe).normalize('NFC');
  });
  const destinoDe = {}, novoNome = {};
  const mesDoItem = (f, i) => (typeof noLugar[i] === 'string' ? noLugar[i] : mesDe(f));     // quem já está numa pasta de mês fica nela
  p.grupos.forEach(g => g.itens.forEach(i => {
    destinoDe[i] = g.destino + (g.subpasta === 'mes' ? '/' + mesDoItem(fatos[i], i) : '');
    const s = nomeSugerido(fatos[i], g.id);
    if (s) novoNome[i] = nomeSeguro(fatos[i].nome, s);
  }));
  const variasPastas = semRepetirTexto(fatos.filter(f => !f.pasta).map(f => pastaDe(f.caminho))).length > 1;
  p.itens = fatos.map((f, i) => ({
    i, nome: f.some ? f.nome + ' (não encontrado)' : f.nome, caminho: f.caminho, tamanho: f.tamanho, pasta: til(pastaDe(f.caminho)),
    // seleção com arquivos de mais de uma pasta: a página mostra de onde cada um vem
    mostraPasta: variasPastas,
    destinoPadrao: destinoDe[i] || '', mes: mesDoItem(f, i),
    novoNome: novoNome[i] || '', noLugar: !!noLugar[i], trancado: !!f.trancado, protegido: !!f.protegido,
    renomeia: !!destinoDe[i] && !noLugar[i] && existe(pastaDestino(f.caminho, destinoDe[i], null) + '/' + (novoNome[i] || nomeDe(f.caminho))),
  }));
  p.trancados = fatos.filter(f => f.trancado).length;      // PDFs com senha que não deu para ler
  p.protegidos = fatos.filter(f => f.protegido).length;    // abertos com a senha digitada
  const pais = semRepetirTexto(fatos.filter(f => !f.pasta).map(f => pastaDe(f.caminho)));
  p.onde = pais.length === 1 ? til(pais[0]) : 'na pasta de cada arquivo';
  return p;
}
function textoDaProposta(p) {
  let n = 0, bytes = 0; const l = [];
  p.grupos.forEach(g => g.itens.forEach(i => { n++; bytes += p.itens[i].tamanho; }));
  l.push(n + ' arquivos · ' + p.grupos.length + ' grupos · ' + tamanhoTexto(bytes) + ' · pastas criadas em: ' + p.onde);
  p.grupos.forEach(g => {
    l.push('', g.destino + ' (' + g.itens.length + ') — ' + g.motivo);
    g.itens.forEach(i => l.push('  ' + (g.subpasta === 'mes' ? p.itens[i].mes + '/' : '') + p.itens[i].nome
      + (p.itens[i].novoNome ? '  →  ' + p.itens[i].novoNome : '') + (p.itens[i].noLugar ? '  [só troca o nome]' : '')
      + (p.itens[i].trancado ? '  [tem senha]' : '') + (p.itens[i].renomeia ? '  [ganha um número no fim]' : '')));
  });
  if (p.atencao.length) {
    l.push('', 'Atenção: sugestões para a lixeira, desmarcadas (' + p.atencao.length + ')');
    p.atencao.forEach(a => l.push('  ' + p.itens[a.i].nome + ' — ' + a.motivo + (a.original ? ' (' + a.original + ')' : '')
      + (a.grupo ? ' → sem marcar: ' + a.grupo.destino : '')));
  }
  if (p.trancados) l.push('', p.trancados + ' PDF(s) com senha: sem a senha não dá para ler nem sugerir nome');
  if (p.ignorados.length) {
    l.push('', 'Não mexidos (' + p.ignorados.length + ')');
    p.ignorados.forEach(x => l.push('  ' + p.itens[x.i].nome + ' — ' + x.porque));
  }
  return l.join('\n');
}

// ───────── janela ─────────
function enviar(obj) {
  if (!wv) return;
  if (!paginaPronta) { pendente = obj; return; }
  // U+2028 e U+2029 são válidos em JSON e quebram um texto de JavaScript
  const json = JSON.stringify(obj).replace(new RegExp(String.fromCharCode(0x2028), 'g'), '\\u2028').replace(new RegExp(String.fromCharCode(0x2029), 'g'), '\\u2029');
  // a página sempre chama o retorno: tem de ser uma função de verdade (com null ou $() o app cai)
  wv.evaluateJavaScriptCompletionHandler('receber(' + json + ')', function () {});
}
function arquivosDoArrasto(info) {
  const l = info.draggingPasteboard.propertyListForType('NSFilenamesPboardType');
  return l.isNil() ? [] : ObjC.deepUnwrap(l);
}
function registrarClasses() {
  if (ctl) return;
  ObjC.registerSubclass({
    name: 'OrgCtl',
    methods: {
      'userContentController:didReceiveScriptMessage:': { types: ['void', ['id', 'id']], implementation: function (c, m) {
        let msg = null;
        try { msg = JSON.parse(ObjC.unwrap(m.body)); } catch (e) { return; }
        try { tratar(msg); } catch (e) { registrarLog('erro em ' + (msg && msg.t) + ': ' + e.message); enviar({ t: 'erro', msg: String(e.message) }); }
      } },
      'tick:': { types: ['void', ['id']], implementation: function () { try { passoDaAnalise(); } catch (e) { pararRelogio(); registrarLog('erro na análise: ' + e.message); enviar({ t: 'erro', msg: String(e.message) }); } } },
      'windowWillClose:': { types: ['void', ['id']], implementation: function () { pararRelogio(); $.NSApp.terminate(null); } },
    },
  });
  // A área da página recebe os arquivos soltos do Finder e o ⌘Z; o resto do arrasto é feito pela página.
  ObjC.registerSubclass({
    name: 'OrgWeb', superclass: 'WKWebView',
    methods: {
      'draggingEntered:': { types: ['unsigned long', ['id']], implementation: function (info) {
        if (!arquivosDoArrasto(info).length) return 0;
        enviar({ t: 'sobre', sim: true }); return 1;
      } },
      'draggingUpdated:': { types: ['unsigned long', ['id']], implementation: function (info) { return arquivosDoArrasto(info).length ? 1 : 0; } },
      'draggingExited:': { types: ['void', ['id']], implementation: function () { enviar({ t: 'sobre', sim: false }); } },
      'prepareForDragOperation:': { types: ['bool', ['id']], implementation: function () { return true; } },
      'performDragOperation:': { types: ['bool', ['id']], implementation: function (info) {
        enviar({ t: 'sobre', sim: false });
        const l = arquivosDoArrasto(info);
        if (!l.length) return false;
        receberArquivos(l); return true;
      } },
    },
  });
  ctl = $.OrgCtl.alloc.init;
}
function mostrarJanela() {
  if (win) { win.makeKeyAndOrderFront(null); $.NSApp.activateIgnoringOtherApps(true); return; }
  registrarClasses();
  const app = $.NSApplication.sharedApplication;
  app.setActivationPolicy($.NSApplicationActivationPolicyRegular);
  // 1 título, 2 fechar, 4 minimizar, 8 redimensionar
  win = $.NSWindow.alloc.initWithContentRectStyleMaskBackingDefer($.NSMakeRect(0, 0, 820, 660), 15, 2, false);
  win.title = 'Organizador';
  win.releasedWhenClosed = false;
  win.minSize = $.NSMakeSize(520, 440);
  win.delegate = ctl;
  const cfg = $.WKWebViewConfiguration.alloc.init;
  cfg.userContentController.addScriptMessageHandlerName(ctl, 'app');
  wv = $.OrgWeb.alloc.initWithFrameConfiguration(win.contentView.bounds, cfg);
  wv.autoresizingMask = 18;                    // acompanha a largura e a altura da janela
  wv.registerForDraggedTypes($(['NSFilenamesPboardType']));
  win.contentView.addSubview(wv);
  const html = lerTexto(recursos() + '/janela.html');
  if (!html) { registrarLog('janela.html não encontrada em ' + recursos()); throw new Error('janela.html não encontrada'); }
  wv.loadHTMLStringBaseURL(html, $.NSURL.URLWithString('about:blank'));
  win.center;
  win.makeKeyAndOrderFront(null);
  app.activateIgnoringOtherApps(true);
}

// ───────── análise em lotes, para a janela não travar ─────────
function pararRelogio() { if (relogio) { relogio.invalidate; relogio = null; } }
function receberArquivos(caminhos) {
  // com uma análise em andamento ou uma proposta aberta, os novos arquivos se somam (o Finder pode
  // entregar a seleção em mais de uma leva); depois de organizar, E.caminhos volta a ficar vazio
  const base = E.caminhos;
  const pastaSozinha = caminhos.length === 1 && pastaComum(caminhos[0]);
  const novos = abrirPastaUnica(caminhos);
  if (pastaSozinha && !novos.length && !base.length) {
    enviar({ t: 'erro', titulo: 'Não há arquivos soltos nesta pasta', msg: 'O Organizador mexe só nos arquivos que estão direto dentro dela. As subpastas ficam como estão.' });
    return;
  }
  iniciarAnalise(semRepetir(base.concat(novos)));
}
function iniciarAnalise(caminhos) {
  pararRelogio();
  E.caminhos = caminhos; E.fatos = []; E.fila = caminhos.slice(); E.proposta = null;
  if (!caminhos.length) { mostrarInicio(); return; }
  enviar({ t: 'analisando', feito: 0, total: caminhos.length });
  relogio = $.NSTimer.scheduledTimerWithTimeIntervalTargetSelectorUserInfoRepeats(0.02, ctl, 'tick:', null, true);
}
function passoDaAnalise() {
  const ate = Date.now() + 40;
  while (E.fila.length && Date.now() < ate) E.fatos.push(fatoDe(E.fila.shift()));
  if (E.fila.length) { enviar({ t: 'analisando', feito: E.fatos.length, total: E.caminhos.length }); return; }
  pararRelogio();
  finalizar(E.fatos);
  E.proposta = montarProposta(E.fatos, lerRegras());
  registrarLog('proposta: ' + E.caminhos.length + ' itens, ' + E.proposta.grupos.length + ' grupos, ' + E.proposta.atencao.length + ' em atenção');
  enviar(Object.assign({ t: 'proposta', auto: !!E.auto, autoSemSenha: !!E.auto && !!ambiente('ORG_SEM_SENHA') }, E.proposta));
}

// ───────── o que a janela pede ─────────
function resumoDoHistorico() {
  const meses = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
  const dois = n => ('0' + n).slice(-2), hoje = new Date().toDateString();
  return lerHistorico().slice(0, 6).map(r => {
    const d = new Date(r.data), pais = semRepetirTexto(r.movimentos.map(m => pastaDe(m.de)));
    return { id: r.id, n: r.movimentos.length, desfeito: !!r.desfeito, onde: pais.length === 1 ? til(pais[0]) : '',
             quando: (d.toDateString() === hoje ? 'hoje' : d.getDate() + ' de ' + meses[d.getMonth()]) + ', ' + dois(d.getHours()) + ':' + dois(d.getMinutes()) };
  });
}
// ORG_SENHA: senha de PDF já informada, para a linha de comando e para os testes de ponta a ponta
function usarSenhaDoAmbiente() { const s = ambiente('ORG_SENHA'); if (s && !SENHAS.tentar.includes(s)) SENHAS.tentar.push(s); }
function esquecerSenhas() { SENHAS.tentar = []; SENHAS.de = {}; }
// A senha digitada é tentada nos PDFs ainda trancados; os que abrirem são lidos de novo e a proposta é refeita.
function tentarSenha(senha) {
  if (!E.proposta || !senha) return;
  if (!SENHAS.tentar.includes(senha)) SENHAS.tentar.push(senha);
  let abriu = 0;
  E.fatos.forEach((f, i) => { if (!f.trancado) return; const n = fatoDe(f.caminho); if (!n.trancado) abriu++; E.fatos[i] = n; });
  finalizar(E.fatos);
  E.proposta = montarProposta(E.fatos, lerRegras());
  registrarLog('senha de PDF: ' + abriu + ' abriram, ' + E.proposta.trancados + ' continuam trancados');
  enviar(Object.assign({ t: 'proposta', auto: false, senha: { abriu } }, E.proposta));
}
function mostrarInicio() {
  esquecerSenhas();
  E.caminhos = []; E.fatos = []; E.fila = []; E.proposta = null;
  enviar({ t: 'vazio', historico: resumoDoHistorico() });
}
function escolherNoPainel(pastas) {
  const p = $.NSOpenPanel.openPanel;
  p.allowsMultipleSelection = !pastas;
  p.canChooseDirectories = !!pastas; p.canChooseFiles = !pastas; p.canCreateDirectories = !!pastas;
  p.message = pastas ? 'Escolha onde criar as pastas' : 'Escolha os arquivos para organizar';
  p.prompt = 'Escolher';
  if (p.runModal !== 1) return [];
  const urls = p.URLs, lista = [];
  for (let i = 0; i < urls.count; i++) lista.push(ObjC.unwrap(urls.objectAtIndex(i).path));
  return lista;
}
// Só entra no plano o que foi analisado e mostrado: nada de fora da proposta é movido nem descartado.
function conferirPlano(plano) {
  const naProposta = {}, descartaveis = {};
  E.proposta.grupos.forEach(g => g.itens.forEach(i => { naProposta[E.fatos[i].caminho] = true; }));
  E.proposta.atencao.forEach(a => { naProposta[E.fatos[a.i].caminho] = true; descartaveis[E.fatos[a.i].caminho] = true; });
  // nome novo e retirada de senha: só para o que está na proposta; a senha vem da memória, nunca da página
  const nomes = {}, senhas = {}, pediu = plano.nomes && typeof plano.nomes === 'object' ? plano.nomes : {};
  Object.keys(pediu).forEach(c => { if (naProposta[c] && typeof pediu[c] === 'string') nomes[c] = pediu[c]; });
  (Array.isArray(plano.semSenha) ? plano.semSenha : []).forEach(c => { if (naProposta[c] && SENHAS.de[c]) senhas[c] = SENHAS.de[c]; });
  const visto = {};
  const novo = k => { if (visto[k]) return false; visto[k] = true; return true; };
  return {
    base: typeof plano.base === 'string' && plano.base.startsWith('/') ? plano.base : null,
    lixeira: (plano.lixeira || []).filter(c => descartaveis[c] && novo(c)),
    grupos: (plano.grupos || []).map(g => ({ destino: String(g.destino || ''), caminhos: (g.caminhos || []).filter(c => naProposta[c] && novo(c)) }))
      .filter(g => g.caminhos.length),
    nomes, senhas,
  };
}
function organizar(planoDaPagina) {
  if (!E.proposta) return;
  const plano = conferirPlano(planoDaPagina);
  const total = plano.lixeira.length + plano.grupos.reduce((s, g) => s + g.caminhos.length, 0);
  const reg = executar(plano, null);
  E.ultimo = reg;                              // se o histórico não puder ser gravado, o desfazer desta janela ainda funciona
  const gravou = gravarHistorico(reg);
  if (!gravou) registrarLog('não deu para gravar o histórico em ' + arquivoHistorico());
  const porPasta = {}, ordem = [];
  reg.movimentos.forEach(m => {
    if (m.lixeira) return;
    const d = pastaDe(m.para);
    if (!porPasta[d]) { porPasta[d] = 0; ordem.push(d); }
    porPasta[d]++;
  });
  const movidos = reg.movimentos.filter(m => !m.lixeira && m.para !== m.de && pastaDe(m.para) !== pastaDe(m.de)).length;
  const naLixeira = reg.movimentos.filter(m => m.lixeira).length;
  registrarLog('organizou ' + movidos + ' de ' + total + ', ' + naLixeira + ' na lixeira, ' + reg.falhas.length + ' falhas (id ' + reg.id + ')');
  reg.falhas.forEach(f => registrarLog('  falha: ' + f.caminho + ' — ' + f.erro));
  E.proposta = null; E.caminhos = []; E.fatos = []; esquecerSenhas();
  const resultado = { t: 'resultado', id: reg.id, movidos, lixeira: naLixeira, bytesLixeira: reg.bytesLixeira,
    pastas: ordem.map(d => ({ destino: til(d), caminho: d, n: porPasta[d] })),
    falhas: reg.falhas.map(f => ({ nome: nomeDe(f.caminho), erro: f.erro })), naoMovidos: reg.naoMovidos.map(nomeDe),
    // "renomeados" é o aviso de quem ganhou número no fim por já existir um igual; nome pedido não é aviso
    renomeados: reg.movimentos.filter(m => !m.lixeira && (m.pedido || nomeDe(m.de)).normalize('NFC') !== nomeDe(m.para).normalize('NFC')).map(m => nomeDe(m.para).normalize('NFC')),
    comNomeNovo: reg.movimentos.filter(m => m.pedido).length, semSenha: reg.movimentos.filter(m => m.protegido).length,
    semHistorico: !gravou };
  enviar(resultado);
  if (E.auto) fimDoAutoteste(reg);
}
function desfazerPorId(id) {
  let reg = lerHistorico().find(r => r.id === id && !r.desfeito);
  if (!reg && E.ultimo && E.ultimo.id === id && !E.ultimo.desfeito) reg = E.ultimo;
  if (!reg) { enviar({ t: 'desfeito', voltaram: 0, naoEncontrados: [], renomeados: [], falhas: [] }); return null; }
  const r = desfazer(reg);
  // o que falhou continua no registro, para dar para tentar de novo depois de resolver o motivo
  if (r.restantes.length) { reg.movimentos = r.restantes; atualizarRegistro(id, r.restantes); }
  else { reg.desfeito = true; marcarDesfeito(id); }
  registrarLog('desfez ' + id + ': ' + r.voltaram + ' voltaram, ' + r.naoEncontrados.length + ' não encontrados');
  enviar({ t: 'desfeito', voltaram: r.voltaram, naoEncontrados: r.naoEncontrados, renomeados: r.renomeados,
           falhas: r.falhas.map(f => ({ nome: nomeDe(f.caminho), erro: f.erro })), podeRepetir: r.restantes.length > 0, id });
  return r;
}
function tratar(msg) {
  switch (msg.t) {
    case 'pronto': paginaPronta = true; if (pendente) { const p = pendente; pendente = null; enviar(p); } else if (!E.caminhos.length) mostrarInicio(); break;
    case 'inicio': case 'cancelar': mostrarInicio(); break;
    case 'escolher': { const l = escolherNoPainel(false); if (l.length) receberArquivos(l); break; }
    case 'downloads': {
      const l = listarPasta(CASA + '/Downloads');
      if (l.length) iniciarAnalise(l);
      else enviar({ t: 'erro', titulo: 'Não consegui ler a pasta Downloads',
        msg: 'Ela está vazia, ou o Organizador não tem permissão. Para liberar: Ajustes do Sistema → Privacidade e Segurança → Arquivos e Pastas → Organizador.' });
      break;
    }
    case 'escolherBase': { const l = escolherNoPainel(true); if (l.length) enviar({ t: 'base', caminho: l[0], mostra: til(l[0]) }); break; }
    case 'organizar': organizar(msg.plano || {}); break;
    case 'senha': tentarSenha(String(msg.senha || '')); break;
    case 'desfazer': desfazerPorId(String(msg.id)); break;
    case 'mostrar': if (existe(String(msg.caminho))) $.NSWorkspace.sharedWorkspace.selectFileInFileViewerRootedAtPath(String(msg.caminho), ''); break;
    case 'fechar': win.close; break;
    case 'erroPagina': registrarLog('erro na página: ' + msg.msg + ' (linha ' + msg.lin + ', coluna ' + msg.col + ')'); break;
  }
}

// ORG_AUTOTESTE=1 confirma a proposta sem clique e sai; =desfazer também desfaz. Só para testar ponta a ponta.
function fimDoAutoteste(reg) {
  const saida = { registro: reg };
  if (E.auto === 'desfazer') saida.desfeito = desfazerPorId(reg.id);
  const arq = ambiente('ORG_AUTOTESTE_SAIDA');
  if (arq) $(JSON.stringify(saida, null, 1)).writeToFileAtomicallyEncodingError(arq, true, 4, null);
  $.NSTimer.scheduledTimerWithTimeIntervalTargetSelectorUserInfoRepeats(0.6, $.NSApp, 'terminate:', null, false);
}

// ───────── entradas ─────────
function abrirCom(caminhos) {
  E.auto = ambiente('ORG_AUTOTESTE');
  usarSenhaDoAmbiente();
  mostrarJanela();
  if (caminhos.length) receberArquivos(caminhos);
}
function run(argv) {
  // dentro do app, aberto sem arquivos, argv não é uma lista
  const caminhos = Array.isArray(argv) ? argv.map(String) : [];
  if (ambiente('SEM_JANELA')) { usarSenhaDoAmbiente();                // só imprime a proposta; não move nada
    return textoDaProposta(montarProposta(analisar(semRepetir(abrirPastaUnica(caminhos))), lerRegras()));
  }
  abrirCom(caminhos);
  if (!noApp()) $.NSApplication.sharedApplication.run;     // no app, o laço de eventos já existe
}
function reopen() { mostrarJanela(); }
function openDocuments(docs) { abrirCom(docs.map(d => d.toString())); }   // Ação Rápida, ícone do Dock e "Abrir com"
function quit() { return true; }
