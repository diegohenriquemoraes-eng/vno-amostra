// Comentários do YouTube e do TikTok do @vendanaobra (08/12/2026, pedido do Diego: "monta um robô próprio pro tiktok
// e youtube"). O ChatStart só conecta WhatsApp e Instagram, então o que as automações 235/238/236 fazem lá este robô
// faz aqui, com o que cada rede permite:
//   - YouTube (Data API, token do canal) e TikTok (Zernio, que já publica os vídeos lá) NÃO têm resposta privada a
//     comentário: tudo é resposta PÚBLICA.
//   - Comentário que é a palavra do vídeo (lista das automações 235/238) → resposta com o link do Raio-X, de qualquer
//     data (os pedidos de outubro e novembro ficaram sem resposta).
//   - Demais comentários dos últimos 30 dias → resposta curta no tom do Diego (mesmo treino da automação 236 do
//     Instagram), escrita pela IA da Groq, com trava: sem número, sem preço, curta.
//   - Uma resposta por comentário, para sempre (estado no repo privado: outras-redes.json).
//
// REPO PÚBLICO: nada de nome, @ ou texto de comentário no console. O que saiu vai para log/AAAA-MM-DD.md no repo privado.
import { readFileSync } from "node:fs";
import { ler, mudar, anotar } from "./lib/estado.js";
import { PALAVRAS, norm } from "./lembrete.mjs";

const DIA = 86400e3;
const IA_JANELA = (Number(process.env.JANELA_DIAS) || 30) * DIA;
const POR_RODADA = Number(process.env.POR_RODADA || 12);
const CANAL_YT = "UCU_nFNvsJfHAG2Vdfkyx1UQ";
const ZERNIO = "https://zernio.com/api/v1";
const SECO = process.argv.includes("--seco");
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

export const TEXTO_RAIOX = {
  youtube: "Aqui está o Raio-X grátis da Venda na Obra: https://vendanaobra.com.br/raio-x\n\n" +
    "São 10 perguntas, e ele te mostra em qual dos 5 passos a tua venda trava",
  tiktok: "O Raio-X grátis da Venda na Obra está em vendanaobra.com.br/raio-x\n\n" +
    "São 10 perguntas, e ele te mostra em qual dos 5 passos a tua venda trava",
};

// ---------- IA (Groq) ----------
const TREINO = readFileSync(new URL("./treino-comentarios.txt", import.meta.url), "utf8");

