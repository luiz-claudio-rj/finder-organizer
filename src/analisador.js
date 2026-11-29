// analisador.js — lê os sinais de cada arquivo e devolve os fatos que o motor usa.
ObjC.import('Cocoa');
ObjC.import('PDFKit');
ObjC.bindFunction('getxattr', ['long', ['char *', 'char *', 'void *', 'unsigned long', 'unsigned int', 'int']]);

const BAIXANDO = ['crdownload', 'download', 'part', 'partial', 'opdownload'];
const TIPOS_BASE = ['public.image', 'public.movie', 'public.audio'];
const LIMITE_TEXTO = 400000;                  // XML: só o começo do arquivo

function rodar(programa, args) {              // roda um programa do sistema e devolve a saída
  const t = $.NSTask.alloc.init, cano = $.NSPipe.pipe;
  t.launchPath = programa; t.arguments = $(args);
  t.standardOutput = cano; t.standardError = $.NSPipe.pipe;
  try { t.launch; } catch (e) { return ''; }
  const dados = cano.fileHandleForReading.readDataToEndOfFile;
  t.waitUntilExit;
  const s = $.NSString.alloc.initWithDataEncoding(dados, 4);
  return s.isNil() ? '' : ObjC.unwrap(s);
}

// Atributo estendido gravado pelo navegador ou pelo sistema (um plist binário). Lido direto do
// arquivo: funciona mesmo onde o Spotlight não indexa.
function atributo(caminho, nome) {
  try {
    const tam = $.getxattr(caminho, nome, null, 0, 0, 0);
    if (!(tam > 0) || tam > 1000000) return null;
    const buf = $.NSMutableData.dataWithLength(tam);
    if ($.getxattr(caminho, nome, buf.mutableBytes, tam, 0, 0) <= 0) return null;
    const pl = $.NSPropertyListSerialization.propertyListWithDataOptionsFormatError(buf, 0, null, null);
    return pl.isNil() ? null : ObjC.deepUnwrap(pl);
  } catch (e) { return null; }
}

// O macOS anota em todo arquivo vindo de fora o app que o recebeu ("0083;65f0…;WhatsApp;…"). O AirDrop
// aparece com o nome do serviço do sistema, por isso a troca.
const APELIDOS_DE_APP = { sharingd: 'AirDrop', 'com.apple.shortcuts': 'Atalhos' };
function appQueRecebeu(caminho) {
  try {
    const nome = 'com.apple.quarantine', tam = $.getxattr(caminho, nome, null, 0, 0, 0);
    if (!(tam > 0) || tam > 4096) return '';
    const buf = $.NSMutableData.dataWithLength(tam);
    if ($.getxattr(caminho, nome, buf.mutableBytes, tam, 0, 0) <= 0) return '';
    const s = $.NSString.alloc.initWithDataEncoding(buf, 4);
    const app = s.isNil() ? '' : (ObjC.unwrap(s).split(';')[2] || '').trim();
    return APELIDOS_DE_APP[app] || app;
  } catch (e) { return ''; }
}

function dominiosDe(urls) {
  const vistos = [];
  for (const u of [].concat(urls || [])) {
    if (typeof u !== 'string' || !u) continue;
    const url = $.NSURL.URLWithString(u);
    if (url.isNil() || url.host.isNil()) continue;
    const h = ObjC.unwrap(url.host).toLowerCase().replace(/^www\./, '');
    if (h && !vistos.includes(h)) vistos.push(h);
  }
  return vistos;
}

