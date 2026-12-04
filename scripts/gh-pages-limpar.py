#!/usr/bin/env python3
"""Limpa o lixo do gh-pages: arquivos de assets/ de builds antigos que nada mais usa.

Cada build gera nomes novos (hash) e o deploy não apaga os velhos (pra não quebrar quem
está com a página aberta). Sem limpeza o site passou de 1 GB (limite do GitHub Pages).

Regra: um arquivo de assets/ FICA se for alcançável a partir de
  - qualquer arquivo fora de assets/ (todas as páginas, json, sw etc. publicados), ou
  - a entrada (index-*.js) dos últimos N deploys (quem ainda está com a aba aberta);
seguindo as referências dentro de js/css/html/json (import dinâmico, url(), etc.).
O .map de um .js que fica, fica também. O resto sai.

Uso (dentro do worktree do gh-pages, depois do rsync do dist e antes do git add):
  python3 ../scripts/gh-pages-limpar.py            # só mostra o que sairia
  python3 ../scripts/gh-pages-limpar.py --apagar   # apaga
"""
import os, re, subprocess, sys

RAIZ = os.getcwd()
ASSETS = os.path.join(RAIZ, 'assets')
MANTER_DEPLOYS = 3
TEXTO = ('.js', '.mjs', '.css', '.html', '.json', '.webmanifest', '.txt', '.xml', '.svg')

if not os.path.isfile(os.path.join(RAIZ, 'CNAME')) or not os.path.isdir(ASSETS):
    sys.exit('rode dentro do worktree do gh-pages (precisa de CNAME e assets/)')

nomes = {}
for base, _, arqs in os.walk(ASSETS):
    for a in arqs:
        p = os.path.join(base, a)
        nomes[os.path.relpath(p, ASSETS)] = p
basenomes = {}
for rel in nomes:
    basenomes.setdefault(os.path.basename(rel), []).append(rel)

padrao = re.compile(r'[A-Za-z0-9_.@~-]+\.(?:js|mjs|css|webp|png|jpe?g|gif|svg|glb|gltf|mp3|ogg|wav|m4a|mp4|webm|woff2?|ttf|otf|json|wasm|bin|ktx2|hdr|avif)')

def refs(caminho):
    try:
        with open(caminho, 'r', encoding='utf-8', errors='ignore') as f:
            txt = f.read()
    except OSError:
        return set()
    achados = set()
    for m in padrao.findall(txt):
        for rel in basenomes.get(m, ()):
            achados.add(rel)
    return achados

vivos, fila = set(), []
def marcar(rels):
    for r in rels:
        if r not in vivos:
            vivos.add(r); fila.append(r)

# raízes 1: tudo que está fora de assets/
for base, dirs, arqs in os.walk(RAIZ):
    dirs[:] = [d for d in dirs if d not in ('.git', 'assets')]
    for a in arqs:
        if a.endswith(TEXTO):
            marcar(refs(os.path.join(base, a)))

# raízes 2: entradas dos últimos deploys (abas ainda abertas)
try:
    log = subprocess.run(['git', 'log', f'-{MANTER_DEPLOYS}', '--format=%H', '--', 'index.html'],
                         capture_output=True, text=True, check=True).stdout.split()
    for c in log:
        html = subprocess.run(['git', 'show', f'{c}:index.html'], capture_output=True, text=True).stdout
        for m in padrao.findall(html):
            marcar(basenomes.get(m, ()))
except subprocess.CalledProcessError as e:
    sys.exit(f'git falhou: {e}')

while fila:
    rel = fila.pop()
    if rel.endswith(TEXTO):
        marcar(refs(nomes[rel]))

for rel in list(vivos):
    if rel + '.map' in nomes:
        vivos.add(rel + '.map')

mortos = sorted(set(nomes) - vivos)
tam = lambda rs: sum(os.path.getsize(nomes[r]) for r in rs) / 1048576
print(f'assets/: {len(nomes)} arquivos, {tam(nomes):.0f} MB')
print(f'ficam:   {len(vivos)} arquivos, {tam(vivos):.0f} MB')
print(f'saem:    {len(mortos)} arquivos, {tam(mortos):.0f} MB')
if '--apagar' in sys.argv:
    for r in mortos:
        os.remove(nomes[r])
    print('apagados.')
elif '--lista' in sys.argv:
    print('\n'.join(mortos))
