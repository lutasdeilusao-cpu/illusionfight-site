# Gera o e-mail de imprensa (HTML para disparo, prévia local e texto puro) nos 7 idiomas.
# Uso: python3 -I gerar.py   (rode a partir desta pasta: fonte/)
import html, os, sys
from urllib.parse import quote
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from textos import T, MAILTO, SITE, TRAILER

# Onde as imagens vão ficar públicas. Troque se hospedar em outro lugar (ex.: biblioteca de imagens do Brevo).
IMG_BASE = "https://illusionfight.com/imprensa/ldi-tama/"
PRESSKIT = "[LINK_DO_PRESS_KIT]"
UNSUB = "{{ unsubscribe }}"          # marcador de descadastro do Brevo
MIRROR = "{{ mirror }}"              # marcador do Brevo para \"ver no navegador\"
VER = {"pt": "Ver no navegador", "en": "View in browser", "es": "Ver en el navegador", "fr": "Voir dans le navigateur", "ja": "ブラウザで表示", "ko": "브라우저에서 보기", "zh": "在浏览器中查看"}
ENDERECO = "[ENDEREÇO POSTAL DO REMETENTE]"

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREFIXO = {"pt": "/pt", "es": "/es"}   # o portal tem pt, en (raiz) e es
FONTES = {
    "ja": "'Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic','Meiryo',Arial,sans-serif",
    "ko": "'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',Arial,sans-serif",
    "zh": "'PingFang SC','Microsoft YaHei','Noto Sans SC',Arial,sans-serif",
}
JOBS = ["entregador", "garcom", "diarista", "servente", "lavajato", "repositor", "panfleteiro"]

BG, CARD, PANEL = "#07080f", "#111322", "#181b30"
TXT, MUTED, DIM = "#e8e9f3", "#a9adc8", "#767a99"
GOLD, PINK, CYAN, PURPLE = "#ffc24a", "#ff6fae", "#35d6ff", "#9b5cff"

e = lambda s: html.escape(s, quote=True)


def utm(url, l, content):
    sep = "&" if "?" in url else "?"
    return f"{url}{sep}utm_source=imprensa&utm_medium=email&utm_campaign=ldi-tama-2027&utm_content={l}-{content}"


def botao(texto, href, bg, cor, borda=None):
    borda = borda or bg
    return (f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;">'
            f'<tr><td align="center" bgcolor="{bg}" style="border-radius:8px;border:2px solid {borda};">'
            f'<a href="{e(href)}" target="_blank" style="display:inline-block;padding:14px 26px;font-size:16px;font-weight:bold;'
            f'color:{cor};text-decoration:none;border-radius:8px;">{e(texto)}</a></td></tr></table>')


