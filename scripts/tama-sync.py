"""Sincroniza o conteúdo do LDI Tama da Unity (fonte única) para o site.

Fonte: JOGOS/Unity/LDI-Tama/Assets/LDI/Tama/Resources (só leitura; o C# também só é lido).
  1. valida (JSON válido, ids únicos, nada de Glifos/Consoles/Nintendo/SDK);
  2. PNG -> WebP (alpha preservado e conferido) numa pasta de staging FORA do git;
  3. manifesto md5 (src/pages/games/Tamagoshi/conteudo/manifesto.json);
  4. copia JSON de dados e i18n (filtrado: sem tama.unity.*, tama.qa.*, dicas com glifo
     de botão do Switch) para src/pages/games/Tamagoshi/conteudo/;
  5. extrai do C# (regex, só leitura) empregos, contas, tetos, loja premium, conquistas
     e regras do assistente para conteudo/compartilhado/*.json;
  6. gera a lista "a subir" ao R2 (arte e novos efeitos sonoros do Tama).
     --subir chama o R2 de verdade.

Uso (baixa prioridade):  nice -n 19 python3 scripts/tama-sync.py [--aplicar] [--subir] [--fonte DIR]
  sem flags     dry-run: só relata o que mudaria, não grava nada
  --aplicar     converte, grava conteudo/ e o manifesto, escreve a lista "a subir"
  --subir       (implica --aplicar) envia ao R2 só o que mudou (md5 x ETag), via credenciais
                do scripts/site-r2.py (.env.local R2_*). Nunca apaga nada do R2.
Depois de aplicar: bump de TAMA_VERSION e SITE_VERSION (fluxo do DEPLOY.md continua manual).
"""
import argparse
import hashlib
import importlib.util
import json
import os
import re
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTE_PADRAO = '/mnt/windows/Users/isaia/Downloads/BRANDS/Lutas de Ilusão/JOGOS/Unity/LDI-Tama/Assets/LDI/Tama/Resources'
DESTINO = os.path.join(RAIZ, 'src', 'pages', 'games', 'Tamagoshi', 'conteudo')
STAGING = os.path.join(os.path.expanduser('~'), '.cache', 'tama-sync', 'art')
PREFIXO_R2 = 'site/tama/art/'
PREFIXO_AUDIO_R2 = 'site/audio/tama/'
EFEITOS_WEB = {
    'UI': ('mensagem',),
    'Jogo': ('bauAbrir', 'cavar', 'cheirar', 'coracaoPop', 'estouroBrilho', 'foto', 'movelBalanca', 'poca'),
}
EXCLUIR_ART = {'Glifos'}  # botões do Switch: nunca vão pro web
PROIBIDO = re.compile(r'consoles?|nintendo|\bsdk\b', re.I)
GLIFO = re.compile(r'(?:^|[\s|])(?:LS|RS|L|R|ZL|ZR|A|B|X|Y|D-?pad|DPad|\+|-):\S', re.I)
IDIOMAS = ['pt', 'en', 'es', 'ja', 'ko', 'zh-Hans', 'zh-Hant']


def md5(p):
    h = hashlib.md5()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def ler_json(p):
    with open(p, encoding='utf-8-sig') as f:
        return json.load(f)


def gravar_json(p, obj, aplicar):
    texto = json.dumps(obj, ensure_ascii=False, indent=1, sort_keys=False) + '\n'
    antigo = open(p, encoding='utf-8').read() if os.path.isfile(p) else None
    mudou = antigo != texto
    if aplicar and mudou:
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'w', encoding='utf-8', newline='\n') as f:
            f.write(texto)
    return mudou


# ---------------------------------------------------------------- extração do C#
def ler_cs(fonte, rel):
    p = os.path.join(os.path.dirname(fonte), 'Scripts', rel)
    with open(p, encoding='utf-8-sig') as f:
        return f.read()


def pegar(rx, texto, nome, grupo=1, flags=0):
    m = re.search(rx, texto, flags)
    if not m:
        raise SystemExit(f'[tama-sync] ERRO: não achei "{nome}" no C# (o código mudou? ajustar a extração).')
    return m.group(grupo)


