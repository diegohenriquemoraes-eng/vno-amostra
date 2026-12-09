// Robô da palavra AMOSTRA do @vendanaobra (23/11/2026, estratégia "seguidor novo → Caderno",
// aprovada pelo Diego: "Sim, começa tudo").
// Quem comenta exatamente AMOSTRA em qualquer post de até 90 dias recebe, por resposta privada
// ao comentário, o link da amostra grátis dos 5 passos (vendanaobra.com.br/a/<código>, um código
// por pessoa, o clique fica gravado no Blob do site) + "Te mandei no direct!" em público.
// Regras herdadas do vno-direct: uma vez por pessoa para sempre, nunca para quem já conversa no
// direct (essa fica sem resposta e aparece no app vno-comentarios para o Diego), nunca story,
// comentário de até 7 dias (limite da Meta), SAIR/EXCLUIR respeitados (roteiros.json nao_enviar).
// Preço nunca no direct (regra de 08/10/2026). Quem responder é do Diego, por áudio.
//
// REPO PÚBLICO (minutos do Actions grátis): este script NUNCA imprime @, nome, texto ou código.
// Só contagens. O detalhe vai para o repo PRIVADO vno-direct-estado (conversas.json, log/).
//
// 30/11/2026 (pedido do Diego): segunda palavra, CADERNO. O carrossel diário passou a fechar com
// "Comenta CADERNO" e TODA pessoa que comenta exatamente CADERNO recebe no direct o link do Caderno do Vendedor Blindado
// Caderno do Vendedor + Venda Blindada (vendanaobra.com.br/c/<código>, clique gravado no Blob do
// site). Vale inclusive para quem já recebeu a amostra e para quem já conversa no direct ("toda
// pessoa que comentar"); uma vez por pessoa (campo `caderno` da conversa); SAIR/EXCLUIR respeitados.
import { randomBytes } from "node:crypto";
import * as meta from "./lib/meta.js";
import { ler, mudar, anotar, agora } from "./lib/estado.js";
import * as blindado from "./blindado.mjs";
import { lembrar } from "./lembrete.mjs";

const PALAVRA = "amostra";
const DIA = 86400e3;
const DIAS_POSTS = 90;
const DIAS_PRIVADA = 7;
const INICIO = new Date("2026-11-23T18:00:00Z");
const SITE = "https://vendanaobra.com.br/a/";
// 01/12/2026 (pedido do Diego): AMOSTRA encerrada. Fica só o CADERNO do carrossel diário.
// Desligado: a resposta a AMOSTRA e o comentário "Comenta AMOSTRA" nos Reels virais.
// Religar = trocar para true.
const AMOSTRA_LIGADA = false;
// 07/12/2026 (Diego): Blindado e Caderno também recebem o RAIO-X primeiro, pela automação 235 do ChatStart.
// Este robô não abre mais conversa nova; só completa (áudio + link) quem já estava em "aguardando".
const ABERTURAS_LIGADAS = false;
const PALAVRA_CADERNO = "caderno";
const INICIO_CADERNO = new Date("2026-11-30T16:30:00Z");
const SITE_CADERNO = "https://vendanaobra.com.br/c/";
const RESPOSTAS_PUBLICAS = ["Te mandei no direct!", "Te chamei no direct!", "Olha teu direct!", "Te mandei mensagem no direct!"];

export const norm = (t) => (t || "").normalize("NFD").replace(/\p{Mn}/gu, "").toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export function texto(codigo) {
  return [
    "Olá! Diego aqui\nVi que você pediu a amostra",
    "São os 5 passos do meu método de vendas: Atração, Conexão, Diagnóstico, Oferta e Decisão\nUma ficha de cada para você usar amanhã",
    `Aqui: ${SITE}${codigo}`,
    "Depois me conta qual passo mais trava a sua venda hoje",
  ].join("\n\n");
}

