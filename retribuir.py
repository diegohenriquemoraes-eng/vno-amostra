"""Comentários do @vendanaobra em outros perfis: retribuição a quem comentou nos vídeos + perfis grandes do setor.
Estado: retribuir.json no repo privado vno-direct-estado (nunca aqui: este repo é público).
  python retribuir.py atualizar             → põe na fila quem comentou nos últimos dias, filtra pela API e acha posts dos perfis grandes
  python retribuir.py proximos 10           → próximas pessoas e perfis (respeita o teto do dia)
  python retribuir.py marcar <conta> feito <código do post> "<texto>"
  python retribuir.py marcar <conta> pulado "<motivo>"
  python retribuir.py grande <conta> feito|pulado <código do post> "<texto ou motivo>"
  python retribuir.py reacoes < linhas      → linhas do ler-notificacoes.js; devolve quem respondeu e espera resposta
  python retribuir.py revisar 3             → posts com pergunta nossa, de 12 a 60 h atrás, para ver se a pessoa respondeu
  python retribuir.py resposta <conta> achada "<o que a pessoa escreveu>" | nada
  python retribuir.py resposta <conta> feito|pulado "<texto ou motivo>"
  python retribuir.py bloqueio "<aviso>"    → para tudo até o Diego liberar
  python retribuir.py placar | semana"""
import base64, hashlib, json, os, re, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
for s in (sys.stdin, sys.stdout, sys.stderr): s.reconfigure(encoding="utf-8")
CAM = "repos/diegohenriquemoraes-eng/vno-direct-estado/contents/retribuir.json"
TETO, GRANDES_DIA, API_HORA, RECENTE = 50, 3, 20, 3   # RECENTE: dias em que quem comentou passa na frente
IG = "17841470188725651"
BR = timezone(timedelta(hours=-3))
AGORA = datetime.now(BR)
HOJE = AGORA.strftime("%Y-%m-%d")
FORA = {"vendanaobra", "perffecesquadrias", "nicegmoraes"}
GRANDES = ["perrenguedevidraceirooficial", "setorvidreiro", "abravidro", "fesqua", "sasazakioficial", "cbic.brasil", "sindusconsp",
           "tigrebrasil", "votorantimcimentos", "quartzolit", "vedacit", "gerdau", "leroymerlinbrasil", "archdailybr", "casacor_oficial", "sebrae"]
RAMO = re.compile(r"esquadri|vidr|alum[ií]n|serralh|marmor|granit|constru|obra|reform|engenh|\beng\b|arquitet|\barq\b|marcen|m[oó]veis|m[oó]vel|planejad|"
                  r"gesso|drywall|forro|pint(or|ur)|el[eé]tric|eletricista|hidr[aá]ul|encanad|telha|calha|rufo|piso|porcelan|azulej|revestim|impermeab|"
                  r"toldo|cortina|persiana|papel de parede|pergolad|piscina|solar|climatiz|ar.condicionado|port[aã]o|portas|janela|sacada|"
                  r"guarda.corpo|carpint|madeir|metal|estrutura|laje|fachada|decora|interiores|empreit|terraplan|jardin|paisag|cobertura|automa[cç]", re.I)
MUDA = ("atualizar", "marcar", "grande", "reacoes", "resposta", "bloqueio")

def dias(n): return (AGORA - timedelta(days=n)).strftime("%Y-%m-%d")

def gh(*a, entrada=None):
    r = subprocess.run(["gh", "api", *a], input=entrada, capture_output=True, text=True, encoding="utf-8")
    if r.returncode: raise SystemExit("ERRO no GitHub: " + r.stderr[:300])
    return r.stdout

def ler():
    # conteúdo e sha na MESMA leitura: em duas, um registro podia sumir
    r = json.loads(gh(CAM))
    return json.loads(base64.b64decode(r["content"])), r["sha"]

def gravar(d, sha, msg):
    if SECO: print("(seco: nada gravado)"); return
    corpo = {"message": msg, "sha": sha, "content": base64.b64encode(json.dumps(d, ensure_ascii=False, indent=1).encode()).decode()}
    gh("-X", "PUT", CAM, "--input", "-", entrada=json.dumps(corpo))