def extrair_compartilhado(fonte):
    eco = ler_cs(fonte, 'Core/TamaEconomiaTrabalho.cs')
    reg = ler_cs(fonte, 'UI/Empregos/EmpregosRegistro.cs')
    jogo = ler_cs(fonte, 'Core/TamaJogo.cs')
    conq = ler_cs(fonte, 'Core/TamaJogo.ConquistasTrabalho.cs')
    ass = ler_cs(fonte, 'Core/TamaJogo.Assistente.cs')

    bloco_ids = pegar(r'TodosIds\s*=\s*\{(.*?)\}', reg, 'TodosIds', flags=re.S)
    emp_ids = re.findall(r'"(\w+)"', bloco_ids)
    mesada = int(pegar(r'MesadaDiaria\s*=\s*(\d+)', eco, 'MesadaDiaria'))
    hist = int(pegar(r'LimiteHistorico\s*=\s*(\d+)', eco, 'LimiteHistorico'))
    efeito_h = int(pegar(r'EfeitoMs\s*=\s*(\d+)\s*\*\s*60', eco, 'EfeitoMs'))
    pag1 = int(pegar(r'\(primeira \? (\d+) : \d+\)', jogo, 'pagamento 1ª'))
    pag2 = int(pegar(r'\(primeira \? \d+ : (\d+)\)', jogo, 'pagamento extra'))
    bon1 = float(pegar(r'\(primeira \? (\.\d+) : \.\d+\)', jogo, 'bônus 1ª'))
    bon2 = float(pegar(r'\(primeira \? \.\d+ : (\.\d+)\)', jogo, 'bônus extra'))

    trabalho = {
        'esquema': 7,
        'empregos': emp_ids,
        'rotacao': 'semanal: cada dia sorteia entre os não usados; ao usar os 7, zera a máscara',
        'mesadaDiaria': mesada,
        'pagamento': {'primeiraSessao': pag1, 'sessaoExtra': pag2,
                      'bonusPrimeira': bon1, 'bonusExtra': bon2, 'desempenhoMax': 100,
                      'arredondamento': 'RoundJs (Math.round do JS)'},
        'limiteHistorico': hist,
    }

    bloco_contas = pegar(r'Contas\s*=(.*?)\}\);', eco, 'Contas', flags=re.S)
    contas = [{'id': a, 'dia': int(b), 'valor': int(c)}
              for a, b, c in re.findall(r'\("(\w+)",\s*(\d+),\s*(\d+)\)', bloco_contas)]

    bloco_cat = pegar(r'Catalogo\s*=(.*?)\}\);', eco, 'Catalogo premium', flags=re.S)
    itens = [{'id': a, 'icone': b, 'tipo': c.lower(), 'preco': int(d), **({'slot': e} if e else {})}
             for a, b, c, d, e in re.findall(
                 r'new ItemPremium\("(\w+)",\s*"(\w+)",\s*TipoPremium\.(\w+),\s*(\d+)(?:,\s*"(\w+)")?\)', bloco_cat)]
    premium = {'esquema': 7, 'moeda': 'trabalho', 'duracaoEfeitoHoras': efeito_h, 'itens': itens,
               'precoAcessorioPorPet': True}

    buffs = {}
    bloco_buff = pegar(r'DuracaoMaxBuff\(string tipo\)\s*=>\s*tipo switch\s*\{(.*?)\};', jogo, 'DuracaoMaxBuff', flags=re.S)
    for chaves, valor in re.findall(r'((?:"\w+"(?:\s*or\s*)?)+)\s*=>\s*(\d+)', bloco_buff):
        for k in re.findall(r'"(\w+)"', chaves):
            buffs[k] = int(valor)

    tetos = {
        'esquema': 7,
        'acoesPagasPorDia': int(pegar(r'paga && pagas < (\d+)', jogo, 'acoesPagas teto')),
        'acaoPagaMoedasPorDegrau': int(pegar(r'\(pagas \+ 1\) \* (\d+) \* moedasMult', jogo, 'degrau acao paga')),
        'minigameMoedasPorDia': int(pegar(r'LimiteMoedasMinigames\s*=\s*(\d+)', jogo, 'LimiteMoedasMinigames')),
        'passeiosPremiadosPorDia': int(pegar(r'LimitePasseios\s*=>\s*S\.upgrades\.Contains\("\w+"\)\s*\?\s*\d+\s*:\s*(\d+)', jogo, 'LimitePasseios')),
        'passeiosPremiadosComAltar': int(pegar(r'LimitePasseios\s*=>\s*S\.upgrades\.Contains\("\w+"\)\s*\?\s*(\d+)', jogo, 'LimitePasseios altar')),
        'moedasPasseio': int(pegar(r'MoedasPasseio\s*=\s*(\d+)', jogo, 'MoedasPasseio')),
        'figurinhasPasseioMax': int(pegar(r'LimiteFigurinhasPasseio\s*=\s*(\d+)', ler_cs(fonte, 'Core/TamaJogo.Album.cs'), 'LimiteFigurinhasPasseio')),
        'buffsPremium75minPorUnidade': buffs,
    }

    feitos = re.findall(r'"(\w+)"', pegar(r'FeitosEmprego\s*=\s*\{(.*?)\};', conq, 'FeitosEmprego', flags=re.S))
    lista = []
    for n, premio in re.findall(r'Feito\((\d+),\s*(\d+)\)', conq):
        lista.append({'id': f't_{int(n):02d}', 'premio': int(premio), 'meta': 1, 'feito': feitos[int(n) - 1]})
    for n, premio, meta in re.findall(r'new DefConquistaTrabalho\((\d+),\s*(\d+),\s*(\d+),', conq):
        lista.append({'id': f't_{int(n):02d}', 'premio': int(premio), 'meta': int(meta)})
    lista.sort(key=lambda c: c['id'])
    conquistas = {'esquema': 7, 'moeda': 'trabalho', 'feitosEmprego': feitos, 'conquistas': lista}

    prioridades = {}
    for tipo, prio in re.findall(r'Tarefa\("([\w.]+)",\s*(\d+)', ass):
        prioridades[tipo] = int(prio)
    prioridades['cuidar'] = int(pegar(r'Tarefa\("cuidar\."\s*\+[^,]+,\s*(\d+)', ass, 'prioridade cuidar'))
    p_emp = int(pegar(r'Tarefa\(EmpregoDoDia == null \? "empregoEscolher" : "emprego",\s*(\d+)', ass, 'prioridade emprego'))
    prioridades['emprego'] = prioridades['empregoEscolher'] = p_emp
    barras = [{'id': i, 'campo': c, 'limite': int(l)} for i, c, l in
              re.findall(r'\("(\w+)",\s*p\.(\w+),\s*(\d+)f\)', ass)]
    assistente = {
        'esquema': 7,
        'urgenteSePrioridadeMenorQue': int(pegar(r'urgente\s*=\s*prioridade\s*<\s*(\d+)', ass, 'urgente')),
        'prioridades': prioridades,
        'barrasCuidado': barras,
        'intervaloEntreSugestoesMs': int(pegar(r'intervalo >= (\d+)', ass, 'intervalo sugestao')),
        'premiumProximoSeFaltaAte': int(pegar(r'premium\.Preco - SaldoTrabalho <= (\d+)', ass, 'premium proximo')),
        'conquistaProximaFracao': '3/5',
        'maxTarefas': int(pegar(r'OQueFazerAgora\(int max = (\d+)\)', ass, 'max tarefas')),
    }
    return {'trabalho': trabalho, 'contas': {'esquema': 7, 'contas': contas}, 'premium': premium,
            'tetos': tetos, 'conquistas': conquistas, 'assistente': assistente,
            'esconderijos': extrair_esconde(fonte)}


