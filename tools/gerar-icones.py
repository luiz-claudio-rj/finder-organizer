#!/usr/bin/env python3
"""Gera os ícones com volume e grava o bloco <svg> de símbolos dentro de src/janela.html.

Cada ícone é montado com as mesmas peças (sombra no chão, face com espessura, brilho na borda) para o
conjunto ter a mesma luz. As partes que se mexem levam uma classe "a-..." que o CSS da janela anima.
Uso: python3 tools/gerar-icones.py
"""
import pathlib

CORES = {  # claro, principal, escuro
    'ambar': ('#FFE596', '#FFC53D', '#D48A00'), 'verde': ('#A5EBC2', '#3CC983', '#1C8C52'), 'azul': ('#B0D6FF', '#559DF7', '#2A66C9'),
    'coral': ('#FFB8AE', '#F7695A', '#C13C2E'), 'roxo': ('#D6C2FF', '#9673F2', '#6341C2'), 'agua': ('#A4ECE6', '#33C4BA', '#14857E'),
    'terra': ('#EFD1AE', '#CF9A63', '#8F5C30'), 'cinza': ('#EDEDF1', '#BDBEC8', '#80828E'), 'papel': ('#FFFFFF', '#F3EFE9', '#D5CEC3'),
    'tinta': ('#6B6F7C', '#3C3F4A', '#22242B'),
}
CLARO = {n: c[0] for n, c in CORES.items()}
P = {n: c[1] for n, c in CORES.items()}
E = {n: c[2] for n, c in CORES.items()}   # cor da espessura

defs = ['<radialGradient id="g-sombra"><stop offset="0" stop-color="#000" stop-opacity=".26"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>']
for n, (a, b, c) in CORES.items():
    defs.append(f'<linearGradient id="g-{n}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>')


def sombra(rx=19):
    return f'<ellipse class="a-sombra" cx="32" cy="57" rx="{rx}" ry="4.5" fill="url(#g-sombra)"/>'


def bloco(x, y, w, h, r, cor, esp=3.5):
    """Face com espessura embaixo e brilho na borda de cima."""
    return (f'<rect x="{x}" y="{y + esp}" width="{w}" height="{h}" rx="{r}" fill="{E[cor]}"/>'
            f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="url(#g-{cor})"/>'
            f'<path d="M{x + r} {y + 1.6}h{w - 2 * r}" stroke="#fff" stroke-opacity=".7" stroke-width="1.8" stroke-linecap="round"/>')


def folha(cor='papel'):
    return bloco(15, 7, 34, 43, 7, cor)


def corpo(conteudo, ang=-7):
    """O objeto em si, inclinado. É ele que pula quando o ícone toca."""
    return f'<g transform="rotate({ang} 32 32)"><g class="a-corpo">{conteudo}</g></g>'


def linhas(y, cor, ws=(22, 16)):
    return ''.join(f'<rect class="a-linha" style="--k:{i}" x="21" y="{y + i * 6}" width="{w}" height="3" rx="1.5" fill="{cor}" opacity=".55"/>'
                   for i, w in enumerate(ws))


def pontos(xs, cy, r):
    return ''.join(f'<circle class="a-ponto" style="--k:{i}" cx="{x}" cy="{cy}" r="{r}" fill="#fff"/>' for i, x in enumerate(xs))


RECIBO = 'M15 14a7 7 0 0 1 7-7h20a7 7 0 0 1 7 7v40l-5.7-3.6L37.7 54 32 50.4 26.3 54l-5.6-3.6L15 54z'
BALAO = 'M27 31a8 8 0 0 1 8-8h13a8 8 0 0 1 8 8v8a8 8 0 0 1-8 8h-4l-6 6.5V47h-3a8 8 0 0 1-8-8z'
LATA = 'M15 19h34l-3.2 31a5 5 0 0 1-5 4.5H23.200a5 5 0 0 1-5-4.5z'
I = {}

I['pasta'] = sombra(22) + corpo(
    f'<path d="M8 22a6 6 0 0 1 6-6h11.5a4 4 0 0 1 2.800 1.200L32 21h18a6 6 0 0 1 6 6v6H8z" fill="{E["ambar"]}"/>'
    '<g class="p-papel"><rect x="14" y="20" width="36" height="16" rx="3.5" fill="#fff"/><rect x="14" y="20" width="36" height="16" rx="3.5" fill="url(#g-papel)"/></g>'
    + bloco(8, 27, 48, 25, 7, 'ambar'), -5)

