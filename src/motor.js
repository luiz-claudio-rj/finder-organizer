// motor.js — fatos + regras → proposta. JavaScript puro: não toca no sistema, por isso é testado sozinho.

function semAcento(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// ── validadores de conteúdo ──
function dvMod10(num) {                       // boleto: pesos 2,1 da direita, somando os algarismos
  let soma = 0, peso = 2;
  for (let i = num.length - 1; i >= 0; i--) {
    const p = (num.charCodeAt(i) - 48) * peso;
    soma += p > 9 ? p - 9 : p;
    peso = peso === 2 ? 1 : 2;
  }
  return (10 - (soma % 10)) % 10;
}
function restoMod11(num) {                    // pesos 2 a 9 da direita
  let soma = 0, peso = 2;
  for (let i = num.length - 1; i >= 0; i--) {
    soma += (num.charCodeAt(i) - 48) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  return soma % 11;
}
function dvArrecadacao11(num) { const r = restoMod11(num); return r < 2 ? 0 : (r === 10 ? 1 : 11 - r); }
function dvNFe(num) { const r = restoMod11(num); return r < 2 ? 0 : 11 - r; }

const RE_BOLETO = /(?<!\d)(\d{5})\.?(\d{5})\s*(\d{5})\.?(\d{6})\s*(\d{5})\.?(\d{6})\s*(\d)\s*(\d{14})(?!\d)/g;
const RE_ARRECADACAO = /(?<!\d)(8\d{10})[-\s]?(\d)\s*(\d{11})[-\s]?(\d)\s*(\d{11})[-\s]?(\d)\s*(\d{11})[-\s]?(\d)(?!\d)/g;

// Procura no texto uma linha digitável de boleto (47 dígitos) ou de conta de concessionária (48), com os
// dígitos conferidos. Devolve { fator } para boleto (o fator de vencimento) e {} para conta de consumo.
function acharBoleto(texto) {
  texto = String(texto || '');
  let m;
  RE_BOLETO.lastIndex = 0;
  while ((m = RE_BOLETO.exec(texto))) {
    const c1 = m[1] + m[2], c2 = m[3] + m[4], c3 = m[5] + m[6];
    if (/^0+$/.test(c1 + c2 + c3)) continue;
    if (dvMod10(c1.slice(0, 9)) === +c1[9] && dvMod10(c2.slice(0, 10)) === +c2[10] && dvMod10(c3.slice(0, 10)) === +c3[10]) return { fator: +m[8].slice(0, 4) };
  }
  RE_ARRECADACAO.lastIndex = 0;
  while ((m = RE_ARRECADACAO.exec(texto))) {
    const dv = '67'.includes(m[1][2]) ? dvMod10 : ('89'.includes(m[1][2]) ? dvArrecadacao11 : null);
    if (!dv) continue;
    if ([1, 3, 5, 7].every(i => dv(m[i]) === +m[i + 1])) return {};
  }
  return null;
}
function linhaDigitavel(texto) { return acharBoleto(texto) !== null; }

// Data de vencimento escrita na linha digitável, em milissegundos, ou null. O fator conta os dias desde
// 07/10/1997 e, ao chegar em 9999 (21/02/2025), recomeçou em 1000. Entre as duas leituras possíveis fica
// a mais próxima da data de referência (a do arquivo).
function vencimentoBoleto(texto, referencia) {
  const b = acharBoleto(texto);
  if (!b || !(b.fator >= 1000)) return null;
  const DIA = 86400000, antiga = Date.UTC(1997, 9, 7) + b.fator * DIA, nova = Date.UTC(2025, 1, 22) + (b.fator - 1000) * DIA;
  const ref = referencia || Date.now();
  return Math.abs(antiga - ref) <= Math.abs(nova - ref) ? antiga : nova;
}

const UFS = ['11', '12', '13', '14', '15', '16', '17', '21', '22', '23', '24', '25', '26', '27', '28', '29',
             '31', '32', '33', '35', '41', '42', '43', '50', '51', '52', '53'];
const RE_NFE = /(?<!\d)(?:\d{4}[ .]?){10}\d{4}(?!\d)/g;

// Chave de acesso de NF-e/NFC-e/CT-e: 44 dígitos com UF, mês e dígito verificador válidos.
function chaveNFe(texto) {
  texto = String(texto || '');
  let m;
  RE_NFE.lastIndex = 0;
  while ((m = RE_NFE.exec(texto))) {
    const c = m[0].replace(/\D/g, '');
    const mes = +c.slice(4, 6);
    if (UFS.includes(c.slice(0, 2)) && mes >= 1 && mes <= 12 && dvNFe(c.slice(0, 43)) === +c[43]) return true;
  }
  return false;
}

// ── condições ──
function dominioCasa(lista, origem) {
  for (const d of origem || []) {
    for (const alvo of lista) {
      if (d === alvo || d.endsWith('.' + alvo)) return d;
    }
  }
  return null;
}

function casa(cond, fato) {
  if (!cond) return false;
  const chaves = Object.keys(cond);
  if (!chaves.length) return false;
  return chaves.every(k => {
    const v = cond[k];
    switch (k) {
      case 'todas': return v.every(c => casa(c, fato));
      case 'qualquer': return v.some(c => casa(c, fato));
      case 'extensao': return v.map(e => e.toLowerCase()).includes((fato.ext || '').toLowerCase());
      case 'uttype': return v.some(t => (fato.uti || []).includes(t));
      case 'nome': {
        const n = semAcento(fato.nome);
        if (v.contem !== undefined) return n.includes(semAcento(v.contem));
        if (v.comeca_com !== undefined) return n.startsWith(semAcento(v.comeca_com));
        if (v.regex !== undefined) { try { return new RegExp(v.regex, 'i').test(fato.nome); } catch (e) { return false; } }
        return false;
      }
      case 'origem': return dominioCasa(v, fato.origem) !== null;
      case 'recebido_por': return !!fato.app && v.some(a => semAcento(a) === semAcento(fato.app));   // app que baixou ou recebeu o arquivo
      case 'conteudo': {
        // padrao: validador pronto. contem / contem_todas / contem_alguma: trechos do texto do PDF, sem acento nem caixa.
        const tem = trecho => (fato.texto || '').includes(semAcento(trecho));
        if (v.padrao !== undefined && !(fato.padroes && fato.padroes[v.padrao])) return false;
        if (v.contem !== undefined && !tem(v.contem)) return false;
        if (v.contem_todas !== undefined && !v.contem_todas.every(tem)) return false;
        if (v.contem_alguma !== undefined && !v.contem_alguma.some(tem)) return false;
        return ['padrao', 'contem', 'contem_todas', 'contem_alguma'].some(k => v[k] !== undefined);
      }
      case 'captura_de_tela': return !!fato.capturaDeTela === !!v;
      case 'duplicado': return !!fato.duplicado === !!v;
      case 'instalador_usado': return !!fato.instaladorUsado === !!v;
      case 'tamanho':
        if (v.maior_que !== undefined && !(fato.tamanho > v.maior_que)) return false;
        if (v.menor_que !== undefined && !(fato.tamanho < v.menor_que)) return false;
        return v.maior_que !== undefined || v.menor_que !== undefined;
      case 'data': {
        const dias = ((fato.agora || Date.now()) - (fato.criado || 0)) / 86400000;
        if (v.mais_antigo_que_dias !== undefined && !(dias > v.mais_antigo_que_dias)) return false;
        if (v.mais_novo_que_dias !== undefined && !(dias < v.mais_novo_que_dias)) return false;
        return v.mais_antigo_que_dias !== undefined || v.mais_novo_que_dias !== undefined;
      }
      default: return false;                  // condição desconhecida nunca casa
    }
  });
}

// "todas: []" é o pega-tudo da regra final
function regraCasa(regra, fato) {
  const q = regra.quando || {};
  if (Array.isArray(q.todas) && q.todas.length === 0 && Object.keys(q).length === 1) return true;
  return casa(q, fato);
}

function achaOrigem(cond, fato) {             // domínio que fez a regra casar, para o texto do motivo
  if (!cond || typeof cond !== 'object') return null;
  if (cond.origem) { const d = dominioCasa(cond.origem, fato.origem); if (d) return d; }
  for (const k of ['todas', 'qualquer']) {
    for (const c of cond[k] || []) { const d = achaOrigem(c, fato); if (d) return d; }
  }
  return null;
}

function motivoDe(regra, fato) {
  return String(regra.motivo || '')
    .replace('{app}', fato.instaladorUsado || 'aplicativo')
    .replace('{dominio}', achaOrigem(regra.quando, fato) || (fato.origem || [])[0] || 'site do banco');
}

function propor(fatos, regras) {
  const grupos = [], porDestino = {}, atencao = [], ignorados = [];
  const comuns = regras.filter(r => r.destino !== '@lixeira');
  function agrupar(i, fato) {
    const regra = comuns.find(r => regraCasa(r, fato));
    if (!regra) { ignorados.push({ i, porque: 'nenhuma regra serve para este arquivo' }); return null; }
    let g = porDestino[regra.destino];
    if (!g) {
      g = porDestino[regra.destino] = { id: regra.id, nome: regra.nome, destino: regra.destino, icone: regra.icone || 'outros', motivos: [], itens: [] };
      if (regra.subpasta) g.subpasta = regra.subpasta;       // "mes": dentro da pasta, uma subpasta por mês
      grupos.push(g);
    }
    const mot = motivoDe(regra, fato);
    if (!g.motivos.includes(mot)) g.motivos.push(mot);
    return g;
  }
  fatos.forEach((fato, i) => {
    if (fato.pasta) { ignorados.push({ i, porque: 'pastas, apps e atalhos não são movidos' }); return; }
    if (fato.baixando) { ignorados.push({ i, porque: 'ainda está sendo baixado' }); return; }
    // quem ficou como a cópia a manter nunca é sugerido para a lixeira: uma sempre fica
    const guarda = fato.copias && fato.copias.length;
    const descarte = guarda ? null : regras.find(r => r.destino === '@lixeira' && regraCasa(r, fato));
    if (descarte) {
      // o grupo para onde vai se a pessoa não marcar o descarte; só entra no cartão nessa hora
      const alt = comuns.find(r => regraCasa(r, fato));
      atencao.push({ i, tipo: descarte.id, motivo: motivoDe(descarte, fato),
                     grupo: alt ? { id: alt.id, nome: alt.nome, destino: alt.destino, icone: alt.icone || 'outros', motivo: motivoDe(alt, fato), subpasta: alt.subpasta || '' } : null });
      return;
    }
    const g = agrupar(i, fato);
    if (g) g.itens.push(i);
  });
  // os grupos saem na ordem das regras: os mais específicos primeiro, Outros por último
  const ordem = {}; comuns.forEach((r, k) => { if (ordem[r.destino] === undefined) ordem[r.destino] = k; });
  grupos.sort((x, y) => ordem[x.destino] - ordem[y.destino]);
  grupos.forEach(g => { g.motivo = g.motivos.join(' · '); delete g.motivos; });
  return { grupos, atencao, ignorados };
}

// ── nome mais claro ──
// Tudo aqui sai só do que está escrito no arquivo ou no nome dele. Na dúvida, não sugere nada.
const CONECTORES = ['e', 'de', 'do', 'da', 'dos', 'das', 'em', 'a', 'o'];
// razões sociais compridas de quem todo mundo conhece pelo apelido
const APELIDOS = [
  [/saneamento basico do estado de s/, 'Sabesp'], [/energetica de minas gerais|cemig/, 'Cemig'], [/light servicos de eletricidade/, 'Light'],
  [/estadual de aguas e esgotos|cedae/, 'Cedae'], [/saneamento de minas gerais|copasa/, 'Copasa'], [/telefonica brasil/, 'Vivo'],
  [/^claro\b/, 'Claro'], [/^tim\b/, 'TIM'], [/paulista de forca e luz|cpfl/, 'CPFL'], [/saneamento do parana|sanepar/, 'Sanepar'],
  [/paranaense de energia|copel/, 'Copel'], [/energetica do ceara/, 'Enel Ceará'], [/embasa|baiana de aguas/, 'Embasa'], [/estadual de distribuicao eletrica|\bceee\b/, 'CEEE'],
  [/gas.*(rio gde|rio grande) (do )?sul|sulgas/, 'Sulgás'], [/naturgy|\bceg\b/, 'Naturgy'], [/gas de sao paulo|comgas/, 'Comgás'],
];
// a partir destas palavras a razão social só descreve o ramo: "Ampla Energia e Serviços" → "Ampla Energia"
const CORTE = ['+', '-', '–', '—', 'servicos', 'servico', 'telecomunicacoes', 'telecomunicacao', 'telecom', 'distribuidora', 'distribuicao',
               'comercio', 'industria', 'participacoes', 'administradora', 'administracao', 'empreendimentos', 'solucoes', 'tecnologia'];
const RE_SUFIXO = /[\s,.-]+(ltda?\.?|s\.?\s?a\.?|s\/a|eireli|spe|- me|- epp)\s*$/i;
const RE_DOC = /\s*[-–\/]?\s*(?:cnpj|cpf|\d{2}\.\d{3}\.\d{3}|\*\*\.\*).*$/i;          // do documento em diante não é mais nome

function tituloDe(palavras) {
  return palavras.map((p, i) => {
    if (p !== p.toUpperCase() || !/[A-ZÀ-Ý]/.test(p)) return p;          // já veio com caixa própria
    if (i > 0 && CONECTORES.includes(p.toLowerCase())) return p.toLowerCase();
    if (!/[AEIOUÀ-Ý]/.test(p)) return p;                                  // sigla sem vogal fica como está
    return p[0] + p.slice(1).toLowerCase();
  }).join(' ');
}
function encurtarEmpresa(bruto) {
  let s = String(bruto || '').replace(/\s+/g, ' ').replace(RE_DOC, '').trim();
  const chave = semAcento(s);
  for (const [re, nome] of APELIDOS) if (re.test(chave)) return nome;
  for (let k = 0; k < 3 && RE_SUFIXO.test(s); k++) s = s.replace(RE_SUFIXO, '');          // "… SPE S.A"
  s = s.replace(/[\/:\\\u0000-\u001f]/g, ' ').replace(/\s+\d+$/, '').replace(/\s+/g, ' ').trim();
  const todas = s.split(' ').filter(p => p);
  // em "Companhia Estadual de Distribuição…" o ramo é o próprio nome: não corta
  const companhia = /^(cia|companhia)\b/.test(semAcento(s));
  let ficam = [];
  for (const p of todas) { if (!companhia && CORTE.includes(semAcento(p))) break; ficam.push(p); }
  if (!ficam.length) ficam = todas.filter(p => !['+', '-', '–', '—'].includes(p)).slice(0, 3);
  let cheias = 0; const curto = [];                                       // até quatro palavras, sem contar "de", "e"…
  for (const p of ficam) { if (!CONECTORES.includes(p.toLowerCase())) { if (cheias === 4) break; cheias++; } curto.push(p); }
  while (curto.length && CONECTORES.includes(curto[curto.length - 1].toLowerCase())) curto.pop();
  const nome = tituloDe(curto).replace(/[.,;]+$/, '').trim();
  return nome.length >= 2 && /[a-zà-ÿ]/i.test(nome) ? nome : '';
}

// O que o texto diz sobre quem paga ("Pagador Fulano…"), sem acento: serve para não confundir o cliente com
// a empresa e para reconhecer arquivo salvo com o nome da própria pessoa.
function pagadorDe(linhas) {
  const partes = [];
  linhas.forEach((l, i) => {
    const m = /\b(?:pagador|sacado)\b(.*)$/.exec(semAcento(l));
    if (!m) return;
    partes.push(m[1]);
    if (m[1].replace(/[^a-z]/g, '').length < 5) partes.push(semAcento(linhas[i + 1] || ''));
  });
  return partes.join(' | ');
}
const linhasDe = texto => String(texto || '').split(/\n/).map(l => l.replace(/\s+/g, ' ').trim()).filter(l => l).slice(0, 200);

// Quem emitiu a conta: a primeira linha do texto que é uma razão social (termina em Ltda, S.A. …, ou
// começa com Cia/Companhia) e não é o banco nem o cliente. Sem isso, o "Beneficiário" do boleto.
function emissorDe(texto) {
  const linhas = linhasDe(texto), pagador = pagadorDe(linhas);
  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i].replace(RE_DOC, '').trim(), k = semAcento(l);
    if (l.length < 4 || l.length > 80) continue;
    if (!(RE_SUFIXO.test(l) || /^(cia|companhia)\b/.test(k))) continue;
    if (/^banco\b|pagamentos|instituicao de pagamento|\bbank\b/.test(k)) continue;
    if (/^(pagador|sacado|cliente|nome|destinatario)\b/.test(k) || /(pagador|sacado|cliente|destinatario)\s*:?\s*$/.test(semAcento(linhas[i - 1] || ''))) continue;
    if (pagador.includes(k)) continue;                                    // é o cliente, que também é empresa
    const nome = encurtarEmpresa(l.replace(/^(benefici[aá]rio|cedente|emitente|raz[aã]o social)(\s+final)?\s*:?\s*/i, ''));
    if (nome) return nome;
  }
  for (const l of linhas) {
    const m = /^(?:benefici[aá]rio|cedente)(?:\s+final)?\s*:?\s+(.+)$/i.exec(l);
    if (!m) continue;
    const resto = m[1].split(/\s(?:local de|ag[eê]ncia|vencimento|nosso|data|unidade consumidora|refer[eê]ncia)\b|\s\d{2}\.\d{3}\.\d{3}|\s\d[\d.]{3,}/i)[0];
    if (/ag[eê]ncia|c[oó]digo|benefici[aá]rio|sacador|endere[cç]o|cpf|cnpj|motivo/i.test(resto)) continue;   // é o cabeçalho do boleto, não um nome
    const nome = encurtarEmpresa(resto);
    if (nome && !/^banco\b/i.test(nome)) return nome;
  }
  return '';
}