def extrair_esconde(fonte):
    """Esconde-esconde: pontos por cômodo (CenaComodo.PontosFixos + layout da sala) e regras (TamaJogo/ModoEsconde)."""
    cena = ler_cs(fonte, 'UI/CenaComodo.cs')
    jogo = ler_cs(fonte, 'Core/TamaJogo.cs')
    modo = ler_cs(fonte, 'UI/ModoEsconde.cs')
    bloco = pegar(r'PontosFixos\s*=\s*new[^{]*\{(.*?)\n        \};', cena, 'PontosFixos', flags=re.S)
    comodos = {}
    for nome, corpo in re.findall(r'\["(\w+)"\]\s*=\s*new\[\]\s*\{(.*?)\}\s*,', bloco, re.S):
        pts = []
        for m in re.finditer(r'new PontoFixo\("([\w-]+)",\s*([\d.]+)f,\s*([\d.]+)f,\s*([\d.]+)f,\s*([\d.]+)f,\s*([\d.]+)f,\s*([\d.]+)f,\s*LadoEsconde\.(\w+)', corpo):
            i, x, y, w, h, ex, ey, lado = m.groups()
            pts.append({'id': i, 'x': float(x), 'y': float(y), 'w': float(w), 'h': float(h),
                        'px': float(x), 'py': float(y), 'ex': float(ex), 'ey': float(ey), 'lado': lado.lower()})
        comodos[nome] = pts
    # sala: móveis do layout-sala.json com esconderijo ativo (centro = base + (0,5-ancora.y)*altura)
    sala = []
    lay_path = os.path.join(DESTINO, 'dados', 'layout-sala.json')
    if os.path.exists(lay_path):
        for s_ in ler_json(lay_path)['slots']:
            e = s_.get('esconderijo') or {}
            if not e.get('ativo'): continue
            esc, pos, anc = s_['escala'], s_['posicao'], s_['ancora']
            sala.append({'id': s_['id'], 'x': pos['x'], 'y': round(pos['y'] + (0.5 - anc['y']) * esc['y'], 6),
                         'w': esc['x'], 'h': esc['y'], 'px': pos['x'], 'py': pos['y'], 'ex': e['posicao']['x'], 'ey': e['posicao']['y'], 'lado': 'dentro'})
    comodos = {'sala': sala, **comodos}
    ordem = re.findall(r'"(\w+)"', pegar(r'OrdemComodos\s*=\s*[^{]*\{([^}]*)\}', jogo, 'OrdemComodos'))
    regras = {
        'tempoForaMin': int(pegar(r'TempoForaMissaoMs\s*=\s*(\d+)\s*\*\s*MinutoMs', jogo, 'tempoFora')),
        'expiracaoHoras': int(pegar(r'ExpiracaoMissaoRetornoMs\s*=\s*(\d+)\s*\*\s*60', jogo, 'expiracao')),
        'moedas': int(pegar(r'RoundJs\((\d+)\s*\*\s*moedasMult\)[^;]*;\s*var \(bonus, subiu\) = EvoluirVinculo\(pet,\s*\d+', jogo, 'moedas missao')),
        'xp': int(pegar(r'EvoluirVinculo\(pet,\s*(\d+),\s*xm\);\s*pet\.diversao', jogo, 'xp missao')),
        'diversao': int(pegar(r'pet\.diversao = Clamp\(pet\.diversao \+ (\d+)f\)', jogo, 'diversao missao')),
        'porDia': int(pegar(r'missoesRetornoHoje >= (\d+)', jogo, 'porDia')),
        'quenteDistancia': float(pegar(r'Vector2\.Distance\(foco\.posNormalizada, alvo\.posNormalizada\) <= ([\d.]+)f', modo, 'quente')),
        'cooldownDicaSeg': float(pegar(r'_proxDica = t \+ ([\d.]+)f', modo, 'cooldown dica')),
        'dicasParaRevelarComodo': int(pegar(r'_dicasComodoErrado >= (\d+)', modo, 'dicas revela')),
        'saidaAposAcharSeg': float(pegar(r'_sairEm = Time\.unscaledTime \+ ([\d.]+)f', modo, 'saida')),
    }
    return {'esquema': 7, 'comodos': ordem, 'regras': regras, 'pontos': comodos}