export function textoCaderno(codigo) {
  return [
    "Olá! Diego aqui\nVi que você pediu o Caderno",
    "O Caderno do Vendedor Blindado reúne o meu método de vendas em 5 passos, com as falas prontas, e o contrato que eu uso nas minhas vendas na construção. São dois materiais, entregues na mesma compra",
    `Aqui: ${SITE_CADERNO}${codigo}`,
    "Depois me conte qual parte da venda mais trava você hoje",
  ].join("\n\n");
}

const codigoNovo = () => {
  const a = "abcdefghjkmnpqrstuvwxyz23456789";
  return [...randomBytes(7)].map((b) => a[b % a.length]).join("");
};

async function comentarios(id) {
  const saida = [];
  let depois = null;
  for (;;) {
    const campos = { fields: "id,text,timestamp,from,username", limit: "50" };
    if (depois) campos.after = depois;
    const r = await meta.get(`${id}/comments`, campos);
    if (r.error) throw new Error(`comentários: ${r.error.message}`);
    saida.push(...(r.data || []));
    depois = r.paging?.cursors?.after;
    if (!r.paging?.next) return saida;
  }
}

export async function posts() {
  const campos = { fields: "id,shortcode,caption,timestamp,comments_count,media_product_type", limit: "100" };
  const lista = [];
  let r = await meta.get(`${meta.IG_ID}/media`, campos);
  for (;;) {
    if (r.error) throw new Error("lista de posts: " + r.error.message);
    lista.push(...(r.data || []));
    const ultimo = lista.at(-1);
    if (!r.paging?.next || !ultimo || Date.now() - new Date(ultimo.timestamp) > DIAS_POSTS * DIA) break;
    r = await meta.get(`${meta.IG_ID}/media`, { ...campos, after: r.paging.cursors.after });
  }
  return lista.filter((m) => Date.now() - new Date(m.timestamp) <= DIAS_POSTS * DIA && m.media_product_type !== "STORY");
}

// Devolve false quando precisa tentar de novo na próxima rodada.
async function atender(c, conta, sc, log, cont) {
  const uid = c.from?.id;
  if (!uid) return false;
  const ja = await meta.getPagina(`${meta.PAGE_ID}/conversations`, {
    platform: "instagram", user_id: uid, fields: "id,messages.limit(1){id}",
  });
  // 30/11/2026: a Meta responde erro 100/2534001 ("o dono do tópico arquivou ou excluiu esta conversa
  // ou o tópico não existe") para quem apagou a conversa antiga. Não há conversa viva para o Diego
  // conduzir, então a pessoa recebe a amostra. Antes isso virava erro e nova tentativa para sempre,
  // até o comentário passar dos 7 dias sem resposta.
  const apagada = ja.error?.error_subcode === 2534001;
  if (ja.error && !apagada) { cont.erros++; return false; }
  const conversa = (ja.data || []).some((x) => x.messages?.data?.length);
  const codigo = codigoNovo();
  let minha = false;
  await mudar("conversas.json", {}, (conv) => {
    if (conv[conta]) return false;
    conv[conta] = {
      formato: conversa ? "ja-conversa" : "amostra", post: sc, comentario: (c.text || "").slice(0, 200),
      t1: null, respondeu: null, igsid: uid, via: "amostra-actions", codigo, obs: "",
    };
    minha = true;
  }, `${conversa ? "já conversa" : "amostra"}: ${conta} (reserva)`);
  if (!minha) return true;
  if (conversa) {
    cont.ja_conversa++;
    log.push(`@${conta} (${sc}): pediu AMOSTRA, mas já tem conversa no direct: nada enviado (fica para o Diego no vno-comentarios)`);
    return true;
  }
  const env = await meta.mensagem({ comment_id: c.id }, { text: texto(codigo) });
  if (env.error) {
    cont.erros++;
    await mudar("conversas.json", {}, (conv) => { conv[conta].obs = `${agora()} amostra falhou (${env.error.message})`; }, `amostra falhou: ${conta}`);
    log.push(`@${conta} (${sc}): amostra FALHOU (${env.error.message})`);
    return true;
  }
  const pub = await meta.responderPublico(c.id, RESPOSTAS_PUBLICAS[Math.floor(Math.random() * RESPOSTAS_PUBLICAS.length)]);
  await mudar("conversas.json", {}, (conv) => {
    conv[conta].t1 = agora();
    conv[conta].resposta_publica = pub.error ? null : agora();
  }, `amostra: ${conta}`);
  cont.enviadas++;
  log.push(`@${conta} (${sc}): amostra enviada (código ${codigo})${pub.error ? `, resposta pública falhou (${pub.error.message})` : " + resposta pública"}`);
  return true;
}

