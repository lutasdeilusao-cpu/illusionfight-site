#!/usr/bin/env python3
"""Imagens de compartilhamento (Open Graph, 1200x630) da LDI Store.

Gera public/og/loja/*.jpg: a capa da loja por idioma (en, pt, es, fr; os
idiomas asiáticos usam a de inglês) e uma por jogo da casa (LDI Tama e
LDI Lendas). O prerender aponta og:image e twitter:image para elas e o
store-pages.mjs copia a pasta para o pacote do subdomínio.

Rodar de novo só quando a arte ou os textos mudarem:
    python3 scripts/gerar-og-loja.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / 'public' / 'og' / 'loja'
FONTES = RAIZ / 'public' / 'fonts'
W, H = 1200, 630
FUNDO = (4, 10, 23)
CIANO = (24, 218, 251)
TEXTO = (234, 242, 255)
TEXTO_2 = (160, 182, 214)

ARTE = {
    'tama_hero': RAIZ / 'src/assets/images/games/consoles/ldi-tama/hero.webp',
    'tama_titulo': RAIZ / 'src/pages/games/Tamagoshi/arte/titulo-tama.webp',
    'tama_logo': RAIZ / 'src/assets/images/games/consoles/ldi-tama/logo-loja.webp',
    'lendas_briga': RAIZ / 'src/pages/games/LDI/arte/4.1d-briga-1b.webp',
    'lendas_ringue': RAIZ / 'src/pages/games/LDI/arte/1.4t-2.webp',
    'lendas_veia': RAIZ / 'src/pages/games/LDI/arte/1.veia-2b.webp',
}
LOGO_LENDAS = {l: RAIZ / f'src/pages/games/LDI/assets/ui/logo-{l}.webp' for l in ('pt', 'en', 'es')}

TEXTOS = {
    'en': {'linha1': 'The boutique for', 'linha2': 'indie games', 'chips': ['NO DRM', 'BROWSER DEMOS', '90% TO THE DEVS']},
    'pt': {'linha1': 'A boutique dos', 'linha2': 'jogos indie', 'chips': ['SEM DRM', 'DEMO NO NAVEGADOR', '90% PRA QUEM FEZ']},
    'es': {'linha1': 'La boutique de los', 'linha2': 'juegos indie', 'chips': ['SIN DRM', 'DEMO EN EL NAVEGADOR', '90% PARA QUIEN LO HIZO']},
    'fr': {'linha1': 'La boutique des', 'linha2': 'jeux indés', 'chips': ['SANS DRM', 'DÉMO DANS LE NAVIGATEUR', '90 % AUX CRÉATEURS']},
}


def fonte(nome, tamanho):
    return ImageFont.truetype(str(FONTES / nome), tamanho)


def cobrir(img, w, h):
    """Recorta a imagem para preencher w x h sem distorcer (como object-fit: cover)."""
    img = img.convert('RGB')
    escala = max(w / img.width, h / img.height)
    nova = img.resize((round(img.width * escala), round(img.height * escala)), Image.LANCZOS)
    x = (nova.width - w) // 2
    y = (nova.height - h) // 2
    return nova.crop((x, y, x + w, y + h))


def chanfro(w, h, c=22):
    """Máscara com o canto de cima à direita cortado (o chanfro da loja)."""
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).polygon([(0, 0), (w - c, 0), (w, c), (w, h), (0, h)], fill=255)
    return m


def fundo_base():
    base = Image.new('RGB', (W, H), FUNDO)
    d = ImageDraw.Draw(base, 'RGBA')
    # degradê azul-marinho e grade fina, como o fundo da loja
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(9 + 6 * (1 - t)), int(21 + 10 * (1 - t)), int(48 + 14 * (1 - t)), 255))
    for x in range(0, W, 40):
        d.line([(x, 0), (x, H)], fill=(120, 170, 255, 14))
    for y in range(0, H, 40):
        d.line([(0, y), (W, y)], fill=(120, 170, 255, 14))
    return base


def colar_cartao(base, arte, caixa, borda=CIANO):
    x, y, w, h = caixa
    img = cobrir(Image.open(arte), w, h)
    m = chanfro(w, h)
    sombra = Image.new('RGBA', (w + 60, h + 60), (0, 0, 0, 0))
    ImageDraw.Draw(sombra).rectangle((30, 40, w + 30, h + 40), fill=(0, 0, 0, 150))
    base.paste(sombra.filter(ImageFilter.GaussianBlur(18)), (x - 30, y - 30), sombra.filter(ImageFilter.GaussianBlur(18)))
    base.paste(img, (x, y), m)
    d = ImageDraw.Draw(base, 'RGBA')
    c = 22
    d.line([(x, y), (x + w - c, y), (x + w, y + c), (x + w, y + h), (x, y + h), (x, y)], fill=borda + (150,), width=2)


def marca(base, x, y, escala=1.0):
    """LDI (Ethnocentric, ciano com brilho) + STORE (Barlow, espaçado)."""
    ldi = fonte('Ethnocentric-Regular.otf', int(96 * escala))
    store = fonte('BarlowCondensed-ExtraBold.ttf', int(58 * escala))
    brilho = Image.new('RGBA', base.size, (0, 0, 0, 0))
    ImageDraw.Draw(brilho).text((x, y), 'LDI', font=ldi, fill=CIANO + (255,))
    base.paste(brilho.filter(ImageFilter.GaussianBlur(14)), (0, 0), brilho.filter(ImageFilter.GaussianBlur(14)))
    d = ImageDraw.Draw(base)
    d.text((x, y), 'LDI', font=ldi, fill=CIANO)
    largura = d.textlength('LDI', font=ldi)
    sx = x + largura + int(22 * escala)
    for letra in 'STORE':
        d.text((sx, y + int(18 * escala)), letra, font=store, fill=TEXTO)
        sx += d.textlength(letra, font=store) + int(12 * escala)


def chips(base, x, y, textos):
    d = ImageDraw.Draw(base, 'RGBA')
    f = fonte('BarlowCondensed-ExtraBold.ttf', 23)
    for t in textos:
        w = d.textlength(t, font=f) + 30
        d.rectangle((x, y, x + w, y + 40), fill=(13, 29, 56, 230), outline=CIANO + (110,), width=2)
        d.text((x + 15, y + 6), t, font=f, fill=TEXTO)
        x += w + 12


def capa_da_loja(idioma):
    tx = TEXTOS[idioma]
    base = fundo_base()
    # colagem de arte à direita
    colar_cartao(base, ARTE['lendas_briga'], (900, 70, 250, 300))
    colar_cartao(base, ARTE['tama_hero'], (610, 150, 420, 236))
    colar_cartao(base, ARTE['lendas_ringue'], (880, 330, 270, 236))
    # véu para o texto à esquerda ficar legível
    veu = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dv = ImageDraw.Draw(veu)
    for x in range(0, 700):
        a = int(235 * max(0, 1 - x / 700) ** 1.4)
        dv.line([(x, 0), (x, H)], fill=FUNDO + (a,))
    base.paste(veu, (0, 0), veu)
    marca(base, 64, 96)
    d = ImageDraw.Draw(base)
    titulo = fonte('BarlowCondensed-ExtraBold.ttf', 76)
    d.text((64, 250), tx['linha1'], font=titulo, fill=TEXTO)
    d.text((64, 330), tx['linha2'], font=titulo, fill=CIANO)
    chips(base, 64, 450, tx['chips'])
    d.text((64, 540), 'store.illusionfight.com', font=fonte('BarlowCondensed-ExtraBold.ttf', 30), fill=TEXTO_2)
    moldura(base)
    return base


def moldura(base):
    d = ImageDraw.Draw(base, 'RGBA')
    c = 34
    d.line([(14, 14), (W - 14 - c, 14), (W - 14, 14 + c), (W - 14, H - 14), (14, H - 14), (14, 14)], fill=CIANO + (90,), width=2)


def capa_de_jogo(fundo, logo, frase, rotulo='LDI STORE'):
    base = cobrir(Image.open(fundo), W, H)
    veu = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dv = ImageDraw.Draw(veu)
    for y in range(H):
        a = int(248 * min(1, max(0, (y / H - .42) / .5)) ** 1.1)
        dv.line([(0, y), (W, y)], fill=FUNDO + (a,))
    lado = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dl = ImageDraw.Draw(lado)
    for x in range(W):
        a = int(150 * max(0, 1 - x / 620))
        dl.line([(x, 0), (x, H)], fill=FUNDO + (a,))
    veu = Image.alpha_composite(veu, lado)
    base.paste(veu, (0, 0), veu)
    lg = Image.open(logo).convert('RGBA')
    escala = min(520 / lg.width, 250 / lg.height)
    lg = lg.resize((round(lg.width * escala), round(lg.height * escala)), Image.LANCZOS)
    base.paste(lg, (64, H - 170 - lg.height), lg)
    d = ImageDraw.Draw(base, 'RGBA')
    ff = fonte('BarlowCondensed-ExtraBold.ttf', 44)
    while d.textlength(frase, font=ff) > W - 140 and ff.size > 30:
        ff = fonte('BarlowCondensed-ExtraBold.ttf', ff.size - 2)
    d.text((64, H - 150), frase, font=ff, fill=TEXTO, stroke_width=3, stroke_fill=FUNDO)
    f = fonte('BarlowCondensed-ExtraBold.ttf', 26)
    w = d.textlength(rotulo, font=f) + 34
    d.rectangle((64, H - 84, 64 + w, H - 40), fill=(4, 10, 23, 220), outline=CIANO + (160,), width=2)
    d.text((81, H - 79), rotulo, font=f, fill=CIANO)
    moldura(base)
    return base


# Prévia da loja fechada (LOJA_FECHADA): selo dourado de "em breve" e a promessa da nova loja.
BREVE = {
    'en': {'selo': 'COMING SOON', 'linha1': 'A new luxury indie', 'linha2': 'store is being born'},
    'pt': {'selo': 'EM BREVE', 'linha1': 'Uma nova loja indie', 'linha2': 'de luxo está nascendo'},
    'es': {'selo': 'PRÓXIMAMENTE', 'linha1': 'Nace una nueva tienda', 'linha2': 'indie de lujo'},
    'fr': {'selo': 'BIENTÔT', 'linha1': 'Une boutique indé', 'linha2': 'de luxe est née'},
}
OURO = (232, 194, 122)


def capa_em_breve(idioma):
    tx, bt = TEXTOS[idioma], BREVE[idioma]
    base = fundo_base()
    colar_cartao(base, ARTE['lendas_briga'], (900, 70, 250, 300))
    colar_cartao(base, ARTE['tama_hero'], (610, 150, 420, 236))
    colar_cartao(base, ARTE['lendas_ringue'], (880, 330, 270, 236))
    veu = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dv = ImageDraw.Draw(veu)
    for x in range(0, 760):
        a = int(240 * max(0, 1 - x / 760) ** 1.3)
        dv.line([(x, 0), (x, H)], fill=FUNDO + (a,))
    base.paste(veu, (0, 0), veu)
    marca(base, 64, 80)
    d = ImageDraw.Draw(base)
    fs = fonte('BarlowCondensed-ExtraBold.ttf', 26)
    w = d.textlength(bt['selo'], font=fs) + 40
    d.rectangle([64, 218, 64 + w, 258], outline=OURO, width=2)
    d.ellipse([80, 233, 90, 243], fill=OURO)
    d.text((100, 222), bt['selo'], font=fs, fill=OURO)
    titulo = fonte('BarlowCondensed-ExtraBold.ttf', 70)
    for t in (titulo,):
        while max(d.textlength(bt['linha1'], font=t), d.textlength(bt['linha2'], font=t)) > 640 and t.size > 50:
            t = fonte('BarlowCondensed-ExtraBold.ttf', t.size - 2)
        titulo = t
    d.text((64, 282), bt['linha1'], font=titulo, fill=TEXTO, stroke_width=2, stroke_fill=FUNDO)
    d.text((64, 282 + titulo.size + 6), bt['linha2'], font=titulo, fill=CIANO, stroke_width=2, stroke_fill=FUNDO)
    chips(base, 64, 470, tx['chips'])
    d.text((64, 548), 'store.illusionfight.com', font=fonte('BarlowCondensed-ExtraBold.ttf', 30), fill=TEXTO_2)
    moldura(base)
    return base


def salvar(img, nome):
    SAIDA.mkdir(parents=True, exist_ok=True)
    img.convert('RGB').save(SAIDA / nome, 'JPEG', quality=86, optimize=True, progressive=True)
    print('ok', nome, (SAIDA / nome).stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    import sys
    if '--breve' in sys.argv:
        for idioma in BREVE:
            salvar(capa_em_breve(idioma), f'breve-{idioma}.jpg')
        sys.exit(0)
    for idioma in TEXTOS:
        salvar(capa_da_loja(idioma), f'home-{idioma}.jpg')
    import json
    def frase(idioma, slug):
        dados = json.loads((RAIZ / f'src/i18n/store/{idioma}.json').read_text())['store']['catalogo']
        return dados[slug]['tagline']
    for idioma in TEXTOS:
        salvar(capa_de_jogo(ARTE['tama_titulo'], ARTE['tama_logo'], frase(idioma, 'ldi-tama')), f'ldi-tama-{idioma}.jpg')
        salvar(capa_de_jogo(ARTE['lendas_briga'], LOGO_LENDAS.get(idioma, LOGO_LENDAS['en']), frase(idioma, 'ldi-lendas')), f'ldi-lendas-{idioma}.jpg')
