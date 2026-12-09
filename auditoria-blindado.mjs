// Auditoria do BLINDADO: confere todo comentário dos posts BLINDADO e o direct de cada pessoa.
// Saída em Markdown (para o repo PRIVADO; nunca imprimir no log público do Actions: use --gravar).
import * as meta from "./lib/meta.js";
import { ler, mudar, agora } from "./lib/estado.js";
import { POSTS_FIXOS, ehBlindado, AUDIO } from "./blindado.mjs";

const junto = (t) => (t || "").normalize("NFD").replace(/\p{Mn}/gu, "").toLowerCase().replace(/[^a-z]/g, "");
const parecido = (t) => /b[lr]?i[mn]?d|blind|brind|caderno/.test(junto(t)) && !ehBlindado(t);

async function comentarios(id) {
  const saida = []; let depois = null;
  for (;;) {
    const c = { fields: "id,text,timestamp,from,username,replies{username,text}", limit: "50" };
    if (depois) c.after = depois;
    const r = await meta.get(`${id}/comments`, c);
    if (r.error) throw new Error(r.error.message);
    saida.push(...(r.data || []));
    depois = r.paging?.cursors?.after;
    if (!r.paging?.next) return saida;
  }
}

async function direct(igsid) {
  const r = await meta.getPagina(`${meta.PAGE_ID}/conversations`, {
    platform: "instagram", user_id: igsid, fields: "messages.limit(30){from,message,created_time,attachments}",
  });
  if (r.error) return { erro: r.error.message, msgs: [] };
  return { msgs: (r.data || []).flatMap((t) => t.messages?.data || []).reverse() };
}

async function porNome(conta) {
  const r = await meta.getPagina(`${meta.PAGE_ID}/conversations`, {
    platform: "instagram", limit: "100", fields: "participants,messages.limit(30){from,message,created_time}",
  });
  const t = (r.data || []).find((x) => (x.participants?.data || []).some((p) => (p.username || "").toLowerCase() === conta));
  return t ? { msgs: (t.messages?.data || []).reverse() } : { msgs: [], erro: "conversa não achada" };
}

export async function auditar() {
  const { dados: conv } = await ler("conversas.json", {});
  const linhas = [`# Auditoria BLINDADO — ${agora()}`, ""];
  const problemas = [], ok = [], aguardando = [], parecidos = [];
  const vistos = new Set();
  for (const id of POSTS_FIXOS) {
    for (const c of await comentarios(id)) {
      const conta = (c.username || "").toLowerCase();
      if (!conta || conta === "vendanaobra") continue;
      if (!ehBlindado(c.text)) { if (parecido(c.text)) parecidos.push(`@${conta}: "${c.text}"`); continue; }
      if (vistos.has(conta)) continue;
      vistos.add(conta);
      const x = conv[conta];
      const b = x?.blindado;
      const uid = c.from?.id || x?.igsid;
      const d = uid ? await direct(uid) : await porNome(conta);
      const nossas = d.msgs.filter((m) => m.from?.id === meta.IG_ID);
      const deles = d.msgs.filter((m) => m.from?.id !== meta.IG_ID);
      const temFrase = nossas.some((m) => /vou te enviar um [aá]udio/i.test(m.message || ""));
      const temAudio = nossas.some((m) => !m.message); // áudio chega pela API como mensagem sem texto
      const temLink = nossas.some((m) => /vendanaobra\.com\.br\/(caderno|metodo-venda-blindada)/.test(m.message || ""));
      const audios = nossas.filter((m) => !m.message).length;
      const publico = (c.replies?.data || []).some((r) => r.username === "vendanaobra");
      const resumo = `@${conta} — fase: ${b?.fase || "NENHUMA"} · frase ${temFrase ? "✔" : "✘"} · áudios ${audios} · link ${temLink ? "✔" : "✘"} · "Te chamei" ${publico ? "✔" : "✘"} · respondeu ${deles.length ? "sim" : "não"}${d.erro ? ` · erro direct: ${d.erro}` : ""}`;
      if (!b) problemas.push(resumo + " → comentou e o robô NÃO atendeu");
      else if (/so-frase/.test(b.fase)) ok.push(resumo + " (conta não aceita mensagem)");
      else if (b.fase === "aguardando" && deles.length && !temAudio) problemas.push(resumo + " → respondeu e NÃO recebeu o áudio");
      else if (b.fase === "aguardando") aguardando.push(resumo);
      else if (b.fase === "completo" && (!temAudio || !temLink) && b.via !== "manual-claude (Chrome)") problemas.push(resumo + " → marcado completo, mas falta peça");
      else if (b.fase === "falhou") problemas.push(resumo + ` → falhou: ${b.obs || ""}`);
      else ok.push(resumo);
    }
  }
  // Direct: quem escreveu BLINDADO no direct sem comentar (caso do Jairo)
  const soDirect = [];
  const cv = await meta.getPagina(`${meta.PAGE_ID}/conversations`, {
    platform: "instagram", limit: "100", fields: "updated_time,participants,messages.limit(10){from,message,created_time}",
  });
  for (const t of cv.data || []) {
    if (Date.now() - new Date(t.updated_time) > 3 * 86400e3) continue;
    const ms = t.messages?.data || [];
    const pediu = ms.find((m) => m.from?.username !== "vendanaobra" && ehBlindado(m.message));
    if (!pediu) continue;
    const conta = (pediu.from?.username || "").toLowerCase();
    if (vistos.has(conta)) continue;
    const temAudio = ms.some((m) => m.from?.id === meta.IG_ID && !m.message);
    const temLink = ms.some((m) => /vendanaobra\.com\.br\/(caderno|metodo-venda-blindada)/.test(m.message || ""));
    soDirect.push(`@${conta}: "${pediu.message}" no direct (sem comentário) · áudios ${ms.filter((m) => m.from?.id === meta.IG_ID && !m.message).length} · link ${temLink ? "✔" : "✘"}`);
  }
  linhas.push(`## Pediram BLINDADO só pelo direct (${soDirect.length})`, ...soDirect.map((l) => `- ${l}`), "");
  linhas.push(`## Problemas (${problemas.length})`, ...problemas.map((l) => `- ${l}`), "");
  linhas.push(`## Esperando a pessoa responder (${aguardando.length})`, ...aguardando.map((l) => `- ${l}`), "");
  linhas.push(`## Completos (${ok.length})`, ...ok.map((l) => `- ${l}`), "");
  linhas.push(`## Comentários parecidos que o robô NÃO reconhece (${parecidos.length})`, ...parecidos.map((l) => `- ${l}`), "");
  linhas.push(`Áudio usado: ${AUDIO}`);
  return linhas.join("\n");
}

if (process.argv[1]?.endsWith("auditoria-blindado.mjs")) {
  const md = await auditar();
  if (process.argv.includes("--gravar")) {
    const dia = agora().slice(0, 10);
    await mudar(`blindado/auditoria-${dia}.md`, "", () => md, "auditoria blindado");
    console.log("auditoria gravada");
  } else console.log(md);
}