// CADERNO: manda o link do Caderno do Vendedor Blindado a toda pessoa que comentou a palavra, uma vez por pessoa.
// Devolve false quando precisa tentar de novo na próxima rodada.
async function atenderCaderno(c, conta, sc, log, cont) {
  if (!c.from?.id) return false;
  const codigo = codigoNovo();
  let minha = false;
  await mudar("conversas.json", {}, (conv) => {
    if (conv[conta]?.caderno) return false;
    conv[conta] ??= {
      formato: "caderno", post: sc, comentario: (c.text || "").slice(0, 200),
      t1: null, respondeu: null, igsid: c.from.id, via: "caderno-actions", obs: "",
    };
    conv[conta].caderno = { t: null, codigo, post: sc };
    minha = true;
  }, `caderno: ${conta} (reserva)`);
  if (!minha) return true;
  const env = await meta.mensagem({ comment_id: c.id }, { text: textoCaderno(codigo) });
  if (env.error) {
    cont.erros++;
    await mudar("conversas.json", {}, (conv) => { conv[conta].caderno.obs = `${agora()} falhou (${env.error.message})`; }, `caderno falhou: ${conta}`);
    log.push(`@${conta} (${sc}): caderno FALHOU (${env.error.message})`);
    return true;
  }
  const pub = await meta.responderPublico(c.id, RESPOSTAS_PUBLICAS[Math.floor(Math.random() * RESPOSTAS_PUBLICAS.length)]);
  await mudar("conversas.json", {}, (conv) => {
    conv[conta].caderno.t = agora();
    if (conv[conta].via === "caderno-actions") conv[conta].t1 = agora();
    conv[conta].caderno.resposta_publica = pub.error ? null : agora();
  }, `caderno: ${conta}`);
  cont.cadernos++;
  log.push(`@${conta} (${sc}): caderno enviado (código ${codigo})${pub.error ? `, resposta pública falhou (${pub.error.message})` : " + resposta pública"}`);
  return true;
}

// De hora em hora: Reel dos últimos 10 dias que passou de 3.000 views ganha o comentário do
// próprio @vendanaobra chamando a palavra (frente E da estratégia). Um comentário por Reel, para
// sempre (comentados-amostra.json). Os 9 de 23/11 foram feitos à mão e já estão no arquivo.
const COMENTARIO = "Isso é um pedaço do meu método de vendas em 5 passos\n\nComenta AMOSTRA que eu te mando no direct uma ficha de cada passo, de graça";
const VIEWS_MIN = 3000;
async function comentarVirais(lista, cont) {
  if (new Date().getUTCMinutes() >= 10 && !process.env.FORCAR_VIRAIS) return;
  const { dados: feitos } = await ler("comentados-amostra.json", {});
  const novos = {};
  for (const m of lista) {
    if (m.media_product_type !== "REELS" || feitos[m.id]) continue;
    if (Date.now() - new Date(m.timestamp) > 10 * DIA) continue;
    const r = await meta.get(`${m.id}/insights`, { metric: "views" });
    const v = r.data?.[0]?.values?.[0]?.value || 0;
    if (v < VIEWS_MIN) continue;
    const c = await meta.comentar(m.id, COMENTARIO);
    if (c.error) { cont.erros++; continue; }
    novos[m.id] = `${agora()} ${m.shortcode} ${v} views`;
    cont.virais++;
  }
  if (Object.keys(novos).length) {
    await mudar("comentados-amostra.json", {}, (d) => { Object.assign(d, novos); }, "comentário AMOSTRA em viral");
    await anotar(Object.values(novos).map((x) => `comentário AMOSTRA no viral ${x}`));
  }
}