// Só sinais que quase não aparecem fora do tipo de conta: "internet" sozinho, por exemplo, está em todo boleto
// ("internet banking"), e "energia elétrica" está no boleto do condomínio.
const TIPOS_DE_CONTA = [
  ['Boleto Condomínio', /taxa condominial|cota condominial|administra\w+ de condominios/],
  ['Fatura Luz', /nota fiscal.{0,40}energia eletrica|unidade consumidora|tarifa de energia|distribui\w+ de energia/],
  ['Fatura Água', /agua e\/ou esgoto|agua e esgoto|servicos de agua|hidrometro|saneamento/],
  ['Fatura Gás', /gas natural|gas canalizado|\bgas nat\b|\b(cia|companhia) de gas/],
  ['Fatura Cartão', /fatura do cartao|pagamento minimo|limite de credito/],
  ['Fatura Internet', /banda larga|plano de internet|servicos? de internet|telecomunicac|\bprovedor\b/],
  ['Fatura Telefone', /telefonia|linha movel|plano controle|pos-pago/],
];
function tipoDeConta(textoSemAcento) {
  const achou = TIPOS_DE_CONTA.find(t => t[1].test(textoSemAcento || ''));
  return achou ? achou[0] : '';
}
// "Vencimento 11/05/2026" escrito no texto → milissegundos (UTC), ou null
function vencimentoEscrito(textoSemAcento) {
  // primeiro a data colada no rótulo; depois, com algum texto no meio ("Vence em R$ 3.918,47 10/08/2026")
  const m = /vencimento\D{0,40}?(\d{2})\/(\d{2})\/(\d{4})/.exec(textoSemAcento || '')
    || /(?:vencimento|vence em).{0,40}?(\d{2})\/(\d{2})\/(\d{4})/.exec(textoSemAcento || '');
  if (!m) return null;
  const d = +m[1], mes = +m[2], a = +m[3];
  if (!(d >= 1 && d <= 31 && mes >= 1 && mes <= 12 && a >= 2000 && a <= 2100)) return null;
  return Date.UTC(a, mes - 1, d);
}
// O que dá para saber de uma conta pelo texto do PDF (com as quebras de linha).
// Fatura de cartão não traz razão social no começo: o banco é reconhecido pelo nome escrito no texto.
const BANCOS = [[/mercado ?pago/, 'Mercado Pago'], [/nubank|nu pagamentos/, 'Nubank'], [/c6 bank|banco c6/, 'C6 Bank'], [/banco inter|bancointer/, 'Inter'],
                [/picpay/, 'PicPay'], [/will bank/, 'Will Bank'], [/banco pan\b/, 'Banco Pan'], [/porto bank|porto seguro/, 'Porto'], [/santander/, 'Santander'],
                [/bradesco/, 'Bradesco'], [/itau/, 'Itaú'], [/banco do brasil/, 'Banco do Brasil'], [/caixa economica/, 'Caixa'], [/sicredi/, 'Sicredi'], [/sicoob/, 'Sicoob']];
