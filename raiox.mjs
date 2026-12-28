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

// Uma solução por pergunta (27/12/2026, pedido do Diego: didática, com o conteúdo do Caderno e a página certa). Ordem no direct:
// 1. nota e dor · 2. passo a passo e onde está no Método · 3. só então a oferta com o link.
// As páginas são as do PDF Caderno-dos-5-Passos.pdf de 97 páginas (o PDF não tem número impresso: é a página que o leitor mostra).
// Caderno regerado = conferir `onde` de novo. Cada mensagem do direct aceita no máximo 1.000 bytes.
const SOLUCAO = [
  { dor: "Arquiteto e engenheiro ainda chegam por sorte.\n\nQuem especifica a obra indica primeiro quem já conhece e em quem confia. Sem contato antes, a tua empresa só entra para comparar preço.",
    passos: [
      "Olha os últimos projetos dele e acha um que combine com o que a tua empresa vende.",
      "Manda um áudio curto: chama pelo nome e comenta esse projeto. Texto parece propaganda. Áudio a pessoa ouve, para saber do que se trata.",
      "Pede o WhatsApp e abre assim: \"Não estou entrando em contato para apresentar produtos nem para fazer uma proposta comercial.\"",
      "Na primeira visita, vai de mãos livres, sem amostra. Os 15 minutos iniciais são para conhecer a carreira, os projetos e as dores dele." ],
    hoje: "escolhe um arquiteto e grava o primeiro áudio.",
    onde: "capítulo 8, \"Atração e conexão: os primeiros minutos\", páginas 32 e 33" },
  { dor: "A venda fecha e a indicação fica para depois.\n\nO cliente que acabou de confiar no teu trabalho é quem mais pode trazer outro, e essa hora passa rápido.",
    passos: [
      "Pede logo depois do sim. É quando o cliente sente alívio por ter decidido bem. Depois da instalação, a tua empresa já saiu da cabeça dele.",
      "Fala assim: \"Já que eu ajudei você a tomar essa decisão, agora preciso da sua ajuda: me indique duas pessoas que estejam construindo.\"",
      "Anota o nome e pergunta: \"Posso falar em seu nome?\"",
      "Depois, conta para ele como foi. Quem indica quer saber que não se queimou." ],
    hoje: "liga para o último cliente que fechou e pede as duas indicações.",
    onde: "capítulo 15, \"Depois do sim: indicação e a carteira de quem especifica\", página 64" },
  { dor: "O \"quanto custa?\" é respondido só com o preço ou com o pedido das medidas.\n\nSem conversa, o cliente só tem o número para comparar, e sempre existe alguém mais barato.",
    passos: [
      "Primeiro, mostra quem vai atender: \"Recebi seu contato e sou o especialista que vai ajudar você com esse item na sua obra.\"",
      "Antes do número, pergunta da obra: \"Em que fase está a obra? O que é prioridade para você nessa escolha?\"",
      "Pede a ligação: \"Você tem 5 minutos para eu ligar agora?\"",
      "As medidas vêm depois da conversa. Pedir a medida na primeira frase é o jeito mais rápido de virar tabela de preço." ],
    hoje: "salva essas frases no WhatsApp e usa no próximo \"quanto custa?\".",
    onde: "capítulo 8, \"Atração e conexão: os primeiros minutos\", páginas 31 e 33, e as perguntas no capítulo 9, página 36" },
  { dor: "Todo mundo ouve a mesma conversa.\n\nO mesmo produto tem um significado para cada pessoa da obra, e falar a língua errada custa a venda.",
    passos: [
      "Com o cliente final, fala de tranquilidade. Ele tem medo de errar e precisa ser conduzido.",
      "Com o arquiteto, fala de estética e de respeito ao projeto. Pergunta: \"Qual foi a sua inspiração?\"",
      "Com o engenheiro, fala de norma, laudo e prazo cumprido. Aparência fica em segundo plano.",
      "Com a construtora, fala de custo, prazo e documentação em dia. Pergunta como querem receber a proposta e entrega exatamente assim." ],
    hoje: "pega a tua maior negociação e escreve, ao lado de cada pessoa, o que ela teme e se ela decide.",
    onde: "capítulo 5, \"Quem é quem na obra\", páginas 21 e 22, e a tabela de cada um no capítulo 6, páginas 24 a 26" },
  { dor: "A visita termina com a medida e pouco mais.\n\nA medida qualquer um tira. Sem saber o que pesa na decisão, a proposta vai no escuro.",
    passos: [
      "Para que é: o uso real daquele ambiente.",
      "O prazo real: quando precisa estar instalado e o que acontece se não estiver.",
      "Quem mais decide: assim ninguém aparece no fim com \"preciso falar com a minha esposa\".",
      "O que não agradou antes, com outros fornecedores.",
      "O que não pode acontecer: esse é o medo dele, e é isso que a tua proposta vai responder." ],
    abre: "Só sai da obra com estas 5 respostas:",
    hoje: "na próxima visita, pergunta \"o que mais preocupa você ao escolher um fornecedor?\" e escuta até o fim.",
    onde: "capítulo 9, \"Diagnóstico: as perguntas obrigatórias\", páginas 36 e 37" },
  { dor: "Quem apressa recebe o preço antes de contar o prazo.\n\nO teu número vira mais uma linha na comparação, e quem só levantava preço some.",
    passos: [
      "Aceita e devolve uma pergunta: \"Mando, sim. Só me ajuda numa coisa: até quando você pretende tomar essa decisão?\"",
      "Se o prazo é curto, pede 15 minutos para apresentar a proposta hoje ou amanhã.",
      "Se é para daqui a meses, não precisa correr. O cliente ainda está pesquisando.",
      "Confirma quem decide: \"Você decide sozinho ou consulta alguém?\" Quem participa da decisão precisa estar na apresentação." ],
    hoje: "pega os orçamentos que pediram com urgência e pergunta a cada cliente até quando ele decide.",
    onde: "capítulo 16, \"Trocar, combinar por escrito e aprender com o não\", página 68, e as perguntas no capítulo 9, página 36" },
  { dor: "A proposta chega em PDF, sem ninguém apresentar.\n\nO cliente olha só o total e encaminha para o concorrente com a frase \"consegue fazer por menos?\".",
    passos: [
      "Quando pedirem o PDF, oferece data: \"São 15 minutos: eu mostro o que cada item cobre e você decide com todas as informações. Amanhã de manhã ou quinta à tarde?\"",
      "Chama quem decide junto, para ninguém ficar com meia informação.",
      "Começa repetindo o que ele disse que é prioridade. Depois, mostra a solução ambiente a ambiente.",
      "O preço vem no fim, dito com calma. Depois dele, silêncio." ],
    hoje: "escolhe uma proposta que já foi em PDF e marca os 15 minutos.",
    onde: "capítulo 10, \"A proposta não vai por WhatsApp\", páginas 40 e 41, e o roteiro minuto a minuto na página 81" },
  { dor: "O preço aparece antes do valor.\n\nO cliente só olha o preço quando a proposta só tem o preço para ele olhar.",
    passos: [
      "Abre pelo problema que a proposta resolve, com as palavras que o cliente usou.",
      "Liga cada item a uma consequência: \"este é o armário que não empena na área de serviço\".",
      "Escreve o que inclui e o que não inclui. É a linha que mais evita briga depois.",
      "Põe o prazo com data, a garantia e o nome de quem responde se der problema.",
      "Só então mostra o preço." ],
    hoje: "abre a tua última proposta e escreve no topo o problema que ela resolve.",
    onde: "capítulo 10, \"A proposta não vai por WhatsApp\", página 41, com os 7 itens que vão além do preço" },
  { dor: "O desconto sai sem nada em troca.\n\nEle sai inteiro da margem. Num contrato de R$ 50 mil com margem de 47%, dar 10% de desconto leva 21% do lucro.",
    passos: [
      "Diz o preço e conta até 8 em silêncio. O desconto que ninguém pediu costuma sair nessa pausa.",
      "Se ele pedir, evita tanto o \"não\" quanto o \"consigo\" sem condição. Diz: \"Consigo, desde que eu mexa no escopo ou no prazo.\"",
      "Pede algo de volta: prazo de entrega maior, pagamento à vista ou fechamento hoje.",
      "Antes de ceder, confirma: \"Se eu conseguir o que você falou, então fechamos?\" Se ele disser que não, a condição deixa de existir." ],
    hoje: "calcula quanto 5% de desconto tira do teu lucro numa venda média.",
    onde: "capítulo 11, \"Preço, silêncio e a conta do desconto\", páginas 44 a 46, com a tabela do que pedir em troca" },
  { dor: "O \"vou pensar\" fica solto.\n\nIsso não é um não: é falta de próximo passo. O cliente tem obra, trabalho e família, e lembrar da tua proposta não é tarefa dele.",
    passos: [
      "Pergunta: \"Posso perguntar o que ainda está em aberto?\" A primeira coisa que ele falar é a objeção real.",
      "Trata só essa: preço, outra pessoa, prazo ou insegurança técnica. Cada uma pede uma resposta diferente.",
      "Marca o retorno na hora: \"Quanto tempo você precisa para pensar? Vamos deixar agendado: quinta às 10h eu ligo.\"",
      "No dia, quem liga é a tua empresa, com uma informação nova. Nada de \"e aí, pensou?\"." ],
    hoje: "lista as propostas sem data de retorno e marca a primeira.",
    onde: "capítulo 12, \"As seis objeções que você vai ouvir\", página 49, e o retorno no capítulo 14, páginas 60 e 61" },
];