export async function rodada() {
  const cont = { posts: 0, lidos: 0, pedidos: 0, enviadas: 0, ja_conversa: 0, pedidos_caderno: 0, cadernos: 0, virais: 0, blindado_frases: 0, blindado_responderam: 0, blindado_audios: 0, erros: 0 };
  const log = [];
  const { dados: roteiros } = await ler("roteiros.json", { posts: {} });
  const naoLista = Array.isArray(roteiros.nao_enviar) ? roteiros.nao_enviar : Object.keys(roteiros.nao_enviar || {});
  const nao = new Set(naoLista.map((x) => String(x).toLowerCase().replace(/^@/, "")));
  const { dados: contagem } = await ler("contagem-amostra.json", {});
  const antes = JSON.stringify(contagem);
  let conv = null;
  const lista = await posts();
  if (AMOSTRA_LIGADA) { try { await comentarVirais(lista, cont); } catch { cont.erros++; } }
  for (const m of lista) {
    cont.posts++;
    if (!m.comments_count || contagem[m.shortcode] === m.comments_count) continue;
    cont.lidos++;
    conv ??= (await ler("conversas.json", {})).dados;
    let ok = true;
    for (const c of await comentarios(m.id)) {
      const dito = norm(c.text);
      if (blindado.postBlindado(m) && blindado.ehBlindado(c.text)) {
        if (!ABERTURAS_LIGADAS) continue;
        const conta = (c.username || "").toLowerCase();
        if (!conta || conta === "vendanaobra" || nao.has(conta) || conv[conta]?.blindado) continue;
        if (Date.now() - new Date(c.timestamp) > DIAS_PRIVADA * DIA) continue;
        if (await blindado.abrir(c, conta, m.shortcode, log, cont)) conv[conta] = { ...conv[conta], blindado: {} };
        else ok = false;
        continue;
      }
      if (dito !== PALAVRA && dito !== PALAVRA_CADERNO) continue;
      const conta = (c.username || "").toLowerCase();
      if (!conta || conta === "vendanaobra" || nao.has(conta)) continue;
      const t = new Date(c.timestamp);
      if (dito === PALAVRA_CADERNO) {
        if (!ABERTURAS_LIGADAS) continue;
        if (conv[conta]?.caderno || t < INICIO_CADERNO || Date.now() - t > DIAS_PRIVADA * DIA) continue;
        cont.pedidos_caderno++;
        if (await atenderCaderno(c, conta, m.shortcode, log, cont)) conv[conta] = { ...conv[conta], caderno: {} };
        else ok = false;
        continue;
      }
      if (!AMOSTRA_LIGADA) continue;
      if (conv[conta]) continue;
      if (t < INICIO || Date.now() - t > DIAS_PRIVADA * DIA) continue;
      cont.pedidos++;
      if (await atender(c, conta, m.shortcode, log, cont)) conv[conta] = { ...conv[conta], formato: "amostra" };
      else ok = false;
    }
    if (ok) contagem[m.shortcode] = m.comments_count;
  }
  try { await blindado.completar((await ler("conversas.json", {})).dados, log, cont); } catch { cont.erros++; }
  // Lembrete público de 2 dias do Raio-X (08/12/2026): uma vez por hora basta.
  if (new Date().getUTCMinutes() < 10) {
    try { const l = await lembrar(lista); cont.lembretes = l.lembrados; cont.erros += l.erros; } catch { cont.erros++; }
  }
  if (JSON.stringify(contagem) !== antes) {
    await mudar("contagem-amostra.json", {}, (c) => { Object.assign(c, contagem); }, "contagem amostra");
  }
  if (log.length) await anotar(log);
  return cont;
}

if (process.argv[1]?.endsWith("amostra.mjs")) {
  // Só contagens no log público do Actions.
  console.log(JSON.stringify(await rodada()));
}
