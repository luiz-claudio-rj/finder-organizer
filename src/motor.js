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
