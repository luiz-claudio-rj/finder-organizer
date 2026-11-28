// executor.js — cria pastas, move, manda para a lixeira, grava o histórico e desfaz.
// Nunca sobrescreve e nunca apaga: o que sai vai para a lixeira do sistema.
ObjC.import('Cocoa');

function ambiente(nome) {
  const v = $.NSProcessInfo.processInfo.environment.objectForKey(nome);
  return v.isNil() ? '' : ObjC.unwrap(v);
}
function pastaDeApoio() {
  return ambiente('ORG_APOIO') || ObjC.unwrap($.NSHomeDirectory()) + '/Library/Application Support/Organizador';
}
const _fm = () => $.NSFileManager.defaultManager;
const existe = p => _fm().fileExistsAtPath(p);
const pastaDe = p => p.slice(0, p.lastIndexOf('/')) || '/';
const nomeDe = p => p.slice(p.lastIndexOf('/') + 1);
// Erros e caminhos de volta chegam num objeto vazio criado com $(), que a chamada preenche. $() derruba o osascript.
function erroDe(e) { try { return e.isNil() ? 'erro desconhecido' : ObjC.unwrap(e.localizedDescription); } catch (x) { return 'erro desconhecido'; } }
function criarPasta(p) {
  const e = $();
  return _fm().createDirectoryAtPathWithIntermediateDirectoriesAttributesError(p, true, $(), e) ? null : erroDe(e);
}

// Nome que ainda não existe na pasta: "foto.jpg" → "foto 2.jpg", como o Finder.
function nomeLivre(dir, nome, ocupados) {
  ocupados = ocupados || {};
  const tomado = n => existe(dir + '/' + n) || ocupados[(dir + '/' + n).normalize('NFC').toLowerCase()];
  if (!tomado(nome)) return nome;
  const ponto = nome.lastIndexOf('.');
  const base = ponto > 0 ? nome.slice(0, ponto) : nome, ext = ponto > 0 ? nome.slice(ponto) : '';
  for (let n = 2; n < 10000; n++) {
    const tentativa = base + ' ' + n + ext;
    if (!tomado(tentativa)) return tentativa;
  }
  return base + ' ' + Date.now() + ext;
}

// Tira do nome da pasta o que faria ela sair do lugar combinado ("..", barras sobrando, dois-pontos).
function limparDestino(d) {
  const partes = String(d || '').normalize('NFC').split('/').map(p => p.replace(/[:\u0000-\u001f]/g, ' ').trim())
    .filter(p => p && p !== '.' && p !== '..').map(p => p.replace(/^\.+/, '') || 'Outros');
  return partes.length ? partes.join('/') : 'Outros';
}

const igualSemCaixa = (a, b) => a.normalize('NFC').toLowerCase() === b.normalize('NFC').toLowerCase();
// Quanto do destino ainda falta criar a partir da pasta onde o arquivo está. Sem pasta base, o que a
// pasta atual já tem do começo do destino não é repetido: um arquivo em ".../Financeiro/Boletos" com
// destino "Financeiro/Boletos/2026-11" vai para ".../Financeiro/Boletos/2026-11", e não para uma pasta
// "Financeiro" nova lá dentro. Devolve '' quando o arquivo já está no lugar.
function restoDoDestino(caminho, destino, base) {
  const partes = limparDestino(destino).split('/');
  if (base) return igualSemCaixa(pastaDe(caminho), base.replace(/\/+$/, '') + '/' + partes.join('/')) ? '' : partes.join('/');
  const pai = pastaDe(caminho).split('/');
  for (let k = Math.min(partes.length, pai.length); k >= 1; k--) {
    if (partes.slice(0, k).every((p, i) => igualSemCaixa(p, pai[pai.length - k + i]))) return partes.slice(k).join('/');
  }
  return partes.join('/');
}
function raizDoDestino(caminho, base) { return base ? base.replace(/\/+$/, '') : pastaDe(caminho); }
function jaNoLugar(caminho, destino, base) { return restoDoDestino(caminho, destino, base) === ''; }
function pastaDestino(caminho, destino, base) {
  const resto = restoDoDestino(caminho, destino, base);
  return raizDoDestino(caminho, base) + (resto ? '/' + resto : '');
}