I['boleto'] = sombra() + corpo(folha() + linhas(15, P['cinza'])
    + ''.join(f'<rect class="a-barra" style="--k:{i}" x="{x}" y="33" width="{w}" height="11" rx=".8" fill="{P["tinta"]}"/>'
              for i, (x, w) in enumerate(((21, 2), (24.5, 1), (27, 3), (31.5, 1), (34, 2), (37.5, 1), (40, 3))))
    + f'<rect class="a-leitor" x="19" y="37.500" width="26" height="2" rx="1" fill="{P["coral"]}" opacity="0"/>')

I['comprovante'] = sombra() + corpo(
    f'<path d="{RECIBO}" fill="{E["papel"]}" transform="translate(0 3.5)"/><path d="{RECIBO}" fill="url(#g-papel)"/>'
    + linhas(15, P['cinza'], (22,))
    + f'<g class="a-selo"><circle cx="32" cy="36" r="9.5" fill="{E["verde"]}"/><circle cx="32" cy="34" r="9.5" fill="url(#g-verde)"/>'
      '<path class="a-visto" d="m27.5 34.200 3.200 3.200 6-6.400" fill="none" stroke="#fff" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/></g>')

I['nota'] = sombra() + corpo(folha() + linhas(15, P['cinza'], (22, 16, 19))
    + f'<g class="a-carimbo"><circle cx="39" cy="40" r="8.5" fill="none" stroke="{P["azul"]}" stroke-width="2.600"/><circle cx="39" cy="40" r="4.200" fill="{P["azul"]}" opacity=".85"/></g>')

I['conversa'] = sombra() + corpo(
    '<g class="a-foto">' + bloco(10, 9, 31, 31, 6, 'papel', 3)
    + '<rect x="14" y="13" width="23" height="18" rx="3" fill="url(#g-agua)"/><circle cx="20" cy="19" r="2.600" fill="#fff" opacity=".9"/></g>'
    + f'<g class="a-balao"><path d="{BALAO}" fill="{E["verde"]}" transform="translate(0 3)"/><path d="{BALAO}" fill="url(#g-verde)"/>'
      '<path d="M35 24.800h13" stroke="#fff" stroke-opacity=".7" stroke-width="1.800" stroke-linecap="round"/>'
    + pontos((35, 41.5, 48), 35, 2.3) + '</g>', -4)

I['print'] = sombra(21) + corpo(bloco(9, 14, 46, 34, 8, 'roxo')
    + '<rect x="15" y="20" width="34" height="22" rx="4" fill="#fff" opacity=".92"/>'
    + f'<rect class="a-flash" x="15" y="20" width="34" height="22" rx="4" fill="{CLARO["roxo"]}" opacity="0"/>'
    + f'<path class="a-mira" d="M20 31v-4a2 2 0 0 1 2-2h4M38 25h4a2 2 0 0 1 2 2v4M44 35v0a2 2 0 0 1-2 2h-4M26 37h-4a2 2 0 0 1-2-2" fill="none" stroke="{P["roxo"]}" stroke-width="2.400" stroke-linecap="round"/>', -5)

I['imagem'] = sombra(21) + corpo(bloco(9, 12, 46, 38, 8, 'papel')
    + '<clipPath id="c-imagem"><rect x="14" y="17" width="36" height="28" rx="4.5"/></clipPath>'
    + '<g clip-path="url(#c-imagem)"><rect x="14" y="17" width="36" height="28" fill="url(#g-azul)"/>'
    + f'<circle class="a-sol" cx="24" cy="26" r="4" fill="{CLARO["ambar"]}"/>'
    + f'<path class="a-monte" d="m12 43 11-10 6.5 5.5L37 31l15 13v4H12z" fill="{P["verde"]}"/></g>', 6)

I['video'] = sombra(21) + corpo(bloco(8, 22, 48, 28, 7, 'tinta')
    + f'<g class="a-claquete"><path d="M8.5 13.5 53 9.5l1 7.500L9.5 21z" fill="{E["tinta"]}" transform="translate(0 2)"/><path d="M8.5 13.5 53 9.5l1 7.500L9.5 21z" fill="url(#g-tinta)"/>'
    + ''.join(f'<path d="M{x} {y}l5.5-.5 4 7.500-5.5.5z" fill="#fff" opacity=".92"/>' for x, y in ((14, 13), (26, 11.9), (38, 10.8))) + '</g>'
    + f'<path class="a-play" d="m28 30 10 6-10 6z" fill="{P["coral"]}"/>', -4)

I['audio'] = sombra(18) + corpo(
    f'<circle cx="32" cy="34" r="22" fill="{E["coral"]}"/><circle cx="32" cy="30.5" r="22" fill="url(#g-coral)"/>'
    '<path d="M18 17a20 20 0 0 1 24-4" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>'
    + ''.join(f'<rect class="a-onda" style="--k:{i}" x="{x}" y="{30.5 - h / 2}" width="3.600" height="{h}" rx="1.800" fill="#fff"/>'
              for i, (x, h) in enumerate(((20, 8), (26, 18), (32, 12), (38, 22), (44, 9)))), 0)

