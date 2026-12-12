// Requer Python 3 com Pillow (conversor WebP e inspeção do canal alpha).
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const raiz = fileURLToPath(new URL('../', import.meta.url))
const { status, error } = spawnSync('python3', ['-c', String.raw`
from collections import defaultdict
from pathlib import Path
import json
import sys
from PIL import Image, ImageDraw, ImageOps

raiz = Path(sys.argv[1])
artes = raiz.parent / 'Artes'
game = artes / 'Games' / 'Super Trunfo'
destino = raiz / 'src/pages/games/TopTrumps/arte'
pngs = defaultdict(list)
for pasta in [game / p for p in ('UI', 'Mundo', 'Abertura', 'Fundos', 'VFX')] + [artes / 'Personagens']:
    for arquivo in sorted(pasta.rglob('*')):
        if arquivo.suffix.lower() == '.png':
            pngs[arquivo.stem.casefold()].append(arquivo)

# Centros dos closes em uma miniatura de 306×204, da esquerda para a direita.
# A ordem das expressões varia entre fichas de duas e três colunas.
EXPRESSOES = ('neutro', 'bravo', 'desconfiado', 'surpreso', 'serio', 'rindo')
GRADE_GALA = {
    'Helena': ((224, 276), (39, 101, 161), 25),
    'AMaquina': ((210, 274), (31, 97, 164), 28),
    'Brock': ((228, 278), (36, 95, 151), 24),
    'DavidKronos': ((171, 223, 278), (51, 123), 25),
    'Freddy': ((215, 270), (31, 95, 156), 26),
    'Shuntaro': ((182, 231, 281), (48, 132), 24),
    'Void': ((174, 225, 277), (55, 119), 24),
    'Jack': ((170, 223, 280), (50, 123), 25),
    'Kim': ((222, 278), (37, 103, 170), 25),
    'Lenna': ((176, 227, 278), (54, 124), 24),
    'NexusPhaton': ((178, 228, 281), (47, 122), 24),
    'Nina': ((179, 228, 280), (55, 131), 24),
    'Osvaldo': ((172, 224, 279), (52, 126), 24),
    'PajeYwari': ((180, 229, 280), (61, 133), 24),
}
ORDEM_GALA = {
    'Nina': ('neutro', 'desconfiado', 'bravo', 'serio', 'surpreso', 'rindo'),
}

def salvar(imagem, pasta, nome):
    arquivo = destino / pasta / (nome + '.webp')
    temporario = arquivo.with_suffix('.tmp')
    arquivo.parent.mkdir(parents=True, exist_ok=True)
    try:
        imagem.save(temporario, 'WEBP', quality=82)
        temporario.replace(arquivo)
    finally:
        temporario.unlink(missing_ok=True)

def importar_rival(nome, ficha):
    achados = pngs[(ficha + 'GalaFicha').casefold()]
    if len(achados) != 1:
        print(f'FICHA AUSENTE OU AMBÍGUA: {ficha}')
        falhas.append(nome)
        return
    xs, ys, raio = GRADE_GALA[ficha]
    with Image.open(achados[0]) as fonte:
        imagem = ImageOps.exif_transpose(fonte).convert('RGBA')
    escala = min(imagem.width / 306, imagem.height / 204)
    centros = ((x, y) for y in ys for x in xs)
    for expressao, (x, y) in zip(ORDEM_GALA.get(ficha, EXPRESSOES), centros):
        close = imagem.crop(tuple(round(v * escala) for v in (x-raio, y-raio, x+raio, y+raio)))
        if expressao == 'neutro':
            salvar(close.resize((1024, 1024), Image.Resampling.LANCZOS), 'rivais', nome)
        salvar(circular(close), 'reacoes', f'{nome}_{expressao}')
    print(f'OK rivais/{nome}.webp + 6 reações')

def circular(close):
    figurinha = Image.new('RGBA', (768, 768))
    ImageDraw.Draw(figurinha).ellipse((3, 3, 764, 764), fill='#d4ad55')
    rosto = close.resize((744, 744), Image.Resampling.LANCZOS)
    mascara = Image.new('L', rosto.size)
    ImageDraw.Draw(mascara).ellipse((0, 0, 743, 743), fill=255)
    figurinha.paste(rosto, (12, 12), mascara)
    return figurinha.resize((256, 256), Image.Resampling.LANCZOS)

def importar(pasta, nome, tipo, fontes=(), transparente=False, fonte_exata=None):
    achados = ([fonte_exata] if fonte_exata.is_file() else []) if fonte_exata else next(
        (pngs[f.casefold()] for f in fontes or (nome,) if pngs[f.casefold()]), []
    )
    arquivo = destino / pasta / (nome + '.webp')
    if len(achados) != 1:
        print(f'{"AMBÍGUO" if achados else "FALTA"} {pasta}/{nome}.webp')
        falhas.append(nome)
        return
    try:
        with Image.open(achados[0]) as imagem:
            imagem = ImageOps.exif_transpose(imagem).convert('RGBA')
            w, h = imagem.size
            cantos = [(0, 0), (w-1, 0), (0, h-1), (w-1, h-1)]
            if transparente:
                a = imagem.getchannel('A').point(lambda v: 0 if v <= 16 else v)  # zera o ruído de alpha do gerador
                imagem.putalpha(a)
            if transparente and any(imagem.getpixel(p)[3] != 0 for p in cantos):
                print(f'ALPHA INVÁLIDO {pasta}/{nome}.webp ({achados[0].name})')
                falhas.append(nome)
                return
            medida = h if tipo == 'retrato' else max(w, h)
            escala = {'retrato': 1024, 'fundo': 1920, 'icone': 512}[tipo] / medida
            imagem = imagem.resize((max(1, round(w * escala)), max(1, round(h * escala))), Image.Resampling.LANCZOS)
            if transparente:
                w, h = imagem.size
                for p in [(0, 0), (w-1, 0), (0, h-1), (w-1, h-1)]:
                    imagem.putpixel(p, (0, 0, 0, 0))
            salvar(imagem, pasta, nome)
        print(f'OK {pasta}/{nome}.webp')
    except (OSError, ValueError) as erro:
        print(f'ERRO {pasta}/{nome}.webp: {erro}')
        falhas.append(nome)

falhas = []
for prefixo, poses in {
    'paje': 'oi cartas pensando rindo entediado misterio convite',
    'neoguide': 'acenando apontando explicando comemorando preocupada piscando',
}.items():
    for pose in poses.split():
        importar('poses', f'{prefixo}_{pose}', 'retrato', transparente=True)

for nome in 'cena_varanda cassino_fachada cassino_entrada'.split():
    importar('cenas', nome, 'fundo')
for tamanho, orientacao in [('1080x1920', 'v'), ('1920x1080', 'h')]:
    importar('cenarios', f'bg_saguao_ilusoes_{tamanho}', 'fundo', [f'salao_saguao_{orientacao}'])

for nome, ficha in {
    'kim': 'Kim', 'jack': 'Jack', 'nina': 'Nina', 'thunderbolt': 'Freddy',
    'shuntaro': 'Shuntaro', 'yawanari': 'PajeYwari', 'kronos': 'DavidKronos',
    'nexus_phantasm': 'NexusPhaton', 'voidhunter': 'Void', 'osvaldo': 'Osvaldo',
    'lenna': 'Lenna', 'brock': 'Brock', 'helena': 'Helena', 'maquina': 'AMaquina',
}.items():
    importar_rival(nome, ficha)


importar('ui', 'painel', 'icone', ['painel', 'placa'], transparente=True)
for nome in ('brilho_comum brilho_elite brilho_evento ficha_25_caveira ficha_50_raio '
             'ficha_100_katana ficha_250_machado ficha_500_coroa').split():
    importar('ui', nome, 'icone', transparente=True)
for nome in ('balao_dialogo', 'balao_mesa'):
    if pngs[nome]:
        importar('ui', nome, 'icone', transparente=True)
for pack in 'rua clube neon alta kronos'.split():
    for fase in ['fechado', 'aberto']:
        importar('ui', f'pack_{pack}_{fase}', 'icone', transparente=True)
for nome in ['vfx_vitoria', 'vfx_derrota', 'vfx_jackpot']:
    fonte = game / 'VFX' / 'vfx_vitoria.png' if nome == 'vfx_vitoria' else None
    importar('vfx', nome, 'icone', transparente=True, fonte_exata=fonte)

for nome in ['vitoria', 'derrota', 'aposta_alta']:
    if pngs[nome]:
        importar('reacoes', nome, 'icone', transparente=True)

# Importa o inventário do próprio projeto, sem depender dos arquivos de prompts.
documentos = raiz / 'docs/Games/TopTrumps'
inventario = (documentos / 'ARTE_ESPERADA.md').read_text().split('## Etapa 4', 1)[1].split('## Etapa 7', 1)[0]
for linha in inventario.splitlines():
    if not linha.startswith('|') or (' | ' + chr(96)) not in linha:
        continue
    for nome in linha.split('|')[3].split(chr(96))[1::2]:
        if nome.startswith('sprite_pack_'):
            continue
        if nome == 'slot_simbolo_carta' and not pngs[nome]:
            print('PENDENTE ui/slot_simbolo_carta.webp (reserva: verso da carta)')
        elif nome.startswith('slot_simbolo_'):
            importar('ui', nome, 'icone', transparente=True)
        elif nome.startswith('trofeu_'):
            importar('', nome, 'icone', transparente=True)
        else:
            importar('', nome, 'fundo')

confronto = destino.parent / 'confronto'
poses = set()
for roteiro in sorted((confronto / 'roteiros').glob('roteiro_*.json')):
    def coletar(objeto):
        if isinstance(objeto, dict):
            if objeto.get('pose'):
                poses.add(objeto['pose'])
            for valor in objeto.values():
                coletar(valor)
        elif isinstance(objeto, list):
            for item in objeto:
                coletar(item)
    coletar(json.loads(roteiro.read_text()))
for nome in sorted(poses):
    if not nome.startswith(('paje_', 'neoguide_', 'jogador_')):
        if pngs[nome]:
            importar('poses', nome, 'retrato', transparente=True)
        else:
            print(f'PENDENTE poses/{nome}.webp')
conquistas = json.loads((confronto / 'conteudo/conquistas.json').read_text())
for chave in ['oculta'] + [conquista['id'] for conquista in conquistas]:
    nome = f'conquista_{chave}'
    if pngs[nome]:
        importar('ui', nome, 'icone', transparente=True)
    else:
        print(f'PENDENTE ui/{nome}.webp')

for pack in 'rua clube neon alta kronos'.split():
    nome = f'sprite_pack_{pack}'
    importar('ui', nome, 'fundo', transparente=True, fonte_exata=game / 'UI' / (nome + '.png'))

for numero in range(31, 106):
    fonte = game / 'Retratos' / f'retrato-{numero:03}.png'
    if not fonte.is_file():
        print(f'PENDENTE retrato-{numero:02}.webp')
        continue
    try:
        with Image.open(fonte) as imagem:
            retrato = ImageOps.fit(ImageOps.exif_transpose(imagem).convert('RGBA'), (683, 1024),
                                   method=Image.Resampling.LANCZOS)
            salvar(retrato, '', f'retrato-{numero:02}')
        print(f'OK retrato-{numero:02}.webp')
    except (OSError, ValueError) as erro:
        print(f'ERRO {fonte.name}: {erro}')
        falhas.append(fonte.name)
sys.exit(bool(falhas))
`, raiz], { stdio: 'inherit' })

if (error) throw error
process.exitCode = status ?? 1