_tok = None
def graph(caminho, **q):
    """Graph API; devolve (json, uso da cota em %). Nunca imprime o token."""
    global _tok
    if not _tok: _tok = open(os.path.join(os.environ["APPDATA"], "vno-direct-segredos", "meta_token.txt"), encoding="utf-8").read().strip()
    url = caminho if caminho.startswith("http") else f"https://graph.facebook.com/v21.0/{caminho}?" + urllib.parse.urlencode({**q, "access_token": _tok})
    try:
        with urllib.request.urlopen(url, timeout=40) as r:
            return json.loads(r.read()), max(json.loads(r.headers.get("x-app-usage") or '{"x":0}').values())
    except urllib.error.HTTPError as e:
        try: return json.loads(e.read()), 0
        except ValueError: return {"error": {"message": f"HTTP {e.code}", "code": e.code}}, 0
    except OSError as e:
        return {"error": {"message": type(e).__name__, "code": -1}}, 0

def comentarios(desde, paginas=8):
    """[(conta, data)] de quem comentou nos nossos posts mais novos, com as réplicas; a data já vem em horário de Brasília."""
    out, j = [], graph(f"{IG}/media", limit=25, fields="timestamp,comments.limit(50){username,timestamp,replies.limit(50){username,timestamp}}")[0]
    for _ in range(paginas):
        if "error" in j: raise SystemExit("ERRO na API do Instagram: " + j["error"]["message"][:200])
        for p in j.get("data", []):
            c = p.get("comments") or {}
            for _ in range(10):
                for x in c.get("data", []): out += [(y.get("username"), y["timestamp"]) for y in [x, *(x.get("replies") or {}).get("data", [])]]
                if not (c.get("paging") or {}).get("next"): break
                c = graph(c["paging"]["next"])[0]
        prox = (j.get("paging") or {}).get("next")
        if not prox or not j["data"] or j["data"][-1]["timestamp"][:10] < desde: break
        j = graph(prox)[0]
    data = lambda t: datetime.strptime(t, "%Y-%m-%dT%H:%M:%S%z").astimezone(BR).strftime("%Y-%m-%d")
    return [(u, data(t)) for u, t in out if u and u not in FORA and data(t) >= desde]

def perfil(u, n=6):
    return graph(IG, fields=f"business_discovery.username({u}){{username,name,biography,followers_count,media.limit({n}){{timestamp,permalink,caption,comments_count}}}}")

def codigo(link): return link.rstrip("/").split("/")[-1]
META = {"_bloqueio", "_api", "_grandes"}   # não usar startswith("_"): há contas que começam com sublinhado
def gente(d): return {k: x for k, x in d.items() if k not in META}
def grupo(u): return "pergunta" if int(hashlib.md5(u.encode()).hexdigest(), 16) % 2 else "elogio"
def formato(t): return "pergunta" if "?" in t else "emoji" if not re.search(r"\w", t) else "elogio"
def feitos_hoje(d):
    return (sum(x["status"] == "feito" and x.get("em") == HOJE for x in gente(d).values()) + sum(x.get("resposta_em") == HOJE for x in gente(d).values())
            + grandes_hoje(d))
def grandes_hoje(d): return sum(x["em"] == HOJE and x["status"] == "feito" for x in d.get("_grandes", {}).get("feitos", []))

def ordem(item):
    x = item[1]; api = x.get("api")
    rank = {"ramo": 0, None: 1, "outro": 2, "pessoal": 3}[api]
    recente = x["ultimo_comentario"] >= dias(RECENTE)
    return (not recente, rank, -int(x["ultimo_comentario"].replace("-", "")))

cmd, *a = sys.argv[1:] or ["placar"]
SECO = "--seco" in a
a = [x for x in a if x != "--seco"]
# 409 = o GitHub ainda não assentou a gravação anterior: reler tudo e tentar de novo
if cmd in MUDA and "--uma" not in a:
    entrada = sys.stdin.read() if cmd == "reacoes" else None
    for i in range(5):
        r = subprocess.run([sys.executable, __file__, cmd, *a, "--uma", *(["--seco"] if SECO else [])], input=entrada, capture_output=True, text=True, encoding="utf-8")
        if "HTTP 409" not in r.stderr: break
        time.sleep(2 + i * 2)
    print((r.stdout + r.stderr).strip()); sys.exit(r.returncode)
a = [x for x in a if x != "--uma"]
if cmd == "atualizar": coment = comentarios(dias(4), 3)   # antes de ler o estado, para a gravação ser rápida
d, sha = ler()