// Nunca dizer que o Caderno tem "frases prontas" (Diego, 27/12/2026: tira valor). O argumento é que ele usa o método em todas as negociações.
const OFERTA = "O Método Venda Blindada é o método que eu uso em todas as minhas negociações.\n\n" +
  "São os 5 passos da venda, do primeiro contato ao fechamento, e o contrato que deixa por escrito tudo o que foi combinado com o cliente.\n\n" +
  `Se fizer sentido para a tua empresa, é só abrir aqui:\n\n${LINK_METODO}`;
const passoAPasso = (s) => `${s.abre || "Faz assim:"}\n\n${s.passos.map((p, i) => `${i + 1}. ${p}`).join("\n\n")}\n\nPara começar hoje: ${s.hoje}`;

const ondeEsta = (s) => `Esse passo a passo está no Método Venda Blindada, dentro do Caderno dos 5 Passos: ${s.onde}.`;

// Quatro mensagens, nesta ordem. Pelo Chrome vão uma a uma também (o direct não aceita mais de 1.000 caracteres por mensagem).
export function solucao(digitos) {
  const d = calcular(digitos);
  if (d.cheio) return [
    "Vi o teu Raio-X: nota 100.\n\nO teu processo está de pé nos 5 passos. O próximo ganho está em não deixar nenhuma proposta parada.",
    "Faz assim, uma vez por semana:\n\n1. Lista todas as negociações abertas.\n\n2. Confere se cada uma tem a data do próximo contato. Negociação sem data é negociação abandonada.\n\n" +
      "3. Em cada retorno, leva uma informação nova. Nada de \"e aí, pensou?\".",
    "Essa rotina está no Método Venda Blindada, dentro do Caderno dos 5 Passos: capítulo 14, \"Follow-up: o cliente não some, a negociação morre\", páginas 60 e 61.",
    OFERTA,
  ];
  const s = SOLUCAO[d.pior];
  return [
    `Vi o teu Raio-X: nota ${d.nota} de 100.\n\nO ponto que mais te custa está no passo ${d.gargalo}.\n\n${s.dor}`,
    passoAPasso(s),
    ondeEsta(s),
    OFERTA,
  ];
}

// Quem digita a nota no direct em vez de abrir o link só dele: a mesma solução, pelo passo que a pessoa citou ou pela faixa da nota.
export function solucaoNota(n, passo) {
  const i = { Atração: 0, Conexão: 2, Diagnóstico: 4, Oferta: 6, Decisão: 9 }[passo];
  const s = SOLUCAO[i];
  return [`Obrigado por contar: nota ${n} de 100.\n\nO ponto para atacar primeiro está no passo ${passo}.\n\n${s.dor}`, passoAPasso(s), ondeEsta(s), OFERTA];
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