function bancoDe(textoSemAcento) { const b = BANCOS.find(x => x[0].test(textoSemAcento || '')); return b ? b[1] : ''; }
function dadosDaConta(texto, vencimentoDoBoleto) {
  const plano = semAcento(texto).replace(/\s+/g, ' ').slice(0, 8000), tipo = tipoDeConta(plano);
  return { emissor: (tipo === 'Fatura Cartão' && bancoDe(plano)) || emissorDe(texto), tipo, vencimento: vencimentoDoBoleto || vencimentoEscrito(plano), pagador: pagadorDe(linhasDe(texto)) };
}

// Nota fiscal em PDF: número, data de emissão, quem emitiu (prestador) e para quem (tomador). null se não é nota.
function dadosDaNota(texto) {
  const linhas = linhasDe(texto), k = linhas.map(semAcento), plano = k.join(' ');
  if (!/nota fiscal|nfs-?e\b|danfe/.test(plano)) return null;
  const n = /numero da (?:nota|nfs-?e)\D{0,25}?(\d{1,15})/.exec(plano) || /\bn[ºo°]\.?\s*:?\s*(\d[\d.]{0,14})\b/.exec(plano);
  const d = /emissao\D{0,40}?(\d{2})\/(\d{2})\/(\d{4})/.exec(plano) || /emitid[ao] em\D{0,10}(\d{2})\/(\d{2})\/(\d{4})/.exec(plano);
  // depois do cabeçalho "PRESTADOR…" ou "TOMADOR…", o valor do campo "Nome/Razão Social"
  const nomeApos = re => {
    const i = k.findIndex(l => re.test(l));
    if (i < 0) return '';
    for (let j = i + 1; j < Math.min(i + 9, linhas.length); j++) {
      const m = /^(?:nome\s*\/\s*)?(?:raz[aã]o social|nome empresarial|nome)\s*:?\s*(.*)$/i.exec(linhas[j]);
      if (!m || /^(prestador|tomador|emitente|destinatario)/.test(k[j])) continue;
      const valor = m[1].trim() || (linhas[j + 1] || '');
      if (valor && !/^(cpf|cnpj|endere|inscri|munic)/i.test(valor)) return encurtarEmpresa(valor);
    }
    return '';
  };
  const data = d && +d[2] >= 1 && +d[2] <= 12 && +d[1] >= 1 && +d[1] <= 31 ? d[3] + '-' + d[2] + '-' + d[1] : '';
  return { numero: n ? String(+n[1].replace(/\D/g, '')) : '', data,
           prestador: nomeApos(/^(prestador|emitente)\b|identificacao do emitente/) || emissorDe(texto), tomador: nomeApos(/^(tomador|destinatario)\b/) };
}
// Várias notas do mesmo emitente na seleção são notas que a própria pessoa emitiu: o que distingue uma da
// outra é o cliente. Nesse caso o nome usa o tomador; nos outros, quem emitiu.
function escolherParteDasNotas(fatos) {
  const vezes = {};
  fatos.forEach(f => { if (f.nota && f.nota.prestador) vezes[f.nota.prestador] = (vezes[f.nota.prestador] || 0) + 1; });
  fatos.forEach(f => { if (f.nota) f.nota.parte = (vezes[f.nota.prestador] > 1 && f.nota.tomador) || f.nota.prestador || f.nota.tomador || ''; });
  return fatos;
}