// Algum nível da pasta de destino já existe como atalho (link simbólico)? Então os arquivos iriam
// parar em outro lugar, diferente do que a prévia mostrou. Nesse caso o arquivo não é movido.
function destinoComAtalho(raiz, resto) {
  let p = raiz.replace(/\/+$/, '');
  for (const parte of resto.split('/').filter(x => x)) {
    p += '/' + parte;
    const at = _fm().attributesOfItemAtPathError(p, null);          // não segue o atalho
    if (at.isNil()) return false;
    const tipo = ObjC.unwrap(at.objectForKey('NSFileType'));
    if (tipo === 'NSFileTypeSymbolicLink') return true;
    if (tipo !== 'NSFileTypeDirectory') return true;                 // existe um arquivo com o nome da pasta
  }
  return false;
}

// plano = { base: pasta|null, grupos: [{destino, caminhos}], lixeira: [caminhos] }
function executar(plano, aoProgredir) {
  const reg = { id: String(Date.now()), data: new Date().toISOString(), movimentos: [], pastasCriadas: [],
                falhas: [], naoMovidos: [], bytesLixeira: 0 };
  const fila = [];
  (plano.grupos || []).forEach(g => (g.caminhos || []).forEach(c => fila.push({ de: c, destino: g.destino })));
  (plano.lixeira || []).forEach(c => fila.push({ de: c, lixeira: true }));
  const ocupados = {};
  // uma falha não interrompe os outros: cada arquivo que não pôde ser movido entra em falhas
  let feito = 0;
  fila.forEach(item => {
    feito++;
    if (!existe(item.de)) { reg.falhas.push({ caminho: item.de, erro: 'o arquivo não está mais lá' }); return; }
    if (item.lixeira) {
      const at = _fm().attributesOfItemAtPathError(item.de, null);
      const tam = at.isNil() ? 0 : (ObjC.unwrap(at.objectForKey('NSFileSize')) || 0);
      const saiu = $(), e = $();
      if (_fm().trashItemAtURLResultingItemURLError($.NSURL.fileURLWithPath(item.de), saiu, e)) {
        reg.movimentos.push({ de: item.de, para: ObjC.unwrap(saiu.path), lixeira: true });
        reg.bytesLixeira += tam;
      } else reg.falhas.push({ caminho: item.de, erro: erroDe(e) });
    } else {
      if (jaNoLugar(item.de, item.destino, plano.base)) return;
      const dir = pastaDestino(item.de, item.destino, plano.base);
      if (destinoComAtalho(raizDoDestino(item.de, plano.base), restoDoDestino(item.de, item.destino, plano.base))) {
        reg.falhas.push({ caminho: item.de, erro: 'a pasta de destino já existe como atalho ou como arquivo' }); return;
      }
      // guarda cada nível que ainda não existe, para o desfazer poder remover se ficar vazio
      const novas = [];
      for (let p = dir; p.length > 1 && !existe(p); p = pastaDe(p)) novas.push(p);
      const falha = criarPasta(dir);
      if (falha) { reg.falhas.push({ caminho: item.de, erro: falha }); return; }
      novas.forEach(p => { if (!reg.pastasCriadas.includes(p)) reg.pastasCriadas.push(p); });
      const nome = nomeLivre(dir, nomeDe(item.de), ocupados), para = dir + '/' + nome, e = $();
      if (_fm().moveItemAtPathToPathError(item.de, para, e)) {
        ocupados[para.normalize('NFC').toLowerCase()] = true;
        reg.movimentos.push({ de: item.de, para, lixeira: false });
      } else reg.falhas.push({ caminho: item.de, erro: erroDe(e) });
    }
    if (aoProgredir) aoProgredir(feito, fila.length);
  });
  // pasta criada para um arquivo que acabou não entrando não fica para trás
  reg.pastasCriadas.slice().sort((a, b) => b.length - a.length).forEach(p => {
    if (existe(p) && vaziaDeVerdade(p)) { _fm().removeItemAtPathError(p, null); reg.pastasCriadas = reg.pastasCriadas.filter(x => x !== p); }
  });
  return reg;
}