I['planilha'] = sombra() + corpo(bloco(11, 9, 42, 40, 7, 'verde')
    + '<rect x="16" y="15" width="32" height="28" rx="3.5" fill="#fff" opacity=".95"/>'
    + f'<rect class="a-celula" x="16" y="15" width="11" height="9.5" rx="2" fill="{P["verde"]}" opacity=".35"/>'
    + f'<path d="M16 24.5h32M16 33.5h32M27 15v28" stroke="{P["verde"]}" stroke-width="2.200"/>')

I['documento'] = sombra() + corpo(
    f'<g class="a-tras"><g transform="rotate(9 32 32) translate(3 -1)">{bloco(15, 9, 34, 41, 7, "azul", 3)}</g></g>'
    + folha() + linhas(16, P['azul'], (22, 22, 15, 19)))

I['caixa'] = sombra(22) + corpo(
    f'<path d="M10 26 32 17l22 9v19.5a4 4 0 0 1-2.5 3.700L32 57l-19.5-7.800A4 4 0 0 1 10 45.5z" fill="{E["terra"]}"/>'
    f'<path d="M10 26 32 35v22l-19.5-7.800A4 4 0 0 1 10 45.5z" fill="url(#g-terra)"/><path d="M54 26 32 35v22l19.5-7.800a4 4 0 0 0 2.5-3.700z" fill="{P["terra"]}"/>'
    f'<path d="M10 26 32 17l22 9-22 9z" fill="{CLARO["terra"]}"/><path class="a-fita" d="m19.5 22.100 22 9v8l4.5-1.800v-8l-22-9z" fill="#fff" opacity=".75"/>', 0)

I['outros'] = sombra(18) + corpo(bloco(11, 11, 42, 40, 12, 'cinza') + pontos((22, 32, 42), 31, 3.6))

I['codigo'] = sombra(21) + corpo(bloco(9, 12, 46, 38, 8, 'tinta')
    + f'<circle cx="16" cy="19" r="1.800" fill="{P["coral"]}"/><circle cx="21.5" cy="19" r="1.800" fill="{P["ambar"]}"/><circle cx="27" cy="19" r="1.800" fill="{P["verde"]}"/>'
    + f'<path class="a-mira" d="m25 29-6 5.5 6 5.500M39 29l6 5.5-6 5.500" fill="none" stroke="{CLARO["agua"]}" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>'
    + f'<path class="a-play" d="m34.500 27-5 15" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>', -5)

I['lixeira'] = sombra(17) + corpo(
    f'<path d="{LATA}" fill="{E["cinza"]}" transform="translate(0 3)"/><path d="{LATA}" fill="url(#g-cinza)"/>'
    f'<path d="M25 26l1.300 21M32 26v21M39 26l-1.300 21" stroke="{E["cinza"]}" stroke-width="2.400" stroke-linecap="round"/>'
    + f'<g class="tampa">{bloco(11, 10, 42, 8, 4, "cinza", 2.5)}<rect x="26" y="5.5" width="12" height="6" rx="3" fill="{E["cinza"]}"/></g>', 0)

I['bandeja'] = ('<ellipse cx="32" cy="57" rx="25" ry="4.5" fill="url(#g-sombra)"/>'
    f'<path d="M6 38 13 18a5 5 0 0 1 4.700-3.300h28.600A5 5 0 0 1 51 18l7 20v12a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z" fill="{E["ambar"]}"/>'
    f'<path d="M13.5 19.5a3 3 0 0 1 2.800-2h31.400a3 3 0 0 1 2.800 2L56 36H8z" fill="{E["terra"]}" opacity=".35"/>'
    '<path d="M6 38h15a3 3 0 0 1 2.800 2 8.5 8.5 0 0 0 16.400 0A3 3 0 0 1 43 38h15v11a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z" fill="url(#g-ambar)"/>'
    '<path d="M9 40h11" stroke="#fff" stroke-opacity=".7" stroke-width="1.800" stroke-linecap="round"/>')

simbolos = '\n    '.join(f'<symbol id="i-{k}" viewBox="0 0 64 64">{v}</symbol>' for k, v in I.items())
bloco_svg = ('<svg width="0" height="0" style="position:absolute" aria-hidden="true">\n  <defs>\n    ' + '\n    '.join(defs)
             + '\n    ' + simbolos + '\n  </defs>\n</svg>')

arq = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'janela.html'
s = arq.read_text(encoding='utf-8')
i = s.index('<svg width="0" height="0" style="position:absolute"')
j = s.index('</svg>', i) + 6
arq.write_text(s[:i] + bloco_svg + s[j:], encoding='utf-8')
print(f'{len(I)} ícones gravados em {arq}')