// Senhas que a pessoa digitou nesta janela e a que abriu cada PDF. Ficam só na memória: não vão para o
// histórico, para o registro nem para a página.
const SENHAS = { tentar: [], de: {} };
function abrirPDF(caminho) {                   // { doc, trancado, senha } — doc já aberto, ou null
  const d = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(caminho));
  if (d.isNil()) return { doc: null, trancado: false, senha: '' };
  if (!d.isLocked) return { doc: d, trancado: false, senha: '' };
  const candidatas = (SENHAS.de[caminho] ? [SENHAS.de[caminho]] : []).concat(SENHAS.tentar);
  for (const s of candidatas) { if (d.unlockWithPassword(s)) return { doc: d, trancado: false, senha: s }; }
  return { doc: null, trancado: true, senha: '' };
}
function textoPDF(caminho, estado) {           // estado (opcional) recebe trancado e protegido
  try {
    const a = abrirPDF(caminho), d = a.doc;
    if (estado) { estado.trancado = a.trancado; estado.protegido = !!a.senha; }
    if (estado && d) {                           // título gravado no PDF, quando existe
      const at = d.documentAttributes, t = at.isNil() ? null : at.objectForKey('Title');
      if (t && !t.isNil()) estado.titulo = String(ObjC.unwrap(t));
    }
    if (a.senha) SENHAS.de[caminho] = a.senha;
    if (!d || d.pageCount < 1) return '';
    let s = '';
    for (let i = 0; i < Math.min(2, d.pageCount); i++) {
      const pg = d.pageAtIndex(i);
      if (pg.isNil()) continue;
      const t = pg.string;
      if (!t.isNil()) s += ObjC.unwrap(t) + '\n';
    }
    return s;
  } catch (e) { return ''; }
}

function textoArquivo(caminho) {
  try {
    const h = $.NSFileHandle.fileHandleForReadingAtPath(caminho);
    if (h.isNil()) return '';
    const dados = h.readDataOfLength(LIMITE_TEXTO);
    h.closeFile;
    let s = $.NSString.alloc.initWithDataEncoding(dados, 4);
    if (s.isNil()) s = $.NSString.alloc.initWithDataEncoding(dados, 5);   // ISO Latin 1
    return s.isNil() ? '' : ObjC.unwrap(s);
  } catch (e) { return ''; }
}

function naNuvem(url) {                       // arquivo do iCloud que ainda não está no Mac
  try {
    const v = url.resourceValuesForKeysError($(['NSURLUbiquitousItemDownloadingStatusKey']), null);
    if (v.isNil()) return false;
    const st = v.objectForKey('NSURLUbiquitousItemDownloadingStatusKey');
    return !st.isNil() && ObjC.unwrap(st) === 'NSURLUbiquitousItemDownloadingStatusNotDownloaded';
  } catch (e) { return false; }
}

function tiposDe(caminho) {
  try {
    const ws = $.NSWorkspace.sharedWorkspace, t = ws.typeOfFileError(caminho, null);
    if (t.isNil()) return [];
    return TIPOS_BASE.filter(b => ws.typeConformsToType(t, b));
  } catch (e) { return []; }
}