def validar_compartilhado(c):
    erros = []
    if len(c['trabalho']['empregos']) != 7: erros.append('esperava 7 empregos')
    if len(c['contas']['contas']) != 5: erros.append('esperava 5 contas')
    if [x['valor'] for x in c['contas']['contas']] != [16, 12, 10, 8, 6]: erros.append('valores das contas diferem do plano')
    ids = [x['id'] for x in c['conquistas']['conquistas']]
    if len(ids) != 20 or len(set(ids)) != 20: erros.append(f'esperava 20 conquistas únicas, achei {len(ids)}')
    if len(c['premium']['itens']) != 6: erros.append('esperava 6 itens premium')
    if not c['assistente']['prioridades']: erros.append('assistente sem prioridades')
    return erros


# ---------------------------------------------------------------- arte
def listar_arte(fonte):
    base = os.path.join(fonte, 'Art')
    out = []
    for raiz, dirs, nomes in os.walk(base):
        rel_dir = os.path.relpath(raiz, base)
        if rel_dir.split(os.sep)[0] in EXCLUIR_ART:
            dirs[:] = []
            continue
        for n in sorted(nomes):
            if n.lower().endswith('.png'):
                p = os.path.join(raiz, n)
                rel = os.path.relpath(p, base).replace(os.sep, '/')
                out.append((rel, p))
    return sorted(out)


