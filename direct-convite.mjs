// Atende, na nuvem, as conversas do convite do Raio-X que saíram pela Graph API em 21/12/2026 (fora do ChatStart,
// então o agente Diego do ChatStart não as enxerga). Mesmas regras do agente (pedido do Diego, 21/12/2026):
// SIM → link do Raio-X e pedido da nota; nota → solução pela faixa + Método + link; "não" → "Tranquilo! Tamo junto.";
// sem nota 23 h depois do link → UM lembrete e nunca mais. Qualquer outra coisa fica para o Diego. Logs: só contagens.
import { ler, mudar } from "./lib/estado.js";
const A = "https://graph.facebook.com/v21.0", PAGE = "1272959582565285", EU = "17841470188725651";
const T = process.env.META_TOKEN;
const H = 3600e3;
const pag = (await (await fetch(`${A}/me/accounts?fields=id,access_token&access_token=${T}`)).json()).data.find((p) => p.id === PAGE).access_token;
const envia = async (id, textos) => {
  for (const t of textos) {
    const r = await (await fetch(`${A}/${PAGE}/messages`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ recipient: JSON.stringify({ id }), message: JSON.stringify({ text: t }), access_token: pag }) })).json();
    if (!r.message_id) return false;
    await new Promise((s) => setTimeout(s, 1500));
  }
  return true;
};
const LINK_RAIOX = ["Aqui está:", "https://vendanaobra.com.br/raio-x", "São 10 perguntas. Depois me conta aqui a tua nota, que eu te mando o conteúdo certo para o teu caso."];
const LEMBRETE = ["Oi! Deu certo fazer o Raio-X?\n\nMe conta aqui a tua nota. É com ela que eu enxergo onde a tua venda está travando e te mostro o caminho para vender mais."];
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
const mud = {}; const cont = { link: 0, metodo: 0, nao: 0, lembrete: 0, outros: 0, erro: 0 };
for (const [id, e] of Object.entries(est)) {
  if (e.fim) continue;
  if (e.criado && Date.now() - Math.max(e.criado, e.visto || 0) > 14 * 24 * H) continue;   // sem movimento há 14 dias: para de consultar
  const r = await (await fetch(`${A}/${PAGE}/conversations?platform=instagram&user_id=${id}&fields=messages.limit(15){from,message,created_time}&access_token=${pag}`)).json();
  const msgs = (r.data?.[0]?.messages?.data || []).map((m) => ({ eu: m.from?.id === EU || m.from?.username === "vendanaobra", t: (m.message || "").trim(), ts: Date.parse(m.created_time) }));
  if (!msgs.length) continue;
  const ult = msgs[0];
  const novo = { ...e };
  if (!ult.eu && ult.ts > (e.visto || 0)) {
    novo.visto = ult.ts;
    const num = ult.t.match(/\b(100|[1-9]?\d)\b/);
    if (e.etapa === "link" || e.etapa === "lembrete") {
      if (num) { if (await envia(id, respostaNota(+num[1], ult.t.toLowerCase()))) { novo.etapa = "metodo"; novo.fim = true; cont.metodo++; } else cont.erro++; }
      else if (NAO.test(ult.t)) { if (await envia(id, ["Tranquilo! Tamo junto."])) { novo.fim = true; cont.nao++; } else cont.erro++; }
      else cont.outros++;
    } else if (!e.etapa) {
      if (num && !SIM.test(ult.t)) { if (await envia(id, respostaNota(+num[1], ult.t.toLowerCase()))) { novo.etapa = "metodo"; novo.fim = true; cont.metodo++; } else cont.erro++; }
      else if (SIM.test(ult.t)) { if (await envia(id, LINK_RAIOX)) { novo.etapa = "link"; novo.link = Date.now(); cont.link++; } else cont.erro++; }
      else if (NAO.test(ult.t)) { if (await envia(id, ["Tranquilo! Tamo junto."])) { novo.fim = true; cont.nao++; } else cont.erro++; }
      else cont.outros++;
    }
  } else if (ult.eu && e.etapa === "link" && !e.lembrete) {
    const ultDela = msgs.find((m) => !m.eu)?.ts || 0;
    const desdeLink = Date.now() - (e.link || ult.ts);
    if (desdeLink >= 23 * H && Date.now() - ultDela < 24 * H) {
      if (await envia(id, LEMBRETE)) { novo.lembrete = Date.now(); novo.etapa = "lembrete"; cont.lembrete++; } else cont.erro++;
    } else if (Date.now() - ultDela >= 24 * H) { novo.lembrete = "fora da janela"; novo.etapa = "lembrete"; }
  }
  if (JSON.stringify(novo) !== JSON.stringify(e)) mud[id] = novo;
}
if (Object.keys(mud).length) await mudar("direct-convite/estado.json", {}, (d) => { Object.assign(d, mud); }, "direct do convite");
console.log(JSON.stringify(cont));