// Fatos de um arquivo, sem os que dependem do conjunto (duplicado, instalador usado).
function fatoDe(caminho) {
  const fm = $.NSFileManager.defaultManager;
  const nome = caminho.split('/').pop().normalize('NFC');
  const ponto = nome.lastIndexOf('.');
  const ext = ponto > 0 ? nome.slice(ponto + 1).toLowerCase() : '';
  const fato = { caminho, nome, ext, tamanho: 0, criado: 0, uti: [], origem: [], app: '', capturaDeTela: false,
                 padroes: {}, duplicado: false, instaladorUsado: null, pasta: false, baixando: false, nuvem: false, some: false };
  const at = fm.attributesOfItemAtPathError(caminho, null);
  if (at.isNil()) { fato.some = true; fato.pasta = true; return fato; }   // sumiu entre a seleção e a análise
  const tipo = ObjC.unwrap(at.objectForKey('NSFileType'));
  if (tipo === 'NSFileTypeDirectory') {
    // documento em forma de pacote (.pages, .rtfd) é tratado como arquivo; pasta comum e app, não
    const pacote = $.NSWorkspace.sharedWorkspace.isFilePackageAtPath(caminho);
    if (!pacote || ext === 'app') { fato.pasta = true; return fato; }
  } else if (tipo !== 'NSFileTypeRegular') { fato.pasta = true; return fato; }   // atalho, soquete etc.
  fato.tamanho = ObjC.unwrap(at.objectForKey('NSFileSize')) || 0;
  const cr = at.objectForKey('NSFileCreationDate');
  fato.criado = cr.isNil() ? 0 : Math.round(cr.timeIntervalSince1970 * 1000);
  fato.pacote = tipo === 'NSFileTypeDirectory';
  fato.baixando = BAIXANDO.includes(ext);
  if (fato.baixando) return fato;
  fato.uti = tiposDe(caminho);
  fato.origem = dominiosDe(atributo(caminho, 'com.apple.metadata:kMDItemWhereFroms'));
  fato.app = appQueRecebeu(caminho);
  fato.capturaDeTela = atributo(caminho, 'com.apple.metadata:kMDItemIsScreenCapture') === true
    || /^(captura de tela|screenshot|screen shot|captura de ecrã) /i.test(nome);
  fato.nuvem = naNuvem($.NSURL.fileURLWithPath(caminho));
  if (!fato.nuvem && !fato.pacote && (ext === 'pdf' || ext === 'xml')) {
    const estado = {};
    const texto = ext === 'pdf' ? textoPDF(caminho, estado) : textoArquivo(caminho);
    if (estado.trancado) fato.trancado = true;       // PDF com senha que ainda não abriu
    if (estado.protegido) fato.protegido = true;     // abriu com a senha digitada
    fato.padroes = { linha_digitavel: ext === 'pdf' && linhaDigitavel(texto), chave_nfe: chaveNFe(texto) };
    // o começo do texto fica só na memória, para as regras por conteúdo; não é gravado nem mostrado
    if (ext === 'pdf') { fato.texto = semAcento(texto).replace(/\s+/g, ' ').slice(0, 8000); fato.vencimento = vencimentoBoleto(texto, fato.criado);
      fato.conta = dadosDaConta(texto, fato.vencimento);
      const nota = dadosDaNota(texto); if (nota) fato.nota = nota;
      if (estado.titulo) fato.titulo = estado.titulo; }
  }
  return fato;
}

const RE_COPIA = /( \(\d+\)| [2-9]| c[oó]pia( \d+)?| copy( \d+)?)$/i;   // "nota (1)", "nota 2", "nota cópia"; não "Relatório 2024"
function pareceCopia(nome) {
  const ponto = nome.lastIndexOf('.');
  return RE_COPIA.test(ponto > 0 ? nome.slice(0, ponto) : nome);
}

// Marca como duplicado todo arquivo de conteúdo igual ao de outro da seleção, menos um, que fica.
function marcarDuplicados(fatos) {
  const porTamanho = {};
  fatos.forEach(f => { f.duplicado = false; delete f.duplicadoDe; delete f.copias; });
  fatos.forEach(f => {
    if (f.pasta || f.baixando || f.nuvem || f.pacote || !(f.tamanho > 0)) return;
    (porTamanho[f.tamanho] = porTamanho[f.tamanho] || []).push(f);
  });
  const candidatos = [];
  Object.keys(porTamanho).forEach(t => { if (porTamanho[t].length > 1) candidatos.push.apply(candidatos, porTamanho[t]); });
  if (!candidatos.length) return fatos;
  // o sistema entrega o caminho ao programa com os acentos decompostos; a comparação normaliza os dois lados
  const porCaminho = {}; candidatos.forEach(f => { porCaminho[f.caminho.normalize('NFC')] = f; });
  const porHash = {};
  for (let i = 0; i < candidatos.length; i += 200) {         // em lotes, para não estourar a linha de comando
    const saida = rodar('/usr/bin/openssl', ['dgst', '-sha256', '-r'].concat(candidatos.slice(i, i + 200).map(f => f.caminho)));
    saida.split('\n').forEach(l => {
      const m = /^([0-9a-f]{64}) \*(.+)$/.exec(l);
      const f = m && porCaminho[m[2].normalize('NFC')];
      if (f) (porHash[m[1]] = porHash[m[1]] || []).push(f);
    });
  }
  Object.keys(porHash).forEach(h => {
    const iguais = porHash[h];
    if (iguais.length < 2) return;
    iguais.sort((a, b) => (pareceCopia(a.nome) - pareceCopia(b.nome)) || (a.criado - b.criado) || a.nome.length - b.nome.length);
    iguais.slice(1).forEach(f => { f.duplicado = true; f.duplicadoDe = iguais[0].caminho; });
    iguais[0].copias = iguais.slice(1).map(f => f.caminho);
  });
  return fatos;
}