if cmd == "atualizar":
    novos = 0
    for u, t in coment:
        if u not in d: d[u] = {"ultimo_comentario": t, "status": "pendente"}; novos += 1
        elif d[u].get("ultimo_comentario", "") < t: d[u]["ultimo_comentario"] = t
    # filtro: perfil profissional sem post ou parado sai da fila; empresa da construção vai para a frente
    ctl = d.get("_api") or {}
    hora = AGORA.strftime("%Y-%m-%dT%H")
    livres = API_HORA - (ctl.get("n", 0) if ctl.get("hora") == hora else 0)
    alvo = [u for u, x in sorted(((k, x) for k, x in gente(d).items() if x["status"] == "pendente" and "api" not in x), key=ordem)][:max(0, livres)]
    cont = Counter()
    with ThreadPoolExecutor(4) as ex: res = list(ex.map(perfil, alvo))
    for u, (j, _) in zip(alvo, res):
        b, x = j.get("business_discovery"), d[u]
        if not b:
            # 110 = conta pessoal ou inexistente: a API não mostra, só o Chrome. Outro erro: tenta na próxima
            if (j.get("error") or {}).get("code") == 110: x["api"] = "pessoal"; cont["pessoal"] += 1
            else: cont["erro"] += 1
            continue
        posts = sorted((m["timestamp"][:10] for m in (b.get("media") or {}).get("data", [])), reverse=True)
        x["api"] = "ramo" if RAMO.search(" ".join([u, b.get("name") or "", b.get("biography") or ""])) else "outro"
        if not posts or posts[0] < dias(180):
            x.update(status="pulado", motivo="pela API: " + ("último post em " + posts[0] if posts else "perfil sem post"), em=HOJE); cont["fora"] += 1
        else: cont[x["api"]] += 1
    d["_api"] = {"hora": hora, "n": API_HORA - livres + len(alvo)}
    # posts das últimas 48 h dos perfis grandes
    g = d.setdefault("_grandes", {"feitos": [], "candidatos": []})
    if g.get("lido") != HOJE + ("m" if AGORA.hour < 13 else "t"):
        with ThreadPoolExecutor(4) as ex: res = list(ex.map(perfil, GRANDES))
        lim = (datetime.now(timezone.utc) - timedelta(hours=48)).strftime("%Y-%m-%dT%H:%M:%S")
        g["candidatos"] = [{"conta": u, "post": codigo(m["permalink"]), "quando": m["timestamp"][:16], "comentarios": m.get("comments_count"), "legenda": (m.get("caption") or "")[:160]}
                           for u, (j, _) in zip(GRANDES, res) for m in ((j.get("business_discovery") or {}).get("media") or {}).get("data", []) if m["timestamp"][:19] >= lim]
        g["lido"] = HOJE + ("m" if AGORA.hour < 13 else "t")
        cont["perfis grandes sem leitura"] = sum("business_discovery" not in j for j, _ in res)
    gravar(d, sha, "retribuição: fila renovada")
    print(f"{novos} pessoas novas na fila; filtro: {dict(cont)}; posts de perfis grandes: {len(g['candidatos'])}")
elif cmd == "proximos":
    if d.get("_bloqueio"): raise SystemExit("PARADO por aviso do Instagram: " + d["_bloqueio"])
    n = min(int(a[0]), TETO - feitos_hoje(d))
    if n <= 0: raise SystemExit(f"teto do dia atingido ({TETO})")
    g = d.get("_grandes") or {"feitos": [], "candidatos": []}
    ult = {}
    for x in g["feitos"]: ult[x["conta"]] = max(x["em"], ult.get(x["conta"], ""))
    usados = {x["post"] for x in g["feitos"]}
    # um por rodada, no máximo 3 por dia; a mesma conta só volta depois de 4 dias; quem está há mais tempo sem visita vem antes
    cand = sorted((x for x in g["candidatos"] if x["post"] not in usados and ult.get(x["conta"], "") <= dias(4)), key=lambda x: x["quando"], reverse=True)
    cand.sort(key=lambda x: ult.get(x["conta"], ""))
    gr = list({x["conta"]: x for x in reversed(cand)}.values())[::-1][:5] if grandes_hoje(d) < GRANDES_DIA else []   # um post por conta
    fila = sorted(((k, x) for k, x in gente(d).items() if x["status"] == "pendente"), key=ordem)[: n * 2]
    print(f"COMENTAR EM NO MÁXIMO {n} NESTA RODADA, contando respostas" + (" e 1 perfil grande" if gr else "") + ".")
    if gr: print("PERFIL GRANDE (escolher 1 post):"); [print(" ", json.dumps(x, ensure_ascii=False)) for x in gr]
    print("PESSOAS (conta | comentou em | tipo | formato do teste):")
    for u, x in fila: print(" ", u, "|", x["ultimo_comentario"], "|", x.get("api") or "não lido", "|", grupo(u))
