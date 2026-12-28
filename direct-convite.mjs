// Atende, na nuvem, as conversas do convite do Raio-X que saíram pela Graph API em 21/12/2026 (fora do ChatStart,
// então o agente Diego do ChatStart não as enxerga). Mesmas regras do agente (pedido do Diego, 21/12/2026):
// SIM → link do Raio-X e pedido da nota; nota → solução pela faixa + Método + link; "não" → "Tranquilo! Tamo junto.";
// sem nota 23 h depois do link → UM lembrete e nunca mais. Qualquer outra coisa fica para o Diego. Logs: só contagens.
// 27/12/2026 (pedido do Diego): ninguém precisa contar a nota. Cada pessoa tem um link só dela (raiox.mjs) e, quando ela termina as
// perguntas, o robô manda a solução do ponto mais fraco + o link do Método. A Meta só deixa a API escrever a quem escreveu nas últimas
// 24 h: sem isso, a solução entra na fila do Chrome (`fila: "solucao"`), que a rotina local entrega (cobranca.mjs).
import { ler, mudar } from "./lib/estado.js";
import { lerBlob, solucao, solucaoNota, novoCodigo, linkRaioX, botaoRaioX, TXT_FIM, TXT_LINK, TXT_LEMBRETE } from "./raiox.mjs";
const A = "https://graph.facebook.com/v21.0", PAGE = "1272959582565285", EU = "17841470188725651";
const T = process.env.META_TOKEN;
const H = 3600e3;
const pag = (await (await fetch(`${A}/me/accounts?fields=id,access_token&access_token=${T}`)).json()).data.find((p) => p.id === PAGE).access_token;
const envia = async (id, textos) => {
  for (const t of textos) {
    const r = await (await fetch(`${A}/${PAGE}/messages`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ recipient: JSON.stringify({ id }), message: JSON.stringify(typeof t === "string" ? { text: t } : t), access_token: pag }) })).json();
    if (!r.message_id) return false;
    await new Promise((s) => setTimeout(s, 1500));
  }
  return true;
};
// Solução em várias mensagens: se a Meta recusar no meio, `parte` guarda quantas já saíram e o resto continua dali, sem repetir.
const enviaSolucao = async (id, resp, parte = 0) => {
  const t = solucao(resp);
  while (parte < t.length && await envia(id, [t[parte]])) parte++;
  return { ok: parte === t.length, parte };
};
// 27/12/2026 (pedido do Diego): o link vai em botão, numa mensagem só (raiox.mjs → botaoRaioX). Botão recusado = os textos de antes.
const enviaLink = async (id, cod) => await envia(id, [botaoRaioX(TXT_LINK, cod)]) || envia(id, ["Aqui está:", linkRaioX(cod), TXT_FIM]);
const enviaLembrete = async (id, cod) => await envia(id, [botaoRaioX(TXT_LEMBRETE, cod)]) || envia(id, [TXT_LEMBRETE, linkRaioX(cod)]);
const passo = (t) => /atra[cç]/.test(t) ? "Atração" : /conex/.test(t) ? "Conexão" : /diagn/.test(t) ? "Diagnóstico" : /oferta|proposta/.test(t) ? "Oferta" : /decis|fechament/.test(t) ? "Decisão" : null;
const respostaNota = (n, t) => solucaoNota(n, passo(t) || (n < 40 ? "Conexão" : n < 70 ? "Decisão" : "Oferta"));
const SIM = /^\s*(sim|s|quero|quero sim|manda|pode mandar|pode enviar|pode ser|bora|ok|claro|👍|com certeza|opa|quero!?)\b/i;
const NAO = /^\s*(n[aã]o|agora n[aã]o|nao obrigad|não obrigad|sem interesse)/i;