def gerar(l, t, img):
    fonte = FONTES.get(l, "Arial,Helvetica,sans-serif")
    pref = PREFIXO.get(l, "")
    portal_url = utm(f"{SITE}{pref}/", l, "portal")
    tama_url = utm(f"{SITE}{pref}/games/consoles/ldi-tama", l, "tama")
    trailer_url = TRAILER
    mail_code = f"mailto:{MAILTO}?subject={quote(t['code_subject'])}"
    mail_vip = f"mailto:{MAILTO}?subject={quote(t['vip_subject'])}"
    creators_url = utm(f"{SITE}{pref}/creators", l, "vip")
    P = lambda s, cor=TXT, size=16: f'<p style="margin:0 0 16px 0;font-size:{size}px;line-height:1.6;color:{cor};">{e(s)}</p>'
    H2 = lambda s, cor=GOLD: f'<h2 style="margin:0 0 12px 0;font-size:22px;line-height:1.3;color:{cor};font-weight:bold;">{e(s)}</h2>'
    pad = 'style="padding:0 32px;"'

    numeros = "".join(
        f'<td width="20%" align="center" valign="top" style="padding:14px 2px;">'
        f'<div style="font-size:28px;line-height:1;font-weight:bold;color:{GOLD};">{e(n)}</div>'
        f'<div style="font-size:12px;line-height:1.3;color:{MUTED};padding-top:6px;">{e(r)}</div></td>'
        for n, r in t["numbers"])
    empregos = "".join(
        f'<td align="center" width="14%" style="padding:4px;"><img src="{img}tama-emprego-{j}.jpg" width="56" height="56" alt="{e(a)}" '
        f'style="display:block;width:56px;max-width:100%;height:auto;border:0;border-radius:12px;"></td>'
        for j, a in zip(JOBS, t["jobs_alt"]))
    personagens = "".join(
        f'<td width="33%" align="center" valign="top" style="padding:0 6px;">'
        f'<img src="{img}ldi-{p}.jpg" width="168" alt="{e(nome)}" style="display:block;width:100%;max-width:168px;height:auto;border:0;border-radius:10px;">'
        f'<div style="font-size:14px;font-weight:bold;color:{TXT};padding-top:8px;">{e(nome)}</div></td>'
        for p, nome in zip(["kim", "jack", "nina"], t["chars"]))
    itens = "".join(
        f'<tr><td valign="top" style="padding:0 10px 10px 0;color:{CYAN};font-size:16px;line-height:1.5;">&#9656;</td>'
        f'<td style="padding:0 0 10px 0;font-size:15px;line-height:1.5;color:{TXT};"><strong style="color:#ffffff;">{e(n)}</strong>{'：' if l in ('ja', 'zh') else ': '}{e(d)}</td></tr>'
        for n, d in t["portal_items"])
    vip_itens = "".join(
        f'<tr><td valign="top" style="padding:0 10px 9px 0;color:{GOLD};font-size:15px;line-height:1.5;">&#10022;</td>'
        f'<td style="padding:0 0 9px 0;font-size:15px;line-height:1.5;color:{TXT};">{e(x)}</td></tr>'
        for x in t["vip_items"])
    HQ_IMG = ["mar-de-cinzas", "mundo-das-sombras", "herois-da-cidade", "deus-mortal-nada"]
    def hq_cel(i):
        nome, linha = t["hq"][i]
        return (f'<td width="50%" valign="top" style="padding:0 6px 14px 6px;">'
                f'<img src="{img}hq-{HQ_IMG[i]}.jpg" width="230" alt="{e(nome)}" style="display:block;width:100%;max-width:230px;height:auto;border:0;border-radius:10px;">'
                f'<div style="font-size:15px;font-weight:bold;color:#ffffff;padding-top:8px;line-height:1.3;">{e(nome)}</div>'
                f'<div style="font-size:13px;line-height:1.5;color:{MUTED};padding-top:4px;">{e(linha)}</div></td>')
    hq_grade = f"<tr>{hq_cel(0)}{hq_cel(1)}</tr><tr>{hq_cel(2)}{hq_cel(3)}</tr>"
    ficha = "".join(
        f'<tr><td valign="top" width="38%" style="padding:9px 12px 9px 0;border-bottom:1px solid #262a45;font-size:13px;color:{DIM};text-transform:uppercase;letter-spacing:0.5px;">{e(k)}</td>'
        f'<td valign="top" style="padding:9px 0;border-bottom:1px solid #262a45;font-size:15px;line-height:1.45;color:{TXT};">{e(v)}</td></tr>'
        for k, v in t["facts"])

    return f"""<!DOCTYPE html>
<html lang="{t['lang']}" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>{e(t['subject'])}</title>
<style>
  :root {{ color-scheme: dark; supported-color-schemes: dark; }}
  body {{ margin:0; padding:0; background:{BG}; }}
  a {{ color:{CYAN}; }}
  @media only screen and (max-width:620px) {{
    .wrap {{ width:100% !important; }}
    .px {{ padding-left:20px !important; padding-right:20px !important; }}
    h1 {{ font-size:28px !important; }}
  }}
</style>
</head>
<body style="margin:0;padding:0;background:{BG};" bgcolor="{BG}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:{BG};font-size:1px;line-height:1px;">{e(t['preheader'])}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{BG}" style="background:{BG};">
<tr><td align="center" style="padding:24px 10px;font-family:{fonte};">

<table role="presentation" class="wrap" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="{CARD}" style="width:600px;max-width:600px;background:{CARD};border-radius:16px;overflow:hidden;">

<tr><td bgcolor="{PURPLE}" style="height:5px;line-height:5px;font-size:0;background:{PURPLE};background-image:linear-gradient(90deg,{CYAN},{PURPLE},{PINK});">&nbsp;</td></tr>
<tr><td class="px" style="padding:14px 32px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
  <td style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:{MUTED};">Isaias Game Dev &nbsp;&middot;&nbsp; {e(t['eyebrow'])}</td>
  <td align="right" style="font-size:12px;"><a href="{MIRROR}" target="_blank" style="color:{DIM};text-decoration:underline;">{e(VER[l])}</a></td>
</tr></table></td></tr>

<tr><td><a href="{e(tama_url)}" target="_blank"><img src="{img}tama-hero.jpg" width="600" alt="{e(t['alt_hero'])}" style="display:block;width:100%;max-width:600px;height:auto;border:0;"></a></td></tr>

<tr><td class="px" {pad}>
  <div style="height:28px;line-height:28px;font-size:0;">&nbsp;</div>
  <h1 style="margin:0 0 10px 0;font-size:32px;line-height:1.2;color:#ffffff;font-weight:bold;">{e(t['headline'])}</h1>
  <p style="margin:0 0 22px 0;font-size:19px;line-height:1.4;color:{GOLD};font-weight:bold;">{e(t['tagline'])}</p>
  {P(t['lead'])}
  {P(t['game'])}
</td></tr>

<tr><td style="padding:4px 20px 8px 20px;"><img src="{img}tama-pets.jpg" width="560" alt="{e(t['alt_pets'])}" style="display:block;width:100%;max-width:560px;height:auto;border:0;"></td></tr>

<tr><td class="px" style="padding:18px 32px 0 32px;">
  {H2(t['jobs_title'])}
  {P(t['jobs'])}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 18px 0;"><tr>{empregos}</tr></table>
</td></tr>

<tr><td class="px" style="padding:0 32px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{PANEL}" style="background:{PANEL};border-radius:12px;"><tr>{numeros}</tr></table>
</td></tr>

<tr><td style="padding:26px 26px 32px 30px;">{botao(t['trailer_btn'], trailer_url, GOLD, '#1a1300')}</td></tr>
<tr><td class="px" style="padding:0 32px 6px 32px;">
  {H2(t['facts_title'])}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">{ficha}</table>
</td></tr>

<tr><td class="px" style="padding:28px 32px 4px 32px;">
  {H2(t['cta_title'], '#ffffff')}
  {P(t['cta'])}
</td></tr>
<tr><td style="padding:4px 32px 12px 32px;">{botao(t['kit_btn'], PRESSKIT, GOLD, '#1a1300')}</td></tr>
<tr><td style="padding:4px 32px 26px 32px;">{botao(t['code_btn'], mail_code, CARD, GOLD, GOLD)}</td></tr>


<tr><td bgcolor="{PURPLE}" style="height:2px;line-height:2px;font-size:0;background:{PURPLE};background-image:linear-gradient(90deg,{CARD},{CYAN},{PURPLE},{CARD});">&nbsp;</td></tr>

<tr><td align="center" style="padding:30px 32px 6px 32px;"><img src="{img}ldi-logo-{t['logo']}.png" width="300" alt="{e(t['alt_logo'])}" style="display:block;width:300px;max-width:80%;height:auto;border:0;margin:0 auto;"></td></tr>
<tr><td class="px" style="padding:10px 32px 0 32px;">
  {H2(t['uni_title'], CYAN)}
  {P(t['uni1'])}
</td></tr>
<tr><td style="padding:6px 26px 22px 26px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>{personagens}</tr></table>
</td></tr>
<tr><td class="px" {pad}>{P(t['uni2'])}</td></tr>

<tr><td class="px" style="padding:8px 32px 20px 32px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#1d1830" style="background:#1d1830;border-radius:14px;border:2px solid {GOLD};">
  <tr><td style="padding:24px 24px 6px 24px;">
    <p style="margin:0 0 8px 0;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:{GOLD};font-weight:bold;">&#9733; {e(t['vip_eyebrow'])}</p>
    <h2 style="margin:0 0 14px 0;font-size:26px;line-height:1.25;color:#ffffff;font-weight:bold;">{e(t['vip_title'])}</h2>
    {P(t['vip_lead'], TXT, 15)}
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 10px 0;">{vip_itens}</table>
    <p style="margin:8px 0 12px 0;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:{GOLD};font-weight:bold;">{e(t['hq_title'])}</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 14px 0;">{hq_grade}</table>
    <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:{MUTED};">{e(t['vip_rules'])}</p>
    <div style="padding:0 0 12px 0;">{botao(t['vip_btn'], mail_vip, GOLD, '#1a1300')}</div>
    <p style="margin:0 0 20px 0;text-align:center;font-size:14px;"><a href="{e(creators_url)}" target="_blank" style="color:{GOLD};text-decoration:underline;">{e(t['vip_link'])}: illusionfight.com/creators</a></p>
  </td></tr></table>
</td></tr>

<tr><td class="px" style="padding:8px 32px 8px 32px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{PANEL}" style="background:{PANEL};border-radius:12px;border-left:4px solid {CYAN};">
  <tr><td style="padding:22px 22px 8px 22px;">
    {H2(t['portal_title'], '#ffffff')}
    {P(t['portal'], TXT, 15)}
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px 0;">{itens}</table>
    {P(t['portal2'], TXT, 15)}
    <p style="margin:0 0 20px 0;font-size:17px;line-height:1.4;color:{CYAN};font-weight:bold;">{e(t['noads'])}</p>
    <div style="padding:0 0 18px 0;">{botao(t['site_btn'], portal_url, PANEL, CYAN, CYAN)}</div>
  </td></tr></table>
</td></tr>

<tr><td class="px" style="padding:0 32px 30px 32px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{PANEL}" style="background:{PANEL};border-radius:12px;">
  <tr><td style="padding:18px 20px;font-size:14px;line-height:1.6;color:{MUTED};">
    <span style="text-transform:uppercase;letter-spacing:1px;font-size:12px;color:{DIM};">{e(t['contact_label'])}</span><br>
    <strong style="color:#ffffff;font-size:16px;">{e(t['contact_name'])}</strong><br>
    <a href="mailto:{MAILTO}" style="color:{CYAN};text-decoration:none;">{MAILTO}</a> &nbsp;&middot;&nbsp;
    <a href="{e(portal_url)}" style="color:{CYAN};text-decoration:none;">illusionfight.com</a>
  </td></tr></table>
</td></tr>

<tr><td bgcolor="{PURPLE}" style="height:5px;line-height:5px;font-size:0;background:{PURPLE};background-image:linear-gradient(90deg,{PINK},{PURPLE},{CYAN});">&nbsp;</td></tr>
</table>

<table role="presentation" class="wrap" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;">
<tr><td class="px" align="center" style="padding:22px 32px 10px 32px;font-size:12px;line-height:1.6;color:{DIM};">
  {e(t['footer_why'])}<br>
  <a href="{UNSUB}" style="color:{MUTED};text-decoration:underline;">{e(t['unsub'])}</a><br><br>
  Isaias Game Dev &middot; <a href="mailto:{MAILTO}" style="color:{MUTED};text-decoration:none;">{MAILTO}</a> &middot; {e(ENDERECO)}<br>
  {e(t['legal'])}<br>
  &copy; 2026 Isaias Game Dev
</td></tr>
</table>

</td></tr>
</table>
</body>
</html>
"""