export function travar(texto) {
  let t = (texto || "").trim().replace(/^["“']|["”']$/g, "").replace(/\s+/g, " ");
  if (!t || t.length > 220) return null;
  if (/\d/.test(t.replace(/raio-x|5 passos/gi, ""))) return null;   // nunca número
  if (/r\$|https?:|www\.|@/i.test(t.replace("vendanaobra.com.br/raio-x", ""))) return null;
  const semLink = t.replace("vendanaobra.com.br/raio-x", "").replace(/[^\p{L} ]/gu, " ").trim();
  if (t.includes("raio-x") && semLink.split(/\s+/).filter(Boolean).length < 4) return null;   // link solto, sem frase
  return t.replace(/\.$/, "");
}

async function escrever(rede, comentario, titulo) {
  const corpo = {
    model: "openai/gpt-oss-120b",
    temperature: 0.6,
    max_completion_tokens: 400,
    messages: [
      { role: "system", content: TREINO.replaceAll("{REDE}", rede === "youtube" ? "YouTube" : "TikTok") },
      { role: "user", content: `Vídeo: ${titulo || "(sem título)"}\nComentário: ${comentario}\n\nEscreva só a resposta, nada mais.` },
    ],
  };
  for (let i = 0; i < 3; i++) {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.GROQ_KEY}`, "content-type": "application/json" },
      body: JSON.stringify(corpo),
    });
    if (r.status === 429) { await espera(5000); continue; }
    if (!r.ok) throw new Error(`Groq ${r.status}`);
    const t = travar((await r.json()).choices?.[0]?.message?.content);
    if (t) return t;
  }
  return null;
}

// ---------- YouTube ----------
let tokenYT = null;
async function yt(caminho, params = {}, metodo = "GET", corpo = null) {
  if (!tokenYT) {
    const r = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: process.env.YT_CLIENT_ID, client_secret: process.env.YT_CLIENT_SECRET,
        refresh_token: process.env.YT_REFRESH_VNO, grant_type: "refresh_token",
      }),
    });
    if (!r.ok) throw new Error(`token YouTube ${r.status}`);
    tokenYT = (await r.json()).access_token;
  }
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${caminho}?${new URLSearchParams(params)}`, {
    method: metodo,
    headers: { authorization: `Bearer ${tokenYT}`, "content-type": "application/json" },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  if (!r.ok) throw new Error(`YouTube ${caminho} ${r.status}`);
  return r.json();
}

async function comentariosYT() {
  const lista = [];
  let pageToken;
  for (let pag = 0; pag < 5; pag++) {
    const p = { part: "snippet,replies", allThreadsRelatedToChannelId: CANAL_YT, maxResults: 100, textFormat: "plainText", order: "time" };
    if (pageToken) p.pageToken = pageToken;
    const r = await yt("commentThreads", p);
    for (const th of r.items) {
      const s = th.snippet.topLevelComment.snippet;
      const resps = th.replies?.comments || [];
      lista.push({
        rede: "youtube", id: th.id, texto: s.textDisplay, data: new Date(s.publishedAt), video: s.videoId,
        meu: s.authorChannelId?.value === CANAL_YT,
        respondido: resps.some((x) => x.snippet.authorChannelId?.value === CANAL_YT),
      });
    }
    pageToken = r.nextPageToken;
    if (!pageToken) break;
  }
  const ids = [...new Set(lista.map((c) => c.video).filter(Boolean))];
  const titulos = {};
  for (let i = 0; i < ids.length; i += 50) {
    const r = await yt("videos", { part: "snippet", id: ids.slice(i, i + 50).join(",") });
    for (const v of r.items) titulos[v.id] = v.snippet.title;
  }
  for (const c of lista) c.titulo = titulos[c.video] || "";
  return lista;
}

async function responderYT(c, texto) {
  await yt("comments", { part: "snippet" }, "POST", { snippet: { parentId: c.id, textOriginal: texto } });
}

// ---------- TikTok (Zernio) ----------
async function z(caminho, params = null, metodo = "GET", corpo = null) {
  for (let i = 0; i < 5; i++) {
    await espera(1100);   // 60 chamadas por minuto
    const r = await fetch(`${ZERNIO}/${caminho}${params ? "?" + new URLSearchParams(params) : ""}`, {
      method: metodo,
      headers: { authorization: `Bearer ${process.env.ZERNIO_API_KEY}`, "content-type": "application/json" },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    if (r.status === 429) { await espera(Number(r.headers.get("retry-after") || 20) * 1000); continue; }
    if (!r.ok) throw new Error(`Zernio ${caminho.split("/")[1]} ${r.status}`);
    return r.json();
  }
  throw new Error("Zernio 429 insistente");
}

async function comentariosTT() {
  const posts = [];
  let cursor = null;
  do {
    const r = await z("inbox/comments", cursor ? { limit: 100, cursor } : { limit: 100 });
    posts.push(...(r.data || []).filter((p) => p.platform === "tiktok" && p.commentCount > 0));
    cursor = r.pagination?.nextCursor;
  } while (cursor);
  const lista = [];
  for (const p of posts) {
    const r = await z(`inbox/comments/${p.id}`, { accountId: p.accountId, limit: 100 });
    for (const c of r.comments || []) {
      lista.push({
        rede: "tiktok", id: c.id, post: p.id, conta: p.accountId, texto: c.message, data: new Date(c.createdTime),
        titulo: (p.content || "").slice(0, 120), meu: c.from?.username === p.accountUsername,
        respostas: c.replyCount || 0, dono: p.accountUsername,
        podeResponder: c.canReply !== false,
      });
    }
  }
  return lista;
}

// A lista não traz as respostas: só quem tem resposta é conferido, uma chamada por comentário.
async function jaRespondiTT(c) {
  if (!c.respostas) return false;
  const r = await z(`inbox/comments/${c.post}`, { accountId: c.conta, commentId: c.id, limit: 50 });
  return (r.comments || []).some((x) => x.from?.username === c.dono);
}

async function responderTT(c, texto) {
  await z(`inbox/comments/${c.post}`, null, "POST", { accountId: c.conta, message: texto, commentId: c.id });
}

// ---------- rodada ----------
export async function rodada() {
  const agora = Date.now();
  const coletas = await Promise.allSettled([comentariosYT(), comentariosTT()]);
  const todos = coletas.flatMap((x) => (x.status === "fulfilled" ? x.value : []));
  const erros = coletas.filter((x) => x.status === "rejected").map((x) => x.reason.message);

  // Lê o estado, responde, e só então grava o que saiu (mudar() pode repetir a função num conflito: responder lá dentro
  // mandaria duas vezes).
  const { dados: estado } = await ler("outras-redes.json", { youtube: {}, tiktok: {} });
  // REVER=1 (pedido do Diego, 09/12/2026: "responde todos, mesmo antigos"): volta a olhar quem ficou de fora
  if (process.env.REVER === "1") for (const rede of ["youtube", "tiktok"]) for (const [id, v] of Object.entries(estado[rede])) {
    if (v.tipo === "antigo" || v.tipo === "sem-texto" || (rede === "tiktok" && v.tipo === "ja-tinha")) delete estado[rede][id];
  }
  const novos = { youtube: {}, tiktok: {} };
  const feitos = [];
  let n = 0;
  for (const c of todos.sort((a, b) => a.data - b.data)) {
    if (n >= POR_RODADA) break;
    if (c.meu || estado[c.rede][c.id]) continue;
    if (c.rede === "tiktok" && !c.meu && !estado[c.rede][c.id]) c.respondido = await jaRespondiTT(c).catch(() => true);
    if (c.respondido || c.podeResponder === false) { novos[c.rede][c.id] = { tipo: "ja-tinha", em: agora }; continue; }
    const palavra = PALAVRAS.has(norm(c.texto));
    let texto, tipo;
    if (palavra) { texto = TEXTO_RAIOX[c.rede]; tipo = "raio-x"; }
    else if (agora - c.data < IA_JANELA) { texto = await escrever(c.rede, c.texto, c.titulo); tipo = "ia"; }
    else { novos[c.rede][c.id] = { tipo: "antigo", em: agora }; continue; }
    if (!texto) { novos[c.rede][c.id] = { tipo: "sem-texto", em: agora }; continue; }
    n++;
    if (SECO) { feitos.push({ ...c, resposta: texto, tipo }); continue; }
    try {
      await (c.rede === "youtube" ? responderYT(c, texto) : responderTT(c, texto));
      novos[c.rede][c.id] = { tipo, em: agora };
      feitos.push({ ...c, resposta: texto, tipo });
    } catch (e) {
      erros.push(`${c.rede} responder: ${e.message}`);
    }
  }
  if (!SECO && (Object.keys(novos.youtube).length || Object.keys(novos.tiktok).length)) {
    await mudar("outras-redes.json", { youtube: {}, tiktok: {} }, (e) => {
      Object.assign(e.youtube, novos.youtube);
      Object.assign(e.tiktok, novos.tiktok);
    }, "outras redes");
  }

  console.log(`outras redes: ${todos.length} comentários lidos, ${feitos.length} respostas` +
    (feitos.length ? ` (${feitos.filter((f) => f.tipo === "raio-x").length} raio-x)` : "") +
    (erros.length ? `, ${erros.length} erro(s): ${erros.join(" | ")}` : ""));
  if (SECO) {
    if (process.env.SECO_ARQUIVO) (await import("node:fs")).writeFileSync(process.env.SECO_ARQUIVO, JSON.stringify(feitos, null, 1));
    for (const f of feitos) console.log(`[${f.rede}/${f.tipo}] ${f.texto.slice(0, 80)}\n   → ${f.resposta}`);
  } else {
    await anotar(feitos.map((f) => `${f.rede} ${f.tipo}: "${f.texto.slice(0, 80)}" → "${f.resposta}"`));
  }
  return feitos;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/").replace(/^([A-Za-z]):/, "/$1:")}` ||
    process.argv[1]?.endsWith("outras-redes.mjs")) {
  rodada().catch((e) => { console.error("outras redes falhou:", e.message); process.exit(1); });
}
