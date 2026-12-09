// BLINDADO (05/12/2026, pedido do Diego): quem comenta BLINDADO (ou variação: brindado, blinda,
// brindando, blindada...) no Reel "Terminando eu faço o pix" ou em post cuja legenda fale em BLINDADO
// recebe, nesta ordem:
//   1) "Oi! Tudo bem? Diego aqui, vou te enviar um áudio" pela resposta privada ao comentário,
//      com o botão "Pode mandar" (+ "Te chamei no direct!" em público no comentário);
//   2) quando a pessoa responde no direct (botão ou qualquer mensagem), o áudio do Diego e o link do Caderno.
// Por que em duas etapas: a resposta privada da Meta libera UMA mensagem. A 2ª só sai depois que a
// pessoa escreve (erro "#10 fora do período permitido"). Assim roda na nuvem, sem notebook nem Chrome.
// Uma vez por pessoa (campo `blindado` da conversa). Log público: só contagens.
import * as meta from "./lib/meta.js";
import { mudar, agora, quando } from "./lib/estado.js";

const DIA = 86400e3;
export const POSTS_FIXOS = new Set(["17935867014167860"]); // Reel "Terminando eu faço o pix" (05/12/2026)
export const AUDIO = "https://vno-direct.vercel.app/audio/blindado-e1d10c41de.m4a"; // inteiro (referência)
// Igual ao que saiu pelo Chrome: o áudio em 2 partes (0:53 e 0:40), cortado numa pausa da fala.
export const AUDIOS = [1, 2].map((n) => `https://vno-direct.vercel.app/audio/blindado-e1d10c41de-${n}.m4a`);
export const LINK = "https://vendanaobra.com.br/metodo-venda-blindada";
export const FRASE = "Oi! Tudo bem? Diego aqui, vou te enviar um áudio";
const BOTAO = "Pode mandar";

const junto = (t) => (t || "").normalize("NFD").replace(/\p{Mn}/gu, "").toLowerCase().replace(/[^a-z]/g, "");
export const ehBlindado = (t) => { const s = junto(t); return /^b[lr]in?d[a-z]{0,6}$/.test(s) && !/^brindes?$/.test(s); };
export const postBlindado = (m) => POSTS_FIXOS.has(m.id) || /blindad/i.test(m.caption || "");

// Etapa 1. Devolve false para tentar de novo na próxima rodada.
export async function abrir(c, conta, sc, log, cont) {
  if (!c.from?.id) return false;
  let minha = false;
  await mudar("conversas.json", {}, (conv) => {
    if (conv[conta]?.blindado) return false;
    conv[conta] ??= {
      formato: "blindado", post: sc, comentario: (c.text || "").slice(0, 200),
      t1: null, respondeu: null, igsid: c.from.id, via: "blindado-actions", obs: "",
    };
    conv[conta].blindado = { fase: "reservado", t: null, post: sc, comentario_id: c.id };
    minha = true;
  }, `blindado: ${conta} (reserva)`);
  if (!minha) return true;
  let env = await meta.mensagem({ comment_id: c.id }, {
    text: FRASE, quick_replies: [{ content_type: "text", title: BOTAO, payload: "BLINDADO_AUDIO" }],
  });
  if (env.error) env = await meta.mensagem({ comment_id: c.id }, { text: FRASE }); // sem botão, se a Meta recusar
  if (env.error) {
    cont.erros++;
    await mudar("conversas.json", {}, (conv) => { conv[conta].blindado.fase = "falhou"; conv[conta].blindado.obs = `${agora()} ${env.error.message}`; }, `blindado falhou: ${conta}`);
    log.push(`@${conta} (${sc}): BLINDADO frase FALHOU (${env.error.message})`);
    return true;
  }
  const pub = await meta.responderPublico(c.id, "Te chamei no direct!");
  await mudar("conversas.json", {}, (conv) => {
    const b = conv[conta].blindado;
    b.fase = "aguardando"; b.t = agora(); b.resposta_publica = pub.error ? null : agora();
    if (conv[conta].via === "blindado-actions") conv[conta].t1 = agora();
  }, `blindado: ${conta}`);
  cont.blindado_frases++;
  log.push(`@${conta} (${sc}): BLINDADO frase enviada${pub.error ? `, resposta pública falhou (${pub.error.message})` : " + Te chamei no direct!"}`);
  return true;
}

// Etapa 2: para quem já respondeu no direct, áudio + link.
export async function completar(conv, log, cont) {
  for (const [conta, x] of Object.entries(conv)) {
    const b = x?.blindado;
    if (b?.fase !== "aguardando" || !x.igsid) continue;
    const desde = quando(b.t);
    if (!desde || Date.now() - desde > 8 * DIA) continue;
    const r = await meta.getPagina(`${meta.PAGE_ID}/conversations`, {
      platform: "instagram", user_id: x.igsid, fields: "messages.limit(20){from,created_time,message}",
    });
    if (r.error) { cont.erros++; continue; }
    const msgs = (r.data || []).flatMap((t) => t.messages?.data || []);
    const resposta = msgs.find((m) => m.from?.id === x.igsid && new Date(m.created_time) > desde);
    if (!resposta) continue;
    cont.blindado_responderam++;
    let a = {};
    for (const url of AUDIOS) {
      a = await meta.mensagem({ id: x.igsid }, { attachment: { type: "audio", payload: { url } } });
      if (a.error) break;
    }
    if (a.error) {
      cont.erros++;
      await mudar("conversas.json", {}, (c) => { c[conta].blindado.obs = `${agora()} áudio falhou (${a.error.message})`; }, `blindado áudio falhou: ${conta}`);
      log.push(`@${conta}: BLINDADO áudio FALHOU (${a.error.message})`);
      continue;
    }
    // link_ja: o link já foi pelo Chrome (texto passa antes de aceitar o convite; áudio não).
    const l = b.link_ja ? {} : await meta.mensagem({ id: x.igsid }, { text: LINK });
    await mudar("conversas.json", {}, (c) => {
      const bb = c[conta].blindado;
      bb.fase = "completo"; bb.t_audio = agora(); bb.link = l.error ? null : agora();
      c[conta].respondeu ??= agora();
      c[conta].resposta ??= (resposta.message || "").slice(0, 200);
    }, `blindado completo: ${conta}`);
    cont.blindado_audios++;
    log.push(`@${conta}: BLINDADO respondeu, áudio enviado${l.error ? `, link FALHOU (${l.error.message})` : " + link do Método Venda Blindada"}`);
  }
}
