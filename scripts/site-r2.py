"""Tira do pacote do GitHub Pages as mídias pesadas que mudam pouco e serve
pelo R2 (mesmo bucket/Worker das páginas do WEB SHARD, prefixo `site/`).
Isaias, 10/11/2026: o deploy de 356 MB travava no "syncing_files" do Pages.

  site/presskit/illusion-fight-presskit.zip   ← dist/presskit (gerado no build)
  site/preview-privado/paginas/{novo,antigo}/NN.png  ← dist/preview-privado (uma vez)
  site/musica/ldi/luta-NN.mp3                 ← src/pages/games/LDI/batalha/musica

Sobe só o que falta ou mudou (md5 x ETag) e APAGA do dist o que está no R2.
Roda na preparação do deploy, depois do build. Endereço público: WEBSHARD_CDN + '/site/...'
(src/lib/siteCdn.js).

Uso: python scripts/site-r2.py
"""
import hashlib
import re
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib.util
_spec = importlib.util.spec_from_file_location('wr2', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'webshard-r2.py'))
_wr2 = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(_wr2)

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(RAIZ, 'dist')
TIPOS = {'.png': 'image/png', '.zip': 'application/zip', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.ogg': 'audio/ogg',
         '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.avif': 'image/avif', '.wav': 'audio/wav', '.m4a': 'audio/mp4'}
# Mídia com hash do build (vite.config.js aponta essas URLs pro R2): imutável, cache de 1 ano.
IMUTAVEL = 'public, max-age=31536000, immutable'
COM_HASH = re.compile(r'-[A-Za-z0-9_-]{8}\.[a-z0-9]+$')

# (pasta local, prefixo no R2, apagar do dist depois?)
ORIGENS = [
    (os.path.join(DIST, 'presskit'), 'site/presskit', True),
    (os.path.join(DIST, 'preview-privado', 'paginas'), 'site/preview-privado/paginas', True),
    (os.path.join(RAIZ, 'src', 'pages', 'games', 'LDI', 'batalha', 'musica'), 'site/musica/ldi', False),
    (os.path.join(RAIZ, 'src', 'pages', 'games', 'Tamagoshi', 'audio'), 'site/audio/tama', False),
    # 'arquivos': sobe e apaga só as mídias, a pasta fica (o JS e o CSS continuam no Pages)
    (os.path.join(DIST, 'assets'), 'site/assets', 'arquivos'),
]


def md5(p):
    h = hashlib.md5()
    with open(p, 'rb') as f:
        for bloco in iter(lambda: f.read(1 << 20), b''):
            h.update(bloco)
    return h.hexdigest()


def main():
    s3, bucket = _wr2.cliente()
    no_r2 = {}
    for pg in s3.get_paginator('list_objects_v2').paginate(Bucket=bucket, Prefix='site/'):
        for o in pg.get('Contents', []):
            no_r2[o['Key']] = o['ETag'].strip('"')
    subiu = tirou = 0
    for pasta, prefixo, apagar in ORIGENS:
        if not os.path.isdir(pasta):
            continue
        for raiz, _, nomes in os.walk(pasta):
            # dist/assets: só os arquivos com hash do próprio build, na raiz da pasta. As
            # subpastas (images/, arena/) vêm do public/ e são pedidas pelo caminho do site.
            if apagar == 'arquivos' and raiz != pasta:
                continue
            for nome in nomes:
                if apagar == 'arquivos' and not COM_HASH.search(nome):
                    continue
                p = os.path.join(raiz, nome)
                ext = os.path.splitext(nome)[1].lower()
                if ext not in TIPOS:
                    continue
                chave = prefixo + '/' + os.path.relpath(p, pasta).replace(os.sep, '/')
                if no_r2.get(chave) != md5(p):
                    extra = {'ContentType': TIPOS[ext]}
                    if apagar == 'arquivos':
                        extra['CacheControl'] = IMUTAVEL
                    s3.upload_file(p, bucket, chave, ExtraArgs=extra)
                    subiu += 1
                tirou += os.path.getsize(p) if apagar else 0
                if apagar == 'arquivos' and ext != '.zip':
                    os.remove(p)
        if apagar is True:
            shutil.rmtree(pasta)
    print(f'[site-r2] {subiu} arquivo(s) enviado(s) ao R2; {tirou / 1048576:.0f} MB fora do pacote')


if __name__ == '__main__':
    main()