const GENERICOS = ['fatura', 'faturas', 'boleto', 'boletos', 'conta', 'contas', 'documento', 'document', 'doc', 'download', 'arquivo', 'file',
                   'pdf', 'unlocked', 'desbloqueado', 'via', 'segunda', 'copia', 'copy', 'scan', 'scanned', 'digitalizado', 'untitled',
                   'sem', 'titulo', 'img', 'image', 'imagem', 'novo', 'new', 'final', 'pagamento', 'cobranca', 'carne', 'relatorio', 'processo',
                   'internet', 'luz', 'energia', 'agua', 'gas', 'condominio', 'telefone', 'cartao', 'mensal', 'mes',
                   'nfse', 'nfe', 'nfs', 'danfe', 'nota', 'fiscal', 'rps', 'notas'];
// Nome que não diz de quem é a conta: "Fatura (1)", "boleto_38291", "download", um código, ou o nome de quem paga.
function nomeGenerico(base, pagador) {
  // códigos (um uuid, um hash) não contam como palavra
  const b = semAcento(base).replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f-]+|[0-9a-f]{12,}/g, ' '), dono = String(pagador || '').split(/[^a-z]+/);
  return !b.split(/[^a-z]+/).some(p => p.length >= 3 && !GENERICOS.includes(p) && !CONECTORES.includes(p) && !dono.includes(p));
}
const dois = n => ('0' + n).slice(-2);
const hora12 = (h, sufixo) => { h = +h; if (/p/i.test(sufixo || '') && h < 12) h += 12; if (/a/i.test(sufixo || '') && h === 12) h = 0; return dois(h); };