elif cmd == "marcar":
    u, st = a[0], a[1]
    if u not in d or u in META or st not in ("feito", "pulado"): raise SystemExit("conta ou status inválido")
    if d[u]["status"] == "feito": raise SystemExit(f"{u} JÁ RECEBEU comentário")
    if st == "feito": d[u].update(status="feito", post=a[2], texto=a[3], em=HOJE, quando=AGORA.strftime("%Y-%m-%dT%H:%M"), grupo=grupo(u), formato=formato(a[3]))
    else: d[u].update(status="pulado", motivo=a[2], em=HOJE)
    gravar(d, sha, "retribuição"); print("ok", feitos_hoje(d), "hoje")
elif cmd == "grande":
    u, st, post, txt = a[0], a[1], a[2], a[3]
    if u not in GRANDES or st not in ("feito", "pulado"): raise SystemExit("conta ou status inválido")
    g = d.setdefault("_grandes", {"feitos": [], "candidatos": []})
    if any(x["post"] == post for x in g["feitos"]): raise SystemExit("esse post JÁ FOI tratado")
    if st == "feito" and grandes_hoje(d) >= GRANDES_DIA: raise SystemExit("limite de perfis grandes do dia atingido")
    # pulado fica com data vazia: não segura a volta à conta
    g["feitos"].append({"conta": u, "post": post, "status": st, "texto": txt, "em": HOJE if st == "feito" else ""})
    gravar(d, sha, "retribuição"); print("ok", feitos_hoje(d), "hoje;", grandes_hoje(d), "perfis grandes")
elif cmd == "reacoes":
    por_post = {x["post"]: (u, x) for u, x in gente(d).items() if x.get("post")}
    gpost = {x["post"]: x for x in d.get("_grandes", {}).get("feitos", []) if x["status"] == "feito"}
    cont = Counter()
    for linha in sys.stdin.read().splitlines():
        m = re.search(r"/(?:p|reel)/([\w-]+)/\S*\s*\|\s*(.+)", linha)
        if not m: continue
        post, txt = m.groups()
        if post in gpost:
            if re.search(r"curti\w+ (o )?seu coment", txt): gpost[post]["curtiu"] = True; cont["curtidas em perfil grande"] += 1
            continue
        if post not in por_post: continue   # comentário nos nossos próprios vídeos é do Muse
        u, x = por_post[post]
        if re.search(r"curti\w+ (o )?seu coment", txt):
            if not x.get("curtiu"): x["curtiu"] = HOJE; cont["curtidas novas"] += 1
        elif txt.split(" ")[0].strip(",") == u and re.search(r"mencionou você|respondeu", txt) and not x.get("respondeu"):
            x.update(respondeu=HOJE, resposta_dela=txt[:300], via="aviso"); cont["respostas novas"] += 1
    if cont: gravar(d, sha, "retribuição: reações")
    print(dict(cont) or "nenhuma reação nova")
    for u, x in gente(d).items():
        if x.get("respondeu", "") >= dias(3) and not x.get("resposta_status"): print("RESPONDER:", u, "|", x["post"], "| nosso:", x.get("texto"), "| dela:", x.get("resposta_dela"))
elif cmd == "revisar":
    ini, fim = [(AGORA - timedelta(hours=h)).strftime("%Y-%m-%dT%H:%M") for h in (60, 12)]
    al = [(u, x) for u, x in gente(d).items() if x.get("formato") == "pergunta" and ini <= x.get("quando", "") <= fim and not x.get("respondeu") and not x.get("revisto")]
    for u, x in sorted(al, key=lambda i: i[1]["quando"])[: int(a[0]) if a else 3]: print(u, "|", x["post"], "| nosso:", x["texto"])
    if not al: print("nada a revisar")
