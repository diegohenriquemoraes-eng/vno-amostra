// Lembrete público de 2 dias (08/12/2026, pedido do Diego).
// Quem comenta a palavra do vídeo ou do carrossel recebe no direct o link do Raio-X pelas automações 235 e 238
// do ChatStart (conta 8689). O Instagram não deixa mandar uma segunda mensagem a quem nunca respondeu (a resposta
// privada ao comentário libera UMA mensagem), então o lembrete é em público: 2 dias depois do comentário, se a
// pessoa não escreveu nada no direct desde então, o @vendanaobra responde ao comentário dela, uma vez só.
//
// REPO PÚBLICO: nada de @, nome ou texto no console. Estado no repo privado: lembrete-publico.json.
// A lista de palavras é a das automações 235 e 238: mudou lá, muda aqui.
import * as meta from "./lib/meta.js";
import { ler, mudar, anotar } from "./lib/estado.js";

const DIA = 86400e3;
const INICIO = new Date("2026-12-07T18:30:00Z"); // a 235 passou a mandar o Raio-X em 07/12, 15h30
const ESPERA = 2 * DIA;
const PRAZO = 7 * DIA;   // a Meta só deixa conferir e responder comentário recente com segurança
const POR_RODADA = 15;
export const PALAVRAS = new Set([
  "orcamento", "margem", "desconto", "resposta", "ligacao", "venda", "preco", "especial", "beneficio", "concorrente",
  "posicionamento", "nicho", "arquiteto", "escritorio", "horario", "relacionamento", "instagram", "constancia", "equipe",
  "cabeca", "maquina", "contrato", "cortesia", "roteiro", "blindado", "blindada", "brindado", "blidado", "caderno", "cadernos",
  "raio x", "raiox", "raio-x", "raio",
]);
export const TEXTOS = [
  // 11/12/2026: o direct pede SIM antes do link; o texto serve para quem recebeu o convite e para quem já recebeu o link
  "O teu Raio-X grátis está lá no direct: é só me responder por lá",
  "Passando para lembrar: te chamei no direct para o teu Raio-X grátis",
  "Ainda dá tempo: me responde no direct que o teu Raio-X grátis sai na hora",
];
export const norm = (t) => (t || "").normalize("NFD").replace(/\p{Mn}/gu, "").toLowerCase()
  .replace(/[^a-z0-9 -]/g, " ").replace(/\s+/g, " ").trim();

// "responde" quando a pessoa mandou qualquer mensagem no direct depois do comentário.
// null = não dá para saber agora (erro), tenta na próxima rodada.
async function situacao(uid, desde) {
  const r = await meta.getPagina(`${meta.PAGE_ID}/conversations`, {
    platform: "instagram", user_id: uid, fields: "messages.limit(20){from,created_time}",
  });
  if (r.error?.error_subcode === 2534001) return "sem-conversa";
  if (r.error) return null;
  const msgs = (r.data || []).flatMap((c) => c.messages?.data || []);
  if (!msgs.length) return "sem-conversa";
  const dela = msgs.some((m) => m.from?.id === uid && new Date(m.created_time) > desde);
  // A API às vezes não devolve a mensagem da pessoa (visto em 08/12 com um "7"). Mas o @vendanaobra só consegue mandar
  // uma SEGUNDA mensagem depois que a pessoa responde: duas nossas desde o comentário = ela respondeu.
  const nossasDepois = msgs.filter((m) => m.from?.id !== uid && new Date(m.created_time) >= desde).length;
  if (nossasDepois > 1) return "respondeu";
  const nossa = msgs.some((m) => m.from?.id !== uid);
  if (dela) return "respondeu";
  return nossa ? "calada" : "sem-conversa";
}

export async function lembrar(lista, { seco = false } = {}) {
  const cont = { candidatos: 0, lembrados: 0, responderam: 0, sem_direct: 0, erros: 0 };
  const log = [];
  const { dados: feitos } = await ler("lembrete-publico.json", {});
  const agora = Date.now();
  for (const m of lista) {
    if (agora - new Date(m.timestamp) > PRAZO + ESPERA + DIA || !m.comments_count) continue;
    const todos = [];
    let r = await meta.get(`${m.id}/comments`, { fields: "id,text,timestamp,from,username", limit: "100" });
    while (!r.error) {
      todos.push(...(r.data || []));
      if (!r.paging?.next) break;
      r = await meta.get(`${m.id}/comments`, { fields: "id,text,timestamp,from,username", limit: "100", after: r.paging.cursors.after });
    }
    if (r.error) { cont.erros++; continue; }
    for (const c of todos) {
      const t = new Date(c.timestamp);
      const conta = (c.username || "").toLowerCase();
      if (feitos[c.id] || !conta || conta === "vendanaobra" || !c.from?.id) continue;
      if (t < INICIO || agora - t < ESPERA || agora - t > PRAZO) continue;
      if (!PALAVRAS.has(norm(c.text))) continue;
      if (cont.lembrados >= POR_RODADA) break;
      cont.candidatos++;
      const s = await situacao(c.from.id, t);
      if (s === null) { cont.erros++; continue; }
      if (s !== "calada") {
        if (s === "respondeu") cont.responderam++; else cont.sem_direct++;
        if (!seco) await mudar("lembrete-publico.json", {}, (f) => { f[c.id] = { conta, post: m.shortcode, situacao: s }; }, `lembrete: ${s}`);
        continue;
      }
      const texto = TEXTOS[Math.floor(Math.random() * TEXTOS.length)];
      if (seco) { cont.lembrados++; log.push(`[seco] @${conta} (${m.shortcode}): "${texto}"`); continue; }
      const env = await meta.responderLembrete(c.id, texto);
      if (env.error) { cont.erros++; log.push(`@${conta} (${m.shortcode}): lembrete público FALHOU (${env.error.message})`); continue; }
      cont.lembrados++;
      await mudar("lembrete-publico.json", {}, (f) => { f[c.id] = { conta, post: m.shortcode, situacao: "lembrado", em: new Date().toISOString() }; }, `lembrete: ${conta}`);
      log.push(`@${conta} (${m.shortcode}): lembrete público do Raio-X ("${texto}")`);
    }
  }
  if (seco) return { cont, log };
  if (log.length) await anotar(log);
  return cont;
}