// Nome novo, sem a extensão, ou '' quando o nome atual fica. grupo: id do grupo onde o arquivo caiu.
function nomeSugerido(fato, grupo) {
  const nome = String(fato.nome || ''), ponto = nome.lastIndexOf('.');
  const base = ponto > 0 ? nome.slice(0, ponto) : nome;
  let m, novo = '';
  if ((m = /^(?:captura de tela|captura de ecr[aã]|screenshot|screen shot)\s+(\d{4}-\d{2}-\d{2})\s+(?:[aà]s|at)?\s*(\d{1,2})[.:](\d{2})(?:[.:]\d{2})?\s*([ap]m)?/i.exec(base))) {
    novo = 'Print ' + m[1] + ' ' + hora12(m[2], m[4]) + 'h' + m[3];
  } else if ((m = /^whatsapp (image|video|audio|ptt)\s+(\d{4}-\d{2}-\d{2}) at (\d{1,2})\.(\d{2})(?:\.\d{2})?\s*([ap]m)?/i.exec(base))) {
    const que = { image: 'Foto', video: 'Vídeo', audio: 'Áudio', ptt: 'Áudio' }[m[1].toLowerCase()];
    novo = 'WhatsApp ' + que + ' ' + m[2] + ' ' + hora12(m[3], m[5]) + 'h' + m[4];
  } else if (fato.conta && (grupo === 'boleto' || grupo === 'fatura' || fato.conta.tipo)) {
    const c = fato.conta;
    // só troca nome que não diz nada; quem já escreveu a empresa ou outra coisa no nome sabia o que queria
    if (!nomeGenerico(base, c.pagador)) return '';
    if (!c.emissor && !(c.tipo && c.vencimento)) return '';
    const d = c.vencimento ? new Date(c.vencimento) : null;
    novo = [c.tipo || (grupo === 'boleto' ? 'Boleto' : 'Fatura'), c.emissor,
            d ? 'venc. ' + d.getUTCFullYear() + '-' + dois(d.getUTCMonth() + 1) + '-' + dois(d.getUTCDate()) : ''].filter(p => p).join(' - ');
  }
  if (!novo && fato.nota && /^nota_fiscal/.test(grupo || '') && nomeGenerico(base)) {
    const n = fato.nota, parte = n.parte || n.prestador || n.tomador;
    if (parte || (n.numero && n.data)) novo = ['Nota fiscal' + (n.numero ? ' ' + n.numero : ''), parte, n.data].filter(p => p).join(' - ');
  }
  // último recurso: o título que o próprio PDF guarda, quando ele diz mais que o nome do arquivo
  if (!novo && fato.titulo && nomeGenerico(base) && tituloUtil(fato.titulo)) novo = fato.titulo.replace(/[\/\\:]/g, '-').replace(/\s+/g, ' ').trim();
  return novo && novo !== base ? novo : '';
}
function tituloUtil(t) {
  t = String(t || '').replace(/\s+/g, ' ').trim();
  if (t.length < 6 || t.length > 90 || /\.(pdf|docx?|xlsx?|pptx?|indd|ai|psd|tmp)$/i.test(t)) return false;
  if (/^(microsoft word|untitled|sem t[ií]tulo|document|slide|powerpoint|apresenta)/i.test(t)) return false;
  return !nomeGenerico(t);
}
