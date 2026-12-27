// Atende, na nuvem, as conversas do convite do Raio-X que saíram pela Graph API em 21/12/2026 (fora do ChatStart,
// então o agente Diego do ChatStart não as enxerga). Mesmas regras do agente (pedido do Diego, 21/12/2026):
// SIM → link do Raio-X e pedido da nota; nota → solução pela faixa + Método + link; "não" → "Tranquilo! Tamo junto.";
// sem nota 23 h depois do link → UM lembrete e nunca mais. Qualquer outra coisa fica para o Diego. Logs: só contagens.
// 27/12/2026 (pedido do Diego): ninguém precisa contar a nota. Cada pessoa tem um link só dela (raiox.mjs) e, quando ela termina as
// perguntas, o robô manda a solução do ponto mais fraco + o link do Método. A Meta só deixa a API escrever a quem escreveu nas últimas
// 24 h: sem isso, a solução entra na fila do Chrome (`fila: "solucao"`), que a rotina local entrega (cobranca.mjs).
import { ler, mudar } from "./lib/estado.js";
import { lerBlob, solucao, novoCodigo, linkRaioX, botaoRaioX, TXT_FIM, TXT_LINK, TXT_LEMBRETE } from "./raiox.mjs";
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
// 27/12/2026 (pedido do Diego): o link vai em botão, numa mensagem só (raiox.mjs → botaoRaioX). Botão recusado = os textos de antes.
const enviaLink = async (id, cod) => await envia(id, [botaoRaioX(TXT_LINK, cod)]) || envia(id, ["Aqui está:", linkRaioX(cod), TXT_FIM]);
const enviaLembrete = async (id, cod) => await envia(id, [botaoRaioX(TXT_LEMBRETE, cod)]) || envia(id, [TXT_LEMBRETE, linkRaioX(cod)]);
const FAIXA = (n) => n < 40
  ? `Com ${n}, a tua venda ainda está no improviso, e o improviso cobra caro: o orçamento sai sem conversa e ninguém marca o retorno.`
  : n < 70 ? `Com ${n}, a tua empresa já tem meio processo, e o dinheiro escapa nas emendas: proposta que sai sem próxima ação e cliente que some no "vou pensar".`
  : `Com ${n}, a tua empresa já tem uma máquina em construção. Falta apertar os parafusos da proposta e do fechamento.`;
const SOL = {
  atracao: "Monta a lista dos arquitetos e engenheiros das tuas obras e procura um por semana perguntando da obra dele, sem oferecer nada. No fechamento, pede: \"já que te ajudei a decidir, me indica duas pessoas que estejam construindo?\"",
  conexao: "Antes de qualquer número, pergunta: \"Me conta da obra: em que fase está e o que é mais importante para você nessa parte?\" e pede 5 minutos de ligação. Orçamento sem conversa vira só número para comparar. E toda proposta sai com dia e hora marcados para vocês conversarem de novo.",
  diagnostico: "Só sai da obra com 5 respostas: para que é, prazo real, quem mais decide, o que não agradou antes e o que não pode acontecer. Antes de mandar preço, pergunta: \"até quando você pretende tomar essa decisão?\"",
  oferta: "Não manda o PDF solto: pede 15 minutos para apresentar (\"tem 3 pontos técnicos que num PDF se perdem\") e abre a proposta pelo que o cliente disse que precisa resolver, o risco que a escolha evita e a garantia. O preço vem por último.",
  decisao: "No \"vou pensar\", responde: \"Eu no seu lugar também faria. O que você espera encontrar lá que não encontrou aqui?\" e marca na hora: \"faz os outros e volta para conversar comigo, quinta às 10h?\". Pedido de desconto vira troca: \"se eu conseguir, a gente fecha agora?\"",
};
const passo = (t) => /atra[cç]/.test(t) ? "atracao" : /conex/.test(t) ? "conexao" : /diagn/.test(t) ? "diagnostico" : /oferta|proposta/.test(t) ? "oferta" : /decis|fechament/.test(t) ? "decisao" : null;
const respostaNota = (n, t) => {
  const p = passo(t) || (n < 40 ? "conexao" : n < 70 ? "decisao" : "oferta");
  return [FAIXA(n), SOL[p], "Tudo isso está dentro do Método Venda Blindada: os 5 passos da venda, com o roteiro de cada um e o contrato que eu uso nas minhas negociações.", "https://vendanaobra.com.br/metodo-venda-blindada?src=direct"];
};
const SIM = /^\s*(sim|s|quero|quero sim|manda|pode mandar|pode enviar|pode ser|bora|ok|claro|👍|com certeza|opa|quero!?)\b/i;
const NAO = /^\s*(n[aã]o|agora n[aã]o|nao obrigad|não obrigad|sem interesse)/i;

const { dados: est } = await ler("direct-convite/estado.json", {});
const blob = (await lerBlob()) || {};
const mud = {}; const cont = { solucao: 0, fila: 0, link: 0, metodo: 0, nao: 0, lembrete: 0, outros: 0, erro: 0 };
for (const [id, e] of Object.entries(est)) {
  if (e.fim) continue;
  // terminou o Raio-X: 2 minutos para ver o resultado na tela e a solução vai para o direct
  const feito = e.cod && blob[e.cod];
  if (feito?.resp && !e.fila) {
    if (Date.now() - feito.em < 2 * 60e3) continue;
    if (await envia(id, solucao(feito.resp))) { mud[id] = { ...e, resp: feito.resp, etapa: "metodo", solucao: Date.now(), fim: true }; cont.solucao++; }
    else { mud[id] = { ...e, resp: feito.resp, fila: "solucao" }; cont.fila++; }
    continue;
  }
  if (e.criado && Date.now() - Math.max(e.criado, e.visto || 0) > 14 * 24 * H) continue;   // sem movimento há 14 dias: para de consultar
  const r = await (await fetch(`${A}/${PAGE}/conversations?platform=instagram&user_id=${id}&fields=messages.limit(15){from,message,created_time}&access_token=${pag}`)).json();
  const msgs = (r.data?.[0]?.messages?.data || []).map((m) => ({ eu: m.from?.id === EU || m.from?.username === "vendanaobra", t: (m.message || "").trim(), ts: Date.parse(m.created_time) }));
  if (!msgs.length) continue;
  const ult = msgs[0];
  const novo = { ...e };
  if (!ult.eu && ult.ts > (e.visto || 0)) {
    novo.visto = ult.ts;
    const num = ult.t.match(/\b(100|[1-9]?\d)\b/);
    const cod = (novo.cod ||= novoCodigo());
    if (e.fila === "solucao") {   // escreveu antes de a rotina do Chrome entregar: a janela abriu
      if (await envia(id, solucao(e.resp))) { novo.etapa = "metodo"; novo.solucao = Date.now(); novo.fim = true; delete novo.fila; cont.solucao++; } else cont.erro++;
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
  if (JSON.stringify(novo) !== JSON.stringify(e)) mud[id] = novo;
}
if (Object.keys(mud).length) await mudar("direct-convite/estado.json", {}, (d) => {
  // só o que mudou nesta volta: a rotina do Chrome (cobranca.mjs) grava no mesmo arquivo
  for (const [id, n] of Object.entries(mud)) {
    const antes = est[id];
    d[id] ??= {};
    for (const k of new Set([...Object.keys(antes), ...Object.keys(n)])) {
      if (!(k in n)) delete d[id][k];
      else if (n[k] !== antes[k]) d[id][k] = n[k];
    }
  }
}, "direct do convite");
console.log(JSON.stringify(cont));