function vaziaDeVerdade(dir) {                // vazia, ou só com o .DS_Store que o Finder cria
  const l = _fm().contentsOfDirectoryAtPathError(dir, null);
  if (l.isNil()) return false;
  const nomes = ObjC.deepUnwrap(l);
  if (nomes.length === 1 && nomes[0] === '.DS_Store') { _fm().removeItemAtPathError(dir + '/.DS_Store', null); return true; }
  return nomes.length === 0;
}

// Devolve cada arquivo que ainda está onde o Organizador deixou. Não procura o que saiu de lá.
function desfazer(reg) {
  const r = { voltaram: 0, naoEncontrados: [], renomeados: [], falhas: [], restantes: [] };   // restantes: dá para tentar de novo
  reg.movimentos.slice().reverse().forEach(m => {
    if (!existe(m.para)) { r.naoEncontrados.push(nomeDe(m.de)); return; }
    const dir = pastaDe(m.de);
    if (!existe(dir)) { const f = criarPasta(dir); if (f) { r.falhas.push({ caminho: m.de, erro: f }); r.restantes.unshift(m); return; } }
    const nome = nomeLivre(dir, nomeDe(m.de)), e = $();
    if (_fm().moveItemAtPathToPathError(m.para, dir + '/' + nome, e)) {
      r.voltaram++;
      if (nome !== nomeDe(m.de)) r.renomeados.push(nome);
    } else { r.falhas.push({ caminho: m.de, erro: erroDe(e) }); r.restantes.unshift(m); }
  });
  (reg.pastasCriadas || []).slice().sort((a, b) => b.length - a.length).forEach(p => {
    if (existe(p) && vaziaDeVerdade(p)) _fm().removeItemAtPathError(p, null);
  });
  return r;
}

// ── histórico ──
function arquivoHistorico() { return pastaDeApoio() + '/historico.json'; }
function lerHistorico() {
  const s = $.NSString.stringWithContentsOfFileEncodingError(arquivoHistorico(), 4, null);
  if (s.isNil()) return [];
  try {
    const h = JSON.parse(ObjC.unwrap(s));
    if (Array.isArray(h)) return h.filter(r => r && r.id && Array.isArray(r.movimentos));
  } catch (e) {}
  // arquivo estragado: guarda uma cópia ao lado em vez de deixar o próximo registro apagar tudo
  _fm().moveItemAtPathToPathError(arquivoHistorico(), pastaDeApoio() + '/historico-ilegivel-' + Date.now() + '.json', null);
  return [];
}
function salvarHistorico(lista) {
  criarPasta(pastaDeApoio());
  return $(JSON.stringify(lista.slice(0, 50), null, 1)).writeToFileAtomicallyEncodingError(arquivoHistorico(), true, 4, null);
}
function gravarHistorico(reg) {                // devolve false se não deu para gravar
  if (!reg.movimentos.length) return true;
  return !!salvarHistorico([reg].concat(lerHistorico().filter(r => r.id !== reg.id)));
}
// Depois de um desfazer pela metade, o registro fica só com o que ainda dá para tentar de novo.
function atualizarRegistro(id, movimentos) {
  salvarHistorico(lerHistorico().map(r => (r.id === id ? Object.assign(r, { movimentos }) : r)));
}
function marcarDesfeito(id) {
  salvarHistorico(lerHistorico().map(r => (r.id === id ? Object.assign(r, { desfeito: true }) : r)));
}