def texto(l, t):
    pref = PREFIXO.get(l, "")
    linhas = [
        f"{t['eyebrow'].upper()}", "",
        t["headline"], t["tagline"], "",
        t["lead"], "", t["game"], "",
        t["jobs_title"].upper(), t["jobs"], "",
        "  ".join(f"{n} {r}" for n, r in t["numbers"]), "",
        f"{t['trailer_btn']}: {TRAILER}", "",
        t["facts_title"].upper(),
        *[f"{k}: {v}" for k, v in t["facts"]], "",
        t["cta_title"].upper(), t["cta"],
        f"{t['kit_btn']}: {PRESSKIT}",
        f"{t['code_btn']}: {MAILTO}", "",
        "=" * 40, "",
        t["uni_title"].upper(), t["uni1"], "", t["uni2"], "",
        f"* {t['vip_eyebrow'].upper()}", t["vip_title"], t["vip_lead"],
        *[f"- {x}" for x in t["vip_items"]], "",
        t["hq_title"].upper(),
        *[f"- {n}: {d}" for n, d in t["hq"]], "",
        t["vip_rules"],
        f"{t['vip_btn']}: {MAILTO}",
        f"{t['vip_link']}: {SITE}{pref}/creators", "",
        t["portal_title"].upper(), t["portal"],
        *[f"- {n}: {d}" for n, d in t["portal_items"]],
        "", t["portal2"], t["noads"],
        f"{SITE}{pref}/", "",
        f"{t['contact_label']}: {t['contact_name']}, {MAILTO}", "",
        "---", t["footer_why"],
        f"{t['unsub']} {UNSUB}",
        f"Isaias Game Dev, {MAILTO}, {ENDERECO}", t["legal"], "© 2026 Isaias Game Dev", "",
    ]
    return "\n".join(linhas)


if __name__ == "__main__":
    os.makedirs(os.path.join(RAIZ, "previa"), exist_ok=True)
    assuntos = []
    for l, t in T.items():
        with open(os.path.join(RAIZ, f"email-{l}.html"), "w", encoding="utf-8") as f:
            f.write(gerar(l, t, IMG_BASE))
        with open(os.path.join(RAIZ, "previa", f"previa-{l}.html"), "w", encoding="utf-8") as f:
            f.write(gerar(l, t, "../imagens/"))
        with open(os.path.join(RAIZ, f"texto-{l}.txt"), "w", encoding="utf-8") as f:
            f.write(texto(l, t))
        assuntos.append(f"{l}\t{t['subject']}\t{t['preheader']}")
    with open(os.path.join(RAIZ, "assuntos.tsv"), "w", encoding="utf-8") as f:
        f.write("idioma\tassunto\tpre-cabecalho\n" + "\n".join(assuntos) + "\n")
    print("ok:", ", ".join(T))
