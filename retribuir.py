"""Fila de retribuição: um comentário no último post de cada pessoa que comentou no @vendanaobra desde 01/09/2026.
Estado: retribuir.json no repo privado vno-direct-estado (nunca aqui: este repo é público).
  python retribuir.py proximos 9            → próximas pessoas (respeita o teto do dia)
  python retribuir.py marcar <conta> feito <código do post> "<texto>"
  python retribuir.py marcar <conta> pulado "<motivo>"
  python retribuir.py bloqueio "<aviso>"    → para tudo até o Diego liberar
  python retribuir.py placar"""
import base64, json, subprocess, sys, time
from datetime import datetime, timedelta, timezone
sys.stdout.reconfigure(encoding="utf-8"); sys.stderr.reconfigure(encoding="utf-8")
CAM = "repos/diegohenriquemoraes-eng/vno-direct-estado/contents/retribuir.json"
TETO = 50
HOJE = datetime.now(timezone(timedelta(hours=-3))).strftime("%Y-%m-%d")

def gh(*a, entrada=None):
    r = subprocess.run(["gh", "api", *a], input=entrada, capture_output=True, text=True, encoding="utf-8")
    if r.returncode: raise SystemExit("ERRO no GitHub: " + r.stderr[:300])
    return r.stdout

def ler():
    # conteúdo e sha na MESMA leitura: em duas, um registro podia sumir
    r = json.loads(gh(CAM))
    return json.loads(base64.b64decode(r["content"])), r["sha"]

def gravar(d, sha, msg):
    corpo = {"message": msg, "sha": sha, "content": base64.b64encode(json.dumps(d, ensure_ascii=False, indent=1).encode()).decode()}
    gh("-X", "PUT", CAM, "--input", "-", entrada=json.dumps(corpo))

def feitos_hoje(d): return sum(1 for k, x in d.items() if k != "_bloqueio" and x["status"] == "feito" and x.get("em") == HOJE)

cmd, *a = sys.argv[1:] or ["placar"]
# 409 = o GitHub ainda não assentou a gravação anterior: reler tudo e tentar de novo
if cmd in ("marcar", "bloqueio") and "--uma" not in a:
    for i in range(5):
        r = subprocess.run([sys.executable, __file__, cmd, *a, "--uma"], capture_output=True, text=True, encoding="utf-8")
        if "HTTP 409" not in r.stderr: break
        time.sleep(2 + i * 2)
    print((r.stdout + r.stderr).strip()); sys.exit(r.returncode)
a = [x for x in a if x != "--uma"]
d, sha = ler()
if cmd == "proximos":
    if d.get("_bloqueio"): raise SystemExit("PARADO por aviso do Instagram: " + d["_bloqueio"])
    n = min(int(a[0]), TETO - feitos_hoje(d))
    if n <= 0: raise SystemExit(f"teto do dia atingido ({TETO})")
    # o dobro, porque parte será pulada; comentar só em n
    print(f"COMENTAR EM NO MÁXIMO {n}. Candidatos:")
    for u in [u for u, x in d.items() if u != "_bloqueio" and x["status"] == "pendente"][: n * 2]: print(u)
elif cmd == "marcar":
    u, st = a[0], a[1]
    if u not in d or st not in ("feito", "pulado"): raise SystemExit("conta ou status inválido")
    if d[u]["status"] == "feito": raise SystemExit(f"{u} JÁ RECEBEU comentário")
    if st == "feito": d[u].update(status="feito", post=a[2], texto=a[3], em=HOJE)
    else: d[u].update(status="pulado", motivo=a[2], em=HOJE)
    gravar(d, sha, "retribuição"); print("ok", feitos_hoje(d), "hoje")
elif cmd == "bloqueio":
    d["_bloqueio"] = f"{HOJE}: {a[0]}"; gravar(d, sha, "retribuição parada"); print("parado")
else:
    from collections import Counter
    print(dict(Counter(x["status"] for k, x in d.items() if k != "_bloqueio")), "hoje:", feitos_hoje(d), "bloqueio:", d.get("_bloqueio"))