def converter(origem, destino):
    from PIL import Image
    im = Image.open(origem)
    tem_alpha = im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info)
    im = im.convert('RGBA' if tem_alpha else 'RGB')
    opaco = (not tem_alpha) or im.getchannel('A').getextrema() == (255, 255)
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    if opaco:
        im.convert('RGB').save(destino, 'WEBP', quality=92, method=4)
    else:
        im.save(destino, 'WEBP', lossless=True, method=4, exact=True)
        a = Image.open(destino).convert('RGBA').getchannel('A')
        if a.tobytes() != im.getchannel('A').tobytes():
            raise SystemExit(f'[tama-sync] ERRO: alpha perdido em {origem}')
    return not opaco


# ---------------------------------------------------------------- i18n
def filtrar_i18n(d):
    def anda(x, caminho):
        if isinstance(x, dict):
            novo = {}
            for k, v in x.items():
                cam = f'{caminho}.{k}' if caminho else k
                if cam in ('tama.unity', 'tama.qa'):
                    continue
                r = anda(v, cam)
                if r is not None:
                    novo[k] = r
            return novo
        if isinstance(x, str) and GLIFO.search(x) and '|' in x or (isinstance(x, str) and re.match(r'^(?:LS|A|B|X|Y|L|R|ZL|ZR):', x)):
            return None
        return x
    return anda({'tama': d.get('tama', {})}, '')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--fonte', default=FONTE_PADRAO)
    ap.add_argument('--aplicar', action='store_true')
    ap.add_argument('--subir', action='store_true')
    a = ap.parse_args()
    aplicar = a.aplicar or a.subir
    fonte = a.fonte
    if not os.path.isdir(fonte):
        raise SystemExit(f'[tama-sync] fonte não existe: {fonte}')
    try:
        os.nice(19)
    except OSError:
        pass
    print(f'[tama-sync] modo: {"APLICAR" if aplicar else "dry-run"}; fonte: {fonte}')
    audio = {}
    for pasta, efeitos in EFEITOS_WEB.items():
        for efeito in efeitos:
            for variante in range(1, 5):
                chave = f'{pasta}/{efeito}_{variante}.ogg'
                origem = os.path.join(fonte, 'Audio', chave)
                if not os.path.isfile(origem):
                    raise SystemExit(f'[tama-sync] ERRO: efeito sonoro ausente: {origem}')
                audio[chave] = origem
    mudancas = 0

    # 1) validação de pastas proibidas
    for raiz, dirs, _ in os.walk(fonte):
        for d in dirs:
            if PROIBIDO.search(d):
                raise SystemExit(f'[tama-sync] ERRO: pasta proibida na fonte: {os.path.join(raiz, d)}')

    # 2) dados JSON da Unity
    base_dados = os.path.join(fonte, 'Data')
    for raiz, _, nomes in os.walk(base_dados):
        for n in sorted(nomes):
            if n.endswith('.json'):
                p = os.path.join(raiz, n)
                rel = os.path.relpath(p, base_dados).replace(os.sep, '/')
                try:
                    obj = ler_json(p)
                except ValueError as e:
                    raise SystemExit(f'[tama-sync] ERRO: JSON inválido {p}: {e}')
                if gravar_json(os.path.join(DESTINO, 'dados', rel), obj, aplicar):
                    mudancas += 1
                    print(f'  dados/{rel}: {"gravado" if aplicar else "mudaria"}')

    # 3) i18n filtrado
    base_i18n = os.path.join(fonte, 'i18n')
    chaves_ref = None
    for idioma in IDIOMAS:
        p = os.path.join(base_i18n, f'{idioma}.json')
        if not os.path.isfile(p):
            print(f'  AVISO: falta {idioma}.json')
            continue
        d = filtrar_i18n(ler_json(p))
        def folhas(x, c=''):
            if isinstance(x, dict):
                for k, v in x.items():
                    yield from folhas(v, f'{c}.{k}' if c else k)
            else:
                yield c
        ks = set(folhas(d))
        if idioma == 'pt':
            chaves_ref = ks
        elif chaves_ref is not None and ks != chaves_ref:
            print(f'  AVISO: {idioma}.json difere do pt em {len(ks ^ chaves_ref)} chave(s)')
        if gravar_json(os.path.join(DESTINO, 'i18n', f'{idioma}.json'), d, aplicar):
            mudancas += 1
            print(f'  i18n/{idioma}.json: {"gravado" if aplicar else "mudaria"} ({len(ks)} chaves)')
        pf = os.path.join(base_i18n, f'falas-{idioma}.json')
        if os.path.isfile(pf):
            if gravar_json(os.path.join(DESTINO, 'i18n', f'falas-{idioma}.json'), ler_json(pf), aplicar):
                mudancas += 1
                print(f'  i18n/falas-{idioma}.json: {"gravado" if aplicar else "mudaria"}')

    # 4) extração do C#
    comp = extrair_compartilhado(fonte)
    erros = validar_compartilhado(comp)
    if erros:
        raise SystemExit('[tama-sync] ERRO na extração do C#: ' + '; '.join(erros))
    for nome, obj in comp.items():
        if gravar_json(os.path.join(DESTINO, 'compartilhado', f'{nome}.json'), obj, aplicar):
            mudancas += 1
            print(f'  compartilhado/{nome}.json: {"gravado" if aplicar else "mudaria"}')

    # 5) arte -> WebP + manifesto
    antigo = {}
    pm = os.path.join(DESTINO, 'manifesto.json')
    if os.path.isfile(pm):
        antigo = ler_json(pm).get('arquivos', {})
    arquivos, converter_lista = {}, []
    for rel, p in listar_arte(fonte):
        chave = rel[:-4] + '.webp'
        origem_md5 = md5(p)
        ant = antigo.get(chave)
        stag = os.path.join(STAGING, chave)
        if ant and ant.get('origem') == origem_md5 and os.path.isfile(stag):
            arquivos[chave] = ant
        else:
            converter_lista.append((chave, p, origem_md5, stag))
    print(f'  arte: {len(arquivos) + len(converter_lista)} PNG(s) (sem Glifos); {len(converter_lista)} a converter')
    for chave, p, origem_md5, stag in converter_lista:
        if aplicar:
            alpha = converter(p, stag)
            arquivos[chave] = {'md5': md5(stag), 'bytes': os.path.getsize(stag), 'origem': origem_md5, 'alpha': alpha}
        else:
            arquivos[chave] = {'md5': None, 'bytes': 0, 'origem': origem_md5, 'alpha': None}
    manifesto = {'versao': hashlib.md5(json.dumps({k: v['origem'] for k, v in sorted(arquivos.items())}).encode()).hexdigest()[:12],
                 'prefixoR2': PREFIXO_R2, 'arquivos': dict(sorted(arquivos.items()))}
    if aplicar:
        if gravar_json(pm, manifesto, True):
            mudancas += 1
        print(f'  manifesto.json: {len(arquivos)} arquivo(s), versão {manifesto["versao"]}')
    elif converter_lista:
        mudancas += 1

    # 6) lista "a subir"
    a_subir = [k for k, v in arquivos.items() if not antigo.get(k) or antigo[k].get('md5') != v['md5'] or not antigo[k].get('subido')]
    # "subido" é marcado no manifesto só depois de --subir com sucesso
    print(f'  a subir ao R2: {len(a_subir)} arquivo(s) (prefixo {PREFIXO_R2})')
    print(f'  áudio Unity a conferir no R2: {len(audio)} efeito(s) (prefixo {PREFIXO_AUDIO_R2})')
    if aplicar:
        os.makedirs(os.path.dirname(STAGING), exist_ok=True)
        with open(os.path.join(os.path.dirname(STAGING), 'a-subir.txt'), 'w') as f:
            chaves = [PREFIXO_R2 + chave for chave in a_subir]
            chaves.extend(PREFIXO_AUDIO_R2 + chave for chave in audio)
            f.write('\n'.join(chaves) + '\n')

    if a.subir:
        subir(arquivos, pm, manifesto, audio)
    elif not aplicar:
        print('[tama-sync] dry-run: nada gravado. Use --aplicar para gravar e --subir para enviar ao R2.')
    if aplicar:
        print('[tama-sync] LEMBRETE: bump de TAMA_VERSION e SITE_VERSION (src/config/version.js) e SITE_MAP.md.')
    print(f'[tama-sync] {mudancas} item(ns) com mudança.')


