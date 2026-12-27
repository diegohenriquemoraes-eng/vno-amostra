// Raio-X de quem veio do direct (27/12/2026, pedido do Diego): cada pessoa recebe um link só dela, vendanaobra.com.br/x/<código>.
// O site grava no Blob privado o clique (raiox/<código>/c-<hora>.txt) e as respostas (raiox/<código>/r-<10 dígitos>-<hora>.txt).
// Aqui o robô lê, calcula a nota e escreve a solução para o ponto mais fraco. Mesma régua do site (lp-vendanaobra,
// src/routes/raio-x.tsx: ordem das perguntas, desempate e pior pergunta). Mudou lá, muda aqui.
import { randomInt } from "node:crypto";

const LETRAS = "abcdefghjkmnpqrstuvwxyz23456789";
export const novoCodigo = () => Array.from({ length: 8 }, () => LETRAS[randomInt(LETRAS.length)]).join("");
export const linkRaioX = (cod) => `https://vendanaobra.com.br/x/${cod}`;
export const TXT_FIM = "São 10 perguntas. Assim que terminar, eu te mando aqui a solução para o teu ponto mais fraco.";
export const TXT_LINK = "Aqui está o teu Raio-X.\n\n" + TXT_FIM + "\n\nÉ só tocar no botão 👇";
export const TXT_LEMBRETE = "Oi! Deu certo fazer o Raio-X?\n\nSão 10 perguntas, e assim que terminar eu te mando aqui a solução para o teu ponto mais fraco.";
export const botaoRaioX = (text, cod) => ({ attachment: { type: "template", payload: { template_type: "button", text,
  buttons: [{ type: "web_url", url: linkRaioX(cod), title: "Fazer o Raio-X" }] } } });
export const LINK_METODO = "https://vendanaobra.com.br/metodo-venda-blindada?src=direct";

const PASSO = ["Atração", "Atração", "Conexão", "Conexão", "Diagnóstico", "Diagnóstico", "Oferta", "Oferta", "Decisão", "Decisão"];
const DESEMPATE = ["Decisão", "Oferta", "Diagnóstico", "Conexão", "Atração"];

export function calcular(digitos) {
  const p = [...digitos].map((d) => Number(d) * 5);
  const soma = {};
  p.forEach((v, i) => { soma[PASSO[i]] = (soma[PASSO[i]] || 0) + v; });
  const menor = Math.min(...Object.values(soma));
  const gargalo = DESEMPATE.find((g) => soma[g] === menor);
  let pior = -1;
  p.forEach((v, i) => { if (PASSO[i] === gargalo && (pior < 0 || v <= p[pior])) pior = i; });
  return { nota: p.reduce((a, b) => a + b, 0), gargalo, pior, cheio: menor === 20 };
}