const RUIDO = ['arm64', 'aarch64', 'x64', 'x86', 'x8664', 'amd64', 'universal', 'intel', 'apple', 'silicon', 'mac', 'macos',
               'osx', 'darwin', 'installer', 'install', 'setup', 'latest', 'stable', 'release', 'full', 'app', 'dmg', 'pkg'];
function chaveDeApp(nome) {
  // "zoomusInstallerFull" → "zoomus Installer Full", para o ruído sair como palavra
  nome = String(nome).replace(/([a-z])([A-Z])/g, '$1 $2');
  return semAcento(nome).split(/[^a-z0-9]+/).filter(p => p && !/^v?\d+[a-z]?$/.test(p) && !RUIDO.includes(p)).join('');
}
function appsInstalados() {
  const fm = $.NSFileManager.defaultManager, nomes = [];
  ['/Applications', ObjC.unwrap($.NSHomeDirectory()) + '/Applications', '/Applications/Utilities'].forEach(d => {
    const l = fm.contentsOfDirectoryAtPathError(d, null);
    if (l.isNil()) return;
    ObjC.deepUnwrap(l).forEach(n => { if (/\.app$/i.test(n)) nomes.push(n.replace(/\.app$/i, '').normalize('NFC')); });
  });
  return nomes;
}
// Instalador (.dmg, .pkg) cujo app já está instalado. É uma comparação de nomes: por isso só sugere.
function marcarInstaladores(fatos, apps) {
  const chaves = apps.map(a => ({ nome: a, chave: chaveDeApp(a) })).filter(a => a.chave.length >= 3);
  fatos.forEach(f => {
    if (f.pasta || f.baixando || !['dmg', 'pkg', 'mpkg'].includes(f.ext)) return;
    const k = chaveDeApp(f.nome.slice(0, f.nome.lastIndexOf('.')));
    if (k.length < 3) return;
    // só nome igual: por prefixo, "Codex.dmg" virava instalador do "Code" e "Notion Calendar" do "Notion"
    const achou = chaves.find(a => a.chave === k);
    if (achou) f.instaladorUsado = achou.nome;
  });
  return fatos;
}

function finalizar(fatos) { return marcarInstaladores(marcarDuplicados(fatos), appsInstalados()); }

function analisar(caminhos, aoProgredir) {
  const fatos = [];
  caminhos.forEach((c, i) => { fatos.push(fatoDe(c)); if (aoProgredir) aoProgredir(i + 1, caminhos.length); });
  return finalizar(fatos);
}

// Arquivos soltos no primeiro nível de uma pasta, sem os ocultos. Subpastas entram como itens (e ficam de fora depois).
function listarPasta(dir) {
  const l = $.NSFileManager.defaultManager.contentsOfDirectoryAtPathError(dir, null);
  if (l.isNil()) return [];
  return ObjC.deepUnwrap(l).filter(n => !n.startsWith('.') && n !== 'Icon\r').sort().map(n => dir + '/' + n);
}