def subir(arquivos, pm, manifesto, audio):
    """Envia ao R2 só o que mudou. Reaproveita cliente()/credenciais de webshard-r2.py (a mesma do site-r2.py)."""
    spec = importlib.util.spec_from_file_location('wr2', os.path.join(RAIZ, 'scripts', 'webshard-r2.py'))
    wr2 = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(wr2)
    s3, bucket = wr2.cliente()
    def listar_etags(prefixo):
        return {
            obj['Key']: obj['ETag'].strip('"')
            for pagina in s3.get_paginator('list_objects_v2').paginate(Bucket=bucket, Prefix=prefixo)
            for obj in pagina.get('Contents', [])
        }

    no_r2 = listar_etags(PREFIXO_R2)
    enviados = 0
    for chave, info in arquivos.items():
        alvo = PREFIXO_R2 + chave
        if no_r2.get(alvo) != info['md5']:
            s3.upload_file(os.path.join(STAGING, chave), bucket, alvo,
                           ExtraArgs={'ContentType': 'image/webp', 'CacheControl': 'public, max-age=31536000'})
            enviados += 1
        info['subido'] = True
    with open(pm, 'w', encoding='utf-8', newline='\n') as f:
        f.write(json.dumps(manifesto, ensure_ascii=False, indent=1) + '\n')
    print(f'[tama-sync] {enviados} arquivo(s) enviado(s) ao R2 ({len(arquivos) - enviados} já estavam).')
    audio_no_r2 = listar_etags(PREFIXO_AUDIO_R2)
    enviados_audio = 0
    for chave, origem in audio.items():
        alvo = PREFIXO_AUDIO_R2 + chave
        if audio_no_r2.get(alvo) != md5(origem):
            s3.upload_file(origem, bucket, alvo,
                           ExtraArgs={'ContentType': 'audio/ogg', 'CacheControl': 'public, max-age=86400'})
            enviados_audio += 1
    print(f'[tama-sync] {enviados_audio} efeito(s) enviado(s) ao R2 ({len(audio) - enviados_audio} já estavam).')


if __name__ == '__main__':
    main()
