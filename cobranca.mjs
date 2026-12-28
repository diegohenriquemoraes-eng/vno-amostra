// Fila do Chrome no direct (27/12/2026, pedido do Diego). A API só escreve a quem escreveu nas últimas 24 h; o resto sai pelo Chrome do Diego:
//   solucao  = terminou o Raio-X e nunca escreveu no direct: recebe a solução + o link do Método (vai primeiro);
//   cobranca = recebeu o convite há 24 h ou mais, não respondeu e não fez o Raio-X: recebe UM "deu certo?" com o link dela, e nunca mais.
// Uso: node cobranca.mjs proximos 10 | marcar <id> enviado | marcar <id> pulado "<motivo>" | placar
// Precisa de META_TOKEN e GH_TOKEN no ambiente. Teto de 30 por dia somando as duas.
import * as meta from "./lib/meta.js";
import { ler, mudar } from "./lib/estado.js";
import { solucao, novoCodigo, linkRaioX } from "./raiox.mjs";

const ARQ = "direct-convite/estado.json", DIA = 86400e3, TETO = 30;
const FORA = new Set(["nicegmoraes"]);
const hoje = (t) => t && new Date(t - 3 * 3600e3).toISOString().slice(0, 10) === new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const cobranca = (cod) => "Oi! Deu certo?\n\nTe chamei aqui por causa do Raio-X grátis, que mostra em qual dos 5 passos da venda a tua empresa mais perde.\n\n" +
  `São 10 perguntas, 2 minutos:\n\n${linkRaioX(cod)}\n\nAssim que terminar, eu te mando aqui a solução para o teu ponto mais fraco.`;
const [cmd, a, b, c] = process.argv.slice(2);
const { dados: est } = await ler(ARQ, {});
const nHoje = () => Object.values(est).filter((e) => hoje(e.chrome)).length;

if (cmd === "proximos") {
  const n = Math.min(Number(a) || 10, TETO - nHoje());
  if (n <= 0) { console.log("teto do dia atingido"); process.exit(0); }
  const { dados: rot } = await ler("roteiros.json", {});
  const sair = new Set(Object.keys(rot.nao_enviar || {}).map((x) => x.toLowerCase().replace("@", "")));
  const cand = Object.entries(est).filter(([, e]) => !e.fim && !e.pulado && (e.fila === "solucao" || (!e.etapa && !e.cobrado && Date.now() - (e.criado || 0) >= DIA)))
    .sort(([, x], [, y]) => (y.fila ? 1 : 0) - (x.fila ? 1 : 0) || (x.criado || 0) - (y.criado || 0));
  const out = [], mud = {};
  for (const [id, e] of cand) {
    if (out.length >= n) break;
    const r = await meta.getPagina(`${meta.PAGE_ID}/conversations`, { platform: "instagram", user_id: id, fields: "participants,messages.limit(10){from,created_time}" });
    const conv = r.data?.[0];
    if (!conv) continue;
    const u = e.u || conv.participants?.data?.find((p) => p.id === id)?.username;
    if (!u || FORA.has(u) || sair.has(u.toLowerCase())) continue;
    // escreveu qualquer coisa: é conversa do robô ou do Diego, não cobrança
    if (e.fila !== "solucao" && conv.messages?.data?.some((m) => m.from?.id === id)) continue;
    const cod = e.cod || novoCodigo();
    if (!e.cod || !e.u) mud[id] = { cod, u };
    out.push({ id, conta: u, tipo: e.fila === "solucao" ? "solucao" : "cobranca", textos: e.fila === "solucao" ? solucao(e.resp).slice(e.parte || 0) : [cobranca(cod)] });
  }
  if (Object.keys(mud).length) await mudar(ARQ, {}, (d) => { for (const [id, m] of Object.entries(mud)) Object.assign(d[id], m); }, "cobrança: códigos");
  console.log(JSON.stringify(out, null, 1));
} else if (cmd === "marcar") {
  if (!est[a] || !["enviado", "pulado"].includes(b)) { console.log("id ou status inválido"); process.exit(1); }
  await mudar(ARQ, {}, (d) => {
    const e = d[a];
    if (b === "pulado") { e.pulado = c || "sem motivo"; return; }
    e.chrome = Date.now();
    if (e.fila === "solucao") { delete e.fila; delete e.parte; e.etapa = "metodo"; e.solucao = Date.now(); e.fim = true; } else e.cobrado = Date.now();
  }, "direct pelo Chrome");
  console.log("ok", nHoje() + (b === "enviado" ? 1 : 0), "hoje");
} else {
  const v = Object.values(est);
  console.log({ total: v.length, fila_solucao: v.filter((e) => e.fila === "solucao").length, solucoes: v.filter((e) => e.solucao).length, cobrados: v.filter((e) => e.cobrado).length,
    a_cobrar: v.filter((e) => !e.fim && !e.pulado && !e.etapa && !e.cobrado && !e.fila).length, pulados: v.filter((e) => e.pulado).length, hoje: nHoje() });
}