const { dados: est } = await ler("direct-convite/estado.json", {});
const blob = (await lerBlob()) || {};
const cont = { solucao: 0, fila: 0, link: 0, metodo: 0, nao: 0, lembrete: 0, outros: 0, erro: 0 };
// Conversas lidas de 8 em 8 antes do laço (27/12/2026: uma por vez passava de 100 s com 100 pessoas, e o ciclo corta em 300 s).
const parada = (e) => e.criado && Date.now() - Math.max(e.criado, e.visto || 0) > 14 * 24 * H;   // sem movimento há 14 dias: para de consultar
const conversas = {};
const ler8 = Object.entries(est).filter(([, e]) => !e.fim && !parada(e) && !(e.cod && blob[e.cod]?.resp && !e.fila)).map(([id]) => id);
for (let i = 0; i < ler8.length; i += 8) await Promise.all(ler8.slice(i, i + 8).map(async (id) => {
  try { conversas[id] = await (await fetch(`${A}/${PAGE}/conversations?platform=instagram&user_id=${id}&fields=messages.limit(15){from,message,created_time}&access_token=${pag}`)).json(); } catch { /* fica para a próxima volta */ }
}));
// Grava logo depois de cada pessoa atendida: se o ciclo for cortado no meio, ninguém recebe duas vezes.
const gravar = async (id, n) => {
  const antes = est[id];
  await mudar("direct-convite/estado.json", {}, (d) => {
    // só o que mudou nesta volta: a rotina do Chrome (cobranca.mjs) grava no mesmo arquivo
    d[id] ??= {};
    for (const k of new Set([...Object.keys(antes), ...Object.keys(n)])) {
      if (!(k in n)) delete d[id][k];
      else if (n[k] !== antes[k]) d[id][k] = n[k];
    }
  }, "direct do convite");
};
for (const [id, e] of Object.entries(est)) {
  if (e.fim) continue;
  // terminou o Raio-X: 2 minutos para ver o resultado na tela e a solução vai para o direct
  const feito = e.cod && blob[e.cod];
  if (feito?.resp && !e.fila) {
    if (Date.now() - feito.em < 2 * 60e3) continue;
    const s = await enviaSolucao(id, feito.resp);
    if (s.ok) { await gravar(id, { ...e, resp: feito.resp, etapa: "metodo", solucao: Date.now(), fim: true }); cont.solucao++; }
    else { await gravar(id, { ...e, resp: feito.resp, fila: "solucao", ...(s.parte && { parte: s.parte }) }); cont.fila++; }
    continue;
  }
  const r = conversas[id];
  if (!r) continue;
  const msgs = (r.data?.[0]?.messages?.data || []).map((m) => ({ eu: m.from?.id === EU || m.from?.username === "vendanaobra", t: (m.message || "").trim(), ts: Date.parse(m.created_time) }));
  if (!msgs.length) continue;
  const ult = msgs[0];
  const novo = { ...e };
  if (!ult.eu && ult.ts > (e.visto || 0)) {
    novo.visto = ult.ts;
    const num = ult.t.match(/\b(100|[1-9]?\d)\b/);
    const cod = (novo.cod ||= novoCodigo());
    if (e.fila === "solucao") {   // escreveu antes de a rotina do Chrome entregar: a janela abriu
      const s = await enviaSolucao(id, e.resp, e.parte);
      if (s.ok) { novo.etapa = "metodo"; novo.solucao = Date.now(); novo.fim = true; delete novo.fila; delete novo.parte; cont.solucao++; }
      else { if (s.parte) novo.parte = s.parte; cont.erro++; }
    } else if (e.etapa === "link" || e.etapa === "lembrete") {
      if (num) { if (await envia(id, respostaNota(+num[1], ult.t.toLowerCase()))) { novo.etapa = "metodo"; novo.fim = true; cont.metodo++; } else cont.erro++; }
      else if (NAO.test(ult.t)) { if (await envia(id, ["Tranquilo! Tamo junto."])) { novo.fim = true; cont.nao++; } else cont.erro++; }
      else cont.outros++;
    } else if (!e.etapa) {
      if (num && !SIM.test(ult.t)) { if (await envia(id, respostaNota(+num[1], ult.t.toLowerCase()))) { novo.etapa = "metodo"; novo.fim = true; cont.metodo++; } else cont.erro++; }
      else if (SIM.test(ult.t)) { if (await enviaLink(id, cod)) { novo.etapa = "link"; novo.link = Date.now(); cont.link++; } else cont.erro++; }
      else if (NAO.test(ult.t)) { if (await envia(id, ["Tranquilo! Tamo junto."])) { novo.fim = true; cont.nao++; } else cont.erro++; }
      else cont.outros++;
    }
  } else if (ult.eu && e.etapa === "link" && !e.lembrete) {
    const ultDela = msgs.find((m) => !m.eu)?.ts || 0;
    const desdeLink = Date.now() - (e.link || ult.ts);
    if (desdeLink >= 23 * H && Date.now() - ultDela < 24 * H) {
      novo.cod ||= novoCodigo();
      if (await enviaLembrete(id, novo.cod)) { novo.lembrete = Date.now(); novo.etapa = "lembrete"; cont.lembrete++; } else cont.erro++;
    } else if (Date.now() - ultDela >= 24 * H) { novo.lembrete = "fora da janela"; novo.etapa = "lembrete"; }
  }
  if (JSON.stringify(novo) !== JSON.stringify(e)) await gravar(id, novo);
}
console.log(JSON.stringify(cont));
