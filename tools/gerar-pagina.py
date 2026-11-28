#!/usr/bin/env python3
"""Atualiza a página do projeto (docs/) a partir da janela do app (src/janela.html).

- docs/demo.html vira uma cópia da janela: fora do app ela roda com arquivos de exemplo.
- docs/index.html recebe os mesmos ícones e as mesmas animações de ícone da janela.
- docs/og.png e docs/favicon.svg são desenhados com os mesmos ícones.
Uso: python3 tools/gerar-pagina.py   (precisa do rsvg-convert só para o og.png)
"""
import pathlib, re, shutil, subprocess

RAIZ = pathlib.Path(__file__).resolve().parent.parent
janela = (RAIZ / 'src' / 'janela.html').read_text(encoding='utf-8')

# demonstração: a janela, com um aviso de que os arquivos são de exemplo
demo = janela.replace('<title>Organizador</title>', '<title>Organizador: demonstração</title>\n<meta name="robots" content="noindex">')
(RAIZ / 'docs' / 'demo.html').write_text(demo, encoding='utf-8')

i = janela.index('<svg width="0" height="0" style="position:absolute"')
icones = janela[i:janela.index('</svg>', i) + 6]
a = janela.index('  /* ── cada ícone tem o seu movimento')
anima = janela[a:janela.index('  @media (prefers-reduced-motion: reduce) {', a)]
# as três animações que a janela define fora desse bloco e que os ícones também usam
extras = '\n'.join(re.search(r'  @keyframes %s \{.*\}\n' % n, janela).group(0).rstrip() for n in ('espia', 'balanca'))
extras += '''
  @media (prefers-reduced-motion: no-preference) {
    .obj .tampa, .obj .p-papel { transform-box: fill-box; }
    .toca .tampa { transform-origin: 92% 100%; animation: balanca .9s .2s var(--mola); }
    .toca .p-papel { animation: espia .8s .15s var(--mola); }
  }
'''

pag = RAIZ / 'docs' / 'index.html'
s = pag.read_text(encoding='utf-8')
s = re.sub(r'<!--ICONES-->.*?<!--/ICONES-->', lambda m: '<!--ICONES-->\n' + icones + '\n<!--/ICONES-->', s, flags=re.S)
s = re.sub(r'/\*ANIMA\*/.*?/\*FIM-ANIMA\*/', lambda m: '/*ANIMA*/\n' + anima + extras + '  /*FIM-ANIMA*/', s, flags=re.S)
pag.write_text(s, encoding='utf-8')

shutil.copy(RAIZ / 'app' / 'icone.svg', RAIZ / 'docs' / 'favicon.svg')

# imagem de compartilhamento, 1200x630
defs = icones[icones.index('<defs>') + 6:icones.index('</defs>')]
def usa(nome, x, y, tam, giro=0):
    return f'<g transform="translate({x} {y}) rotate({giro} {tam / 2} {tam / 2})"><use href="#i-{nome}" width="{tam}" height="{tam}"/></g>'
og = f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630" viewBox="0 0 1200 630">
<defs>{defs}</defs>
<rect width="1200" height="630" fill="#FAF9F7"/>
<rect x="640" y="70" width="500" height="490" rx="56" fill="#FFF1C9"/>
{usa('pasta', 730, 190, 320, -4)}{usa('boleto', 650, 60, 170, -14)}{usa('comprovante', 960, 50, 170, 12)}{usa('imagem', 630, 390, 170, 10)}{usa('video', 980, 390, 170, -8)}
<text x="70" y="250" font-family="SF Pro Rounded, Helvetica Neue, Arial, sans-serif" font-weight="800" font-size="76" fill="#1F1F1F" letter-spacing="-2">A bagunça da</text>
<text x="70" y="335" font-family="SF Pro Rounded, Helvetica Neue, Arial, sans-serif" font-weight="800" font-size="76" fill="#1F1F1F" letter-spacing="-2">Downloads</text>
<text x="70" y="420" font-family="SF Pro Rounded, Helvetica Neue, Arial, sans-serif" font-weight="800" font-size="76" fill="#1F1F1F" letter-spacing="-2">vira pastas.</text>
<text x="72" y="490" font-family="SF Pro Rounded, Helvetica Neue, Arial, sans-serif" font-weight="500" font-size="30" fill="#66635F">Organizador para Mac · grátis, no seu Mac</text>
</svg>'''
(RAIZ / 'docs' / 'og.svg').write_text(og, encoding='utf-8')
try:
    subprocess.run(['rsvg-convert', '-w', '1200', '-h', '630', str(RAIZ / 'docs' / 'og.svg'), '-o', str(RAIZ / 'docs' / 'og.png')], check=True)
    print('og.png gerado')
except (OSError, subprocess.CalledProcessError) as e:
    print('og.png não foi gerado (falta o rsvg-convert?):', e)
(RAIZ / 'docs' / 'og.svg').unlink()
print('página atualizada')