elif cmd == "resposta":
    u, st, txt = a[0], a[1], a[2] if len(a) > 2 else ""
    x = d.get(u)
    if u in META or not x or x["status"] != "feito" or st not in ("achada", "nada", "feito", "pulado"): raise SystemExit("conta ou status inválido")
    if st == "nada": x["revisto"] = HOJE
    elif st == "achada": x.update(revisto=HOJE, respondeu=HOJE, resposta_dela=txt[:300], via="revisita")
    else:
        if x.get("resposta_status"): raise SystemExit(f"{u} JÁ TEVE a resposta tratada")
        x.update(resposta_status=st, resposta_texto=txt)
        if st == "feito": x["resposta_em"] = HOJE
    gravar(d, sha, "retribuição: resposta"); print("ok", feitos_hoje(d), "hoje")
elif cmd == "bloqueio":
    d["_bloqueio"] = f"{HOJE}: {a[0]}"; gravar(d, sha, "retribuição parada"); print("parado")
elif cmd == "semana":
    p, ini = gente(d), dias(7)
    sem = {u: x for u, x in p.items() if x["status"] == "feito" and x.get("em", "") >= ini}
    volta = {}
    for u, t in comentarios(dias(30)): volta[u] = max(t, volta.get(u, ""))
    voltou = lambda u, x: volta.get(u, "") > x["em"]
    pct = lambda n, t: f"{n} de {t} ({100 * n / t:.0f}%)" if t else "0 de 0"
    print(f"PLACAR DOS OUTROS PERFIS, {ini} a {HOJE}")
    print("Pessoas comentadas:", len(sem), "| puladas:", sum(x["status"] == "pulado" and x.get("em", "") >= ini and not x.get("motivo", "").startswith("pela API") for x in p.values()),
          "| tiradas pelo filtro:", sum(x.get("motivo", "").startswith("pela API") and x.get("em", "") >= ini for x in p.values()))
    print("Curtiram o comentário:", pct(sum(bool(x.get("curtiu")) for x in sem.values()), len(sem)), "| responderam:", pct(sum(bool(x.get("respondeu")) for x in sem.values()), len(sem)),
          "| voltaram a comentar nos nossos vídeos em outro dia:", pct(sum(voltou(u, x) for u, x in sem.items()), len(sem)))
    print("Respostas nossas:", sum(x.get("resposta_em", "") >= ini for x in p.values()), "| perfis grandes:", sum(x["em"] >= ini for x in d.get("_grandes", {}).get("feitos", [])))
    print("TESTE desde 30/12/2026 (só posts com texto; respostas achadas em revisita não contam, para a comparação ser justa):")
    for g in ("pergunta", "elogio"):
        t = {u: x for u, x in p.items() if x.get("grupo") == g and x["status"] == "feito" and x.get("formato") != "emoji"}
        print(f"  grupo {g}: comentários {len(t)}, com pergunta de fato {sum(x['formato'] == 'pergunta' for x in t.values())}, responderam {pct(sum(x.get('via') == 'aviso' for x in t.values()), len(t))},"
              f" curtiram {pct(sum(bool(x.get('curtiu')) for x in t.values()), len(t))}, voltaram {pct(sum(voltou(u, x) for u, x in t.items()), len(t))}")
    zero = datetime.now(BR).replace(hour=0, minute=0, second=0, microsecond=0)
    for nome, de in (("esta semana", 7), ("semana anterior", 14)):
        i, f = int((zero - timedelta(days=de)).timestamp()), int((zero - timedelta(days=de - 7)).timestamp())
        v = graph(f"{IG}/insights", metric="profile_views", metric_type="total_value", period="day", since=i, until=f)[0]
        s = graph(f"{IG}/insights", metric="follower_count", period="day", since=i, until=f)[0]
        print(f"{nome}: visitas ao perfil", (v.get("data") or [{}])[0].get("total_value", {}).get("value", "sem leitura"), "| seguidores novos", sum(z.get("value") or 0 for z in (s.get("data") or [{}])[0].get("values", [])) if s.get("data") else "sem leitura")
    print("Seguidores agora:", graph(IG, fields="followers_count")[0].get("followers_count"), "| na fila:", sum(x["status"] == "pendente" for x in p.values()), "| bloqueio:", d.get("_bloqueio"))
elif cmd == "placar":
    print(dict(Counter(x["status"] for x in gente(d).values())), "hoje:", feitos_hoje(d), "bloqueio:", d.get("_bloqueio"))
else: raise SystemExit(__doc__)