// Uma solução por pergunta: a dor, o que fazer e a parte do Método que resolve (textos do próprio Raio-X)
const SOLUCAO = [
  ["arquiteto e engenheiro ainda chegam por sorte, e quem especifica a obra escolhe o fornecedor antes de o cliente pedir orçamento",
    "Monta a lista dos arquitetos e engenheiros das tuas obras e procura um por semana perguntando da obra dele, sem oferecer nada.",
    "a prospecção de arquiteto e engenheiro em 5 etapas, até o primeiro áudio"],
  ["a venda fecha e a indicação fica para depois, justo com o cliente que acabou de confiar no teu trabalho",
    "No fechamento, fala assim: \"já que te ajudei a decidir, me indica duas pessoas que estejam construindo?\"",
    "o momento certo de pedir as duas indicações"],
  ["o \"quanto custa?\" é respondido com tabela ou medida, e orçamento sem conversa vira só número para comparar",
    "Antes de qualquer número, pergunta: \"me conta da obra: em que fase está e o que é mais importante para você nessa parte?\" Depois, pede 5 minutos de ligação.",
    "como abrir a conversa com quem chega pelo site, por indicação ou pela loja"],
  ["todo mundo ouve a mesma conversa, e cada um decide por um motivo diferente",
    "Antes de falar, vê quem está do outro lado: técnica com o engenheiro, estética com o arquiteto, prazo e custo com a construtora e confiança com o cliente final.",
    "as 4 linguagens e como falar com cada um deles"],
  ["a visita termina só com a medida, e a proposta vai no escuro",
    "Só sai da obra com 5 respostas: para que é, prazo real, quem mais decide, o que não agradou antes e o que não pode acontecer.",
    "as 8 perguntas obrigatórias de qualquer visita"],
  ["quem apressa recebe o preço na hora, e o teu número vira mais uma linha na comparação",
    "Antes de mandar, pergunta: \"até quando você pretende tomar essa decisão?\" Prazo curto, marca a apresentação. Prazo longo, não corre.",
    "o que fazer com cada resposta de quem pede preço com urgência"],
  ["a proposta chega em PDF, sem apresentação, e o cliente usa o teu preço para apertar o concorrente",
    "Pede 15 minutos antes de mandar o arquivo: \"tem 3 pontos técnicos que num PDF se perdem\".",
    "o roteiro da apresentação da proposta em 15 minutos"],
  ["o preço aparece antes do valor, e sobra só o número para comparar",
    "Abre a proposta pelo que o cliente disse que precisa resolver, pelo risco que a escolha evita e pela garantia. O preço vem por último.",
    "os 7 pontos que a tua proposta mostra além dos itens e do preço"],
  ["o desconto sai sem nada em troca, e ele sai inteiro da tua margem",
    "Troca em vez de dar: \"se eu conseguir, a gente fecha agora?\" Pede entrada maior, prazo ou menos parcelas.",
    "desconto e parcela como moeda de troca, com a conta pronta"],
  ["o \"vou pensar\" fica solto, e a venda depende de o cliente lembrar do teu contato",
    "Responde: \"eu no seu lugar também faria. O que você espera encontrar lá que não encontrou aqui?\" Depois, já marca o dia e a hora do retorno.",
    "as 6 objeções da obra e o retorno sempre com informação nova"],
];

// Dois textos: a solução e o Método com o link. Pelo Chrome os dois vão na mesma mensagem.
export function solucao(digitos) {
  const d = calcular(digitos);
  const [dor, faz, metodo] = SOLUCAO[d.pior];
  if (d.cheio) return [
    "Vi o teu Raio-X: nota 100.\n\nO teu processo está de pé nos 5 passos. O próximo ganho está em proteger as vendas que a tua empresa já faz bem.",
    `No Método Venda Blindada estão o roteiro de cada passo e o contrato que eu uso nas minhas negociações:\n\n${LINK_METODO}`,
  ];
  return [
    `Vi o teu Raio-X: nota ${d.nota} de 100.\n\nO ponto que mais te custa está no passo ${d.gargalo}: ${dor}.\n\n${faz}`,
    `Essa parte está pronta no Método Venda Blindada: ${metodo}. Vai junto o contrato que eu uso nas minhas negociações.\n\n${LINK_METODO}`,
  ];
}

// {código: {cliques, resp, em}} de tudo que o site gravou. null = não deu para ler agora.
export async function lerBlob(token = process.env.BLOB_TOKEN) {
  if (!token) return null;
  const out = {};
  let cursor = null;
  do {
    const q = new URLSearchParams({ prefix: "raiox/", limit: "1000", ...(cursor && { cursor }) });
    const r = await fetch(`https://vercel.com/api/blob/?${q}`, { headers: { authorization: `Bearer ${token}`, "x-api-version": "12" } });
    if (!r.ok) return null;
    const j = await r.json();
    for (const b of j.blobs || []) {
      const [, cod, arq] = b.pathname.split("/");
      const x = (out[cod] ??= { cliques: 0, resp: null, em: 0 });
      const m = arq.match(/^r-([012]{10})-(\d+)\.txt$/);
      if (!m) x.cliques++;
      else if (Number(m[2]) > x.em) { x.resp = m[1]; x.em = Number(m[2]); }
    }
    cursor = j.hasMore ? j.cursor : null;
  } while (cursor);
  return out;
}
