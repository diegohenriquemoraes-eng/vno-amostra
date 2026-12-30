# vno-amostra — robô da palavra CADERNO do @vendanaobra (AMOSTRA encerrada em 01/12/2026)

> **30/12/2026, 18h30, ordem do Diego: COMENTÁRIOS NOS VÍDEOS DELE E DIRECT AGORA SÃO DO MUSE (agente de IA da Meta).** Desligados, nada apagado:
> workflow **Direct do convite** (`comentarios-ig.mjs` + `direct-convite.mjs`; rodada em curso cancelada), tarefa local `direct-raiox-vno`, automações
> 235/236/238/258 e agente Diego 27297 do ChatStart. AMOSTRA, OUTRAS REDES e Responder comentarios já estavam desligados.
> **CONTINUA LIGADA só a retribuição em outros perfis:** tarefa local `retribuir-comentarios-vno` + `retribuir.py` (50 por dia).
> Efeito: quem terminar o Raio-X por link já enviado NÃO recebe mais a solução no direct, embora a tela do `/raio-x` ainda diga que recebe.
> Religar só com ordem do Diego: `gh workflow enable direct-convite.yml` + `gh workflow run direct-convite.yml`, reativar a tarefa e os PUT do ChatStart.
> Os blocos abaixo sobre comentários próprios e direct são histórico; os de retribuição valem.
> **Medido em 30/12 (retribuição):** 196 feitos, 174 pulados (47% das visitas; a maioria por perfil fechado, sem post ou post velho), 700 na fila; 10 dos 196
> voltaram a comentar em dia posterior; 73 pessoas que comentaram desde 26/12 não estão na fila (ela não se renova); nenhum comentário levou pergunta.
> Visitas ao perfil: 41 a 50 por dia de 23 a 25/12, 82 a 107 de 27 a 29/12 (não prova causa: Natal e Reels também pesam).
> **Melhorias NO AR desde 30/12/2026, 18h50 (aprovadas pelo Diego: ideias 1 a 5 e 7; a 6, segunda visita, ficou de fora):**
> 1) `atualizar` põe na fila quem comentou nos últimos 4 dias (até 3 dias = passa na frente); 2) filtro pela API, 20 perfis por hora: profissional parado sai,
> construção vai para a frente (conta pessoal ou fechada a API não mostra, só o Chrome); 3) teste pergunta x elogio, grupo fixo por conta (hash);
> 4) `ler-notificacoes.js` + `reacoes` + `revisar` + `resposta`: quem curtiu ou respondeu, e uma resposta nossa por pessoa; 5) `semana`, tarefa local
> `placar-outros-perfis-vno`, sexta por volta das 9h20; 7) perfis grandes (`GRANDES`, 16 contas), 1 por rodada, até 3 por dia, mesma conta só depois de 4 dias.
> Teto de 50 por dia SOMA pessoas, perfis grandes e respostas. Conclusão do teste a partir de 08/01/2027, com 80 ou mais em cada grupo.
> **Armadilhas:** o painel de notificações só guarda cerca de 3 horas (ler em toda rodada; à noite perde-se parte); a aba "Comentários" dele só traz os nossos
> posts, a resposta em post alheio aparece em "Tudo" como "mencionou você"; há contas que começam com "_", então chave interna do `retribuir.json` se
> confere pela lista `META`, nunca pelo sublinhado. Testar sem gravar: `--seco`.

> **26/12/2026: comentários do Instagram agora são deste robô (`comentarios-ig.mjs`), no lugar do ChatStart.** O ChatStart foi
> desligado em 15/12 (ordem do Diego) e, religado em 21/12, nunca mais executou nada (automações ligadas, "conectada: true", zero execuções). O workflow **Direct do convite** roda em
> ciclo (cerca de 3 min entre voltas) e faz tudo pela Graph API: palavra do vídeo → convite do Raio-X no direct + "te chamei no direct!"; demais comentários e
> réplicas → IA da Groq com `treino-instagram.txt` (repo privado; mudou o treino do ChatStart, copiar para lá) e trava (`trava.mjs`).
> SIM → Raio-X → nota → Método continua no `direct-convite.mjs`. Regras: age 4 min depois do comentário e só se o @vendanaobra não
> respondeu (não dobra com o ChatStart se ele voltar); um convite por pessoa a cada 24 h; prazo de 7 dias da Meta; até 3 respostas nossas
> por conversa pública. Palavra nova: `PALAVRAS` (lembrete.mjs) ou `EXTRAS` (comentarios-ig.mjs). Estado: `comentarios-ig.json`.
> 26/12, 22h47: as 77 pendências (34 convites) foram atendidas. A IA gratuita da Groq tem limite por minuto: o robô espera e tenta de novo; comentário só
> com emoji não usa a IA. Prova da IA sem publicar: workflow "Teste da IA dos comentários". **Mudou o código? A rodada em ciclo usa o antigo por até 5h30:**
> cancelar a rodada em curso, que a próxima nasce sozinha com o código novo.
> **Comentar em OUTROS perfis (pedido do Diego, 26/12):** a API não permite; é pelo Chrome, logado como @vendanaobra. Feito em 26/12: 7 comentários aprovados
> em perfis grandes (Mãos à Obra saiu da lista) e 11 em **retribuição** a quem comentou nos nossos vídeos desde 01/09 (1.071 pessoas; fila em `retribuir.json`,
> repo privado). Regras do Diego: uma vez por pessoa, no último post dela, depois de VER o post; não precisa falar de vendas; foto particular = só emoji sóbrio
> (nunca foguinho, coração ou olhinhos); sempre profissional. Post que não dá para entender: pular. Pausa de uns 25 s entre um e outro, poucos por dia; aviso de
> bloqueio do Instagram = parar na hora. **Armadilha:** 60 leituras pela Business Discovery gastaram 56% da cota da API, a mesma deste robô: no máximo 20 por hora.
> **Rotina diária (aprovada pelo Diego em 26/12; 50 por dia desde 27/12, decisão dele):** tarefa agendada local `retribuir-comentarios-vno`, 9h37, 11h37, 14h37,
> 17h37 e 19h37, até 10 por vez, pelo menos 3 min entre um e outro (`retribuir.py`: proximos, marcar, bloqueio, placar). Precisa do notebook ligado e do Chrome
> logado. Pesquisa de 27/12: não há limite oficial; blogs falam em 100 a 150 por dia e 8 a 14 por hora em conta antiga; o risco maior é a automação em si.
> **Convite com botão (27/12, modelo do Thiago Concer; aceito pela Meta no teste real de 0h41):** a resposta privada leva o botão "Fazer o Raio-X" com link só da pessoa,
> `vendanaobra.com.br/x/<código>` (rota `x.$codigo.ts` do lp-vendanaobra). Botão recusado = convite antigo em texto. No estado, `botao: true`.
> **Nota lida sozinha (27/12, pedido do Diego):** o site grava no Blob o clique e as 10 respostas; `raiox.mjs` calcula a nota e escreve a solução do ponto mais fraco (10 textos
> fixos, um por pergunta, sem IA) + o link do Método. Mudou pergunta no Raio-X, muda `raiox.mjs`. O `direct-convite.mjs` manda 2 min depois de a pessoa terminar.
> **Limite da Meta:** tocar em link não abre a janela de 24 h, só mensagem da pessoa abre. Quem nunca escreveu entra em `fila: "solucao"` e recebe pelo Chrome.
> **Cobrança de 24 h (27/12):** quem não respondeu nem fez o Raio-X recebe UM "Oi! Deu certo?" pelo Chrome. Tarefa local `direct-raiox-vno` (10h22, 13h22, 16h22, 20h22,
> 22h22; até 8 por vez, 30 por dia), fila em `cobranca.mjs` (proximos, marcar, placar). Aviso do Instagram para as duas rotinas (`retribuir.py bloqueio`).
> **Solução didática (27/12 à noite, pedido do Diego):** 4 mensagens: nota e dor, passo a passo do Caderno com uma tarefa para hoje, capítulo e página do Método, e só então a oferta com o link.
> Textos e páginas em `raiox.mjs` (`SOLUCAO`, `onde`), conferidos no PDF de 97 páginas (`Desktop\Venda na Obra\Caderno-Construcao\Caderno-dos-5-Passos.pdf`). **Caderno regerado = conferir as páginas de novo.**
> **Nunca dizer que o Caderno tem "frases prontas"** (Diego: tira valor). Reforçar que é o método que ele usa em todas as negociações.
> Falhou no meio: `parte` no estado guarda quantas saíram e o resto continua dali.
> **VALE AGORA (23h23 de 27/12, aprovado pelo Diego): voltou o convite de um toque, "Quero o Raio-X"** (`toque: "todos"` no `roteiros.json` privado). Medido em 27/12: um toque = 7 receberam,
> 5 tocaram, 2 terminaram; link na 1ª mensagem = 16 receberam, 2 tocaram, 0 terminou (muitos só à noite). Conferir de novo em 03/01/2027.
> **De 10h23 de 27/12 até 23h23 de 27/12 (desligado): a 1ª mensagem levava o botão "Fazer o Raio-X" com o link** (`conviteBotao`), sem pedir SIM nem toque antes. A chave `toque` tinha saído do
> `roteiros.json` privado. Custo: tocar em link não abre a janela, então a solução de quem não escreveu sai pelo Chrome (`fila: "solucao"`, tarefa `direct-raiox-vno`).
> Números do convite de um toque, de 1h27 a 10h23: 7 seguidores receberam, 4 tocaram e 2 terminaram o Raio-X. Comparar com o botão de link em 03/01/2027.
> **Convite de um toque, como funciona (no ar):** `conviteToque`, quick reply "Quero o Raio-X". O toque vira mensagem da pessoa e abre a
> janela: link e solução saem pela nuvem, sem o Chrome. Chave: `toque: "todos"` no `roteiros.json` privado (lista de contas = só elas, sem espera nem trava de 24 h; apagar =
> volta o botão de link). Teste real: comentário 1h14, convite 1h18, toque 1h19, link 1h20, perguntas prontas 1h23, solução 1h27.
> **Link em botão (27/12):** depois do SIM ou do toque, o link e o lembrete de 23 h vão numa mensagem só com o botão "Fazer o Raio-X" (`botaoRaioX`); recusado = texto.
> **Régua em 03/01/2027:** de quem recebeu com `toque: true` no `direct-convite/estado.json`, quantos têm `link` (tocaram) e quantos têm `resp` (terminaram), contra os 34 do convite antigo de 26/12.
> Teste sem enviar: `node comentarios-ig.mjs --seco`. Desligar: `gh workflow disable direct-convite.yml` (para também o SIM) e cancelar a rodada em curso.

> **15/12/2026, ordem do Diego: ROBÔ DESLIGADO.** Workflows AMOSTRA (CADERNO, BLINDADO e lembrete público do Raio-X no
> Instagram), OUTRAS REDES (YouTube e TikTok) e Responder comentarios em `disabled_manually` (`gh workflow disable`); nada
> apagado. As automações 235/236/238 e o agente Diego do ChatStart foram desligados no mesmo dia. Religar: `gh workflow enable <arquivo>.yml`.
> O resto deste arquivo é o desenho de quando estava no ar.

> **01/12/2026, pedido do Diego:** a AMOSTRA foi encerrada. O robô só responde CADERNO (carrossel diário).
> Desligados: a resposta a AMOSTRA e o comentário "Comenta AMOSTRA" nos Reels virais (`AMOSTRA_LIGADA = false` em `amostra.mjs`)
> e o workflow "Placar AMOSTRA". O resto deste arquivo descreve o desenho de 23/11 a 30/11.

Desde 23/11/2026 (estratégia "seguidor novo → Caderno", aprovada pelo Diego). Quem comenta
exatamente **AMOSTRA** em post de até 90 dias recebe, por resposta privada, o link
`vendanaobra.com.br/a/<código>` (amostra grátis dos 5 passos, clique gravado no Blob do site) e
"Te mandei no direct!" em público. A cada 10 min no GitHub Actions (repo PÚBLICO = minutos grátis).

> **Preço (07/12/2026, Diego):** não existe mais Caderno separado. Quem pergunta o valor recebe o do combo, os 2 itens juntos (Caderno do Vendedor + Venda Blindada): **R$ 69,90** (desde 26/12/2026; era R$ 97,50), pagamento único, em https://vendanaobra.com.br/metodo-venda-blindada (o /caderno redireciona para lá).

> **05/12/2026, pedido do Diego: terceira palavra, BLINDADO (`blindado.mjs`), roda na nuvem por dias.** Quem comenta BLINDADO
> ou variação (brindado, blinda, brindando, blindada; nunca "brinde") no Reel "Terminando eu faço o pix" (id 17935867014167860,
> `POSTS_FIXOS`) ou em post cuja legenda tenha "blindad", em até 7 dias: 1) resposta privada "Oi! Tudo bem? Diego aqui, vou te
> enviar um áudio" com botão "Pode mandar" + "Te chamei no direct!" no comentário; 2) quando a pessoa responde no direct (botão
> ou qualquer texto), o robô manda o áudio do Diego em 2 partes, igual ao Chrome (`blindado-e1d10c41de-1.m4a` e `-2.m4a`,
> hospedados no projeto vno-direct da Vercel) e o link https://vendanaobra.com.br/caderno. Duas etapas porque a resposta privada
> libera UMA mensagem só. Campo `blindado.fase` da conversa: aguardando → completo. Os 23 atendidos à mão pelo Chrome em
> 05/12 estão marcados `via: manual-claude`. Desligar: tirar o id de `POSTS_FIXOS`. Trocar o áudio: novo arquivo em
> `vno-direct/public/audio/`, deploy da Vercel e mudar `AUDIOS`.
> **Diego não quer espera (05/12):** com o notebook ligado e o Claude aberto, `vno-direct/live/vigia-blindado.mjs` acorda o Claude
> quando surge alguém em `aguardando`, e ele completa NA HORA pelo Chrome (2 áudios + link) e marca `completo`. Sem notebook, só a nuvem
> (completa quando a pessoa responde). Conta que não aceita mensagem nova fica `so-frase`. Conferir tudo: `node auditoria-blindado.mjs`.

- **30/11/2026: segunda palavra, CADERNO** (pedido do Diego). O carrossel diário das 12h20 (`canteiro-stories\carrossel_viral.py`,
  `CTA_CADERNO`) fecha com "Comenta CADERNO" no último slide e na legenda, no lugar de AMOSTRA. Quem comenta exatamente
  CADERNO recebe por resposta privada o link do Método Venda Blindada (ex-Caderno do Vendedor Blindado; caderno + contrato) (`vendanaobra.com.br/c/<código>`,
  clique no Blob em `cliques/<código>/`) e "Te mandei no direct!" em público. **Toda pessoa**: inclusive quem já recebeu a
  amostra e quem já conversa no direct; uma vez por pessoa (campo `caderno` da conversa; conversa nova nasce com
  `via: caderno-actions`); SAIR/EXCLUIR respeitados; só comentário feito depois de 30/11 13h30. Preço nunca no direct.
  Os Reels continuam com AMOSTRA (fala, legenda e comentário nos virais): o Diego pediu a troca só nos carrosséis.
  O placar de sexta ganhou as linhas "CADERNO atendidos" e "Abriram o link do Método Venda Blindada".
- Na bio (vendanaobra.com.br), desde 24/11/2026 a amostra NÃO tem card nem link: o card do Caderno (1º) leva só
  à LP /caderno, e as 5 fichas moram dentro dela (seção #amostra, depois dos 5 passos). A /amostra segue no ar
  para o robô. Toques da bio na /amostra vão a zero; comparar pela venda do Caderno.
- O robô de abertura (`Projetos\vno-direct`) continua PAUSADO; este só atende AMOSTRA.
- Uma vez por pessoa para sempre (mesmo `conversas.json` do vno-direct); quem já conversa no
  direct não recebe (fica para o Diego no app vno-comentarios); SAIR/EXCLUIR respeitados.
- Preço nunca no direct. Quem responde é o Diego, por áudio.
- **Log do Actions é público: só contagens.** Detalhe no repo privado `vno-direct-estado`
  (`conversas.json` com `via: amostra-actions` e `codigo`, `contagem-amostra.json`, `log/`).
- Segredos do repo: `META_TOKEN` (token de sistema, cópia em `%APPDATA%\vno-direct-segredos\`),
  `GH_PAT` (`gh auth token`).
- Desligar: `gh workflow disable AMOSTRA -R diegohenriquemoraes-eng/vno-amostra`.
- Rodar à mão: `gh workflow run AMOSTRA -R diegohenriquemoraes-eng/vno-amostra`.
- De hora em hora (minuto < 10 UTC), Reel dos últimos 10 dias acima de 3.000 views ganha o comentário "Comenta AMOSTRA..." do @vendanaobra, uma vez (`comentados-amostra.json`).
- **Placar de sexta** (`placar.mjs`, 09h BRT): funil da semana em `placar/AAAA-MM-DD.md` no repo privado vno-direct-estado (Instagram, robô, cliques da amostra pelo Blob do site com o segredo `BLOB_TOKEN`, vendas pela base do ecossistema-vno). Linha de base 16-23/11: 607 visitas, 3 toques no link (0,5%), 0 Caderno.
- `lib/meta.js` (+ `comentar`) e `lib/estado.js` são cópias do vno-direct.
- **Gatilho desde 30/11/2026: cron-job.org, de 10 em 10 minutos** (job "vno-amostra (AMOSTRA e CADERNO @vendanaobra)", conta do
  Diego) → `https://vno-direct.vercel.app/api/acordar` (`Projetosno-directpicordar.js`), que dispara este workflow por
  `workflow_dispatch` com o `GH_TOKEN` da Vercel. Só dispara se a última rodada começou há mais de 8 minutos; sem segredo na URL.
  Motivo: o cron "a cada 10 min" do GitHub rodava umas 3 vezes por dia (27 a 30/11) e o direct demorava horas. O `schedule`
  do `amostra.yml` ficou como rede de segurança. Desligar o robô: desativar o job no cron-job.org E o workflow.
- **Erro 100/2534001 da Meta (corrigido em 30/11/2026):** para quem apagou a conversa antiga com o @vendanaobra, a consulta
  de conversa responde "o dono do tópico arquivou ou excluiu esta conversa ou o tópico não existe". O robô tratava como
  falha e tentava de novo para sempre (`erros: 1` em toda rodada desde 27/11), até o comentário passar dos 7 dias. Agora
  conta como "sem conversa" e a pessoa recebe a amostra. Qualquer outro erro da consulta continua sendo nova tentativa.

## Respostas aos comentários antigos (07/12/2026, na nuvem)

Pedido do Diego: responder todo comentário sem resposta desde 01/09 (fora quem comentou a palavra e já foi chamado no direct),
no jeito real dele (`vno-comentarios/respostas-2026-12/ESTILO-DIEGO.md`), nunca rebatendo: polêmico recebe resposta que aponta
para o conteúdo do perfil. Workflow manual **"Responder comentarios"** (`responder-fila.mjs`): lê `comentarios/envio.json` do repo
de estado, publica uma resposta a cada ~45 s, grava em `comentarios/enviados.json`, pula comentário já respondido. Um disparo
dura até 5h20; se sobrar fila, disparar de novo (`gh workflow run responder-fila.yml`). Os textos nascem em
`vno-comentarios/respostas-2026-12/respostas.py` → `envio.json` → `node %TEMP%/sobe.mjs`.

## Campanha "caderno-video" (06/12/2026, pelo Chrome, uma vez só)

Pedido do Diego: quem comentou UMA palavra ligada ao vídeo nos últimos 3 meses recebe, no direct,
a mensagem "Oi! Diego aqui, tudo bem? Vi que você comentou no vídeo…" + o link do Caderno.
- A palavra de cada vídeo sai da TRANSCRIÇÃO do vídeo (Groq whisper), não da legenda ("comenta aqui, margem").
  Carrossel sem vídeo: a palavra da legenda. Depois o Diego mandou incluir também quem comentou "Amostra".
- Fora: comentário longo/opinião, genérico (vdd, top, manda), quem já tinha o Caderno.
- 07/12/2026: o Diego quer o monitoramento CONTÍNUO, não uma vez só (a campanha ficou sem vigia de 06 a 07/12 e 7 pessoas
  esperaram: 5 "Margem" no Reel Dgn6cnSxus6, 1 "Amostra", 1 "Cortesia"; atendidas em 07/12). Vigia local:
  `vno-direct/live/vigia-palavras.mjs` (sai quando aparece comentário curto novo; conferir a palavra na transcrição e mandar
  mensagem + link pelo Chrome com `__camp(u)`, depois registrar `caderno_video`).
- Resultado: 289 enviados, 9 contas que não aceitam mensagem, 1 conta não encontrada. Registro em
  `conversas.json → <conta>.caderno_video` (não repetir).
- Armadilhas: o Instagram web recarrega a aba a cada ~20 min (o código e a fila ficam no localStorage,
  `eval(localStorage.__codigo); __rodar()`); conversa nova troca de URL depois da 1ª mensagem, então só
  conta como feito quando mensagem E link aparecem na tela; o microfone numa 2ª aba só grava com clique
  de verdade (computer left_click), não com .click() por JS.

### Armadilha paga (06/12/2026): áudio pelo Chrome antes de aceitar o convite
O Instagram recusa mídia em conversa cujo convite ainda não foi aceito (erro 1545121, "Você poderá enviar
mídia depois que seu convite para a conversa for aceito"). Texto e link passam; o áudio aparece enviado
na tela, com um ícone vermelho pequeno, e NÃO chega. Conferir SEMPRE pela API (mensagem `is_unsupported`
do vendanaobra = áudio). Se não chegou: fase volta a `aguardando` com `link_ja: true`, e manda-se o texto
"O Instagram só libera o áudio depois que você responder aqui. Me manda um "pode mandar" que eu te envio
na hora!". Quando a pessoa responde, o robô manda os 2 áudios pela API sem repetir o link.
Casos: eduardolima8652, franklinsecuritytech, n_.g.a.r.c.i.a.

**08/12/2026, Diego: o boi de piranha do @vendanaobra passa a ser o RAIO-X.** A palavra do **carrossel** é **RAIO X** e leva ao Raio-X grátis (vendanaobra.com.br/raio-x) pela automação do ChatStart (conta 8689). Carrossel: `CTA`/`CTA_SLIDE` em `conteudo_formatos.py` e `CTA_RAIOX` em `carrossel_viral.py`, de 09/12 em diante (o de 08/12 já tinha saído com CADERNO). **Os roteiros dos Reels NÃO mudam** (Diego, 08/12: "não precisa escrever nos roteiros, só muda no carrossel"); a palavra que ele fala no vídeo já cai na automação 235, que também manda o Raio-X. A 235 está cheia (30 palavras), então em 08/12, 21h, foi criada a automação irmã **238 "RAIO X do carrossel: direct com o Raio-X"** (ativa, exata: raio x, raiox, raio-x, raio), cópia da 235 com "Vi o teu comentário no carrossel". Conferida pelo GET. Ainda não vista num comentário real.

## Lembrete público de 2 dias (08/12/2026, pedido do Diego)
`lembrete.mjs`, chamado pela rodada uma vez por hora (minuto < 10 UTC). Quem comentou uma palavra das automações 235/238
(lista `PALAVRAS`, igual à do ChatStart: mudou lá, muda aqui) desde 07/12 18h30 UTC, há mais de 2 e menos de 7 dias, e
não respondeu no direct depois do comentário, recebe UMA resposta pública no comentário (`TEXTOS`, 3 variações sem ponto
final). "Respondeu" = mensagem dela depois do comentário OU duas mensagens nossas desde o comentário (a API às vezes não
devolve a mensagem da pessoa). Até 15 por hora. Estado: `lembrete-publico.json` no repo privado; log em `log/`.
Primeiros lembretes possíveis em 09/12 a partir das 15h30 BRT. Teste a seco de 08/12 (sem a espera): 18 candidatos,
15 lembrariam, 3 já tinham respondido. A conferir no 1º dia: se a automação 236 (IA) responde à nossa resposta.

## ChatStart no Instagram (07/12/2026)
- O direct do @vendanaobra tem o agente "Diego" do ChatStart (conta 8689) ATIVO. Ele fica em silêncio no botão "Pode mandar": o áudio e o
  link do BLINDADO continuam saindo deste robô.
- As outras palavras dos vídeos (Margem, Desconto, Orçamento etc.) são da automação 235 do ChatStart (DM com o link). Este robô segue só
  com CADERNO e BLINDADO. As vigias do notebook (`vno-direct/live/vigia-*.mjs`) foram desligadas.
- A automação 236 (IA) responde em público a TODO comentário, inclusive "Blindado" e "Caderno" ("te chamei no direct!", visto em 07/12).
  Por isso a resposta pública deste robô está desligada: `SEM_RESPOSTA_PUBLICA: "1"` no `amostra.yml` (`lib/meta.js`).
- A automação 235 manda no direct o link do RAIO-X para TODA palavra de vídeo, **inclusive Blindado e Caderno** (ordem do Diego, 07/12).
  Este robô não abre mais conversa (`ABERTURAS_LIGADAS = false` no `amostra.mjs`); só completa com áudio + link quem já estava em
  "aguardando" no BLINDADO. Para voltar ao fluxo do áudio: `true` aqui e tirar Blindado/Caderno da lista da 235.
- Estado e rotas: `Projetos\chatstart-demo-clinica\RETOMAR.md`, item 0.

## YouTube e TikTok: robô próprio de comentários (08/12/2026, pedido do Diego)

O ChatStart não conecta YouTube nem TikTok, então `outras-redes.mjs` (workflow OUTRAS REDES, minutos 7 e 37 de cada hora)
faz lá o que as automações 235/238/236 fazem no Instagram. Nas duas redes **não existe resposta privada**: tudo é em público.
- Leitura: YouTube pela Data API (token `YT_REFRESH_VNO`, canal UCU_nFNvsJfHAG2Vdfkyx1UQ); TikTok pelo **Zernio** (`/inbox/comments`,
  a mesma conta que publica os vídeos lá; inbox liberado no plano grátis; limite de 60 chamadas por minuto).
- Comentário que é a palavra do vídeo (lista `PALAVRAS` do `lembrete.mjs`, a das automações 235/238): link do Raio-X, de qualquer data.
- Demais comentários dos últimos 30 dias: resposta curta da IA (Groq `openai/gpt-oss-120b`) com o treino `treino-comentarios.txt`
  (cópia adaptada do da automação 236, sem "direct"); trava `travar()` recusa número, preço, link solto e texto longo.
- Comentário já respondido pelo canal (ou com resposta, no TikTok) fica quieto. Uma resposta por comentário para sempre:
  `outras-redes.json` no repo privado `vno-direct-estado`; o que saiu vai para `log/AAAA-MM-DD.md`.
- Teste sem enviar: `node outras-redes.mjs --seco` (com as variáveis do workflow). Secrets novos: YT_CLIENT_ID, YT_CLIENT_SECRET,
  YT_REFRESH_VNO, ZERNIO_API_KEY, GROQ_KEY.
- 1ª rodada (08/12): 58 comentários lidos, 12 pedidos antigos pela palavra receberam o Raio-X (9 no YouTube, 3 no TikTok) e 7
  receberam resposta da IA. O direct do TikTok (8 conversas, nenhuma de cliente) não é tocado.
- Bios em 08/12: TikTok com a 1ª linha da bio do Instagram + 👇 (limite de 80); o link do site sumiu ao salvar pela web (o campo
  "Site" só existe no app); o Diego o repôs pelo celular em 09/12 (conferido no perfil). YouTube: descrição nova (5 passos, Raio-X,
  Método Venda Blindada) pela API e os 4 links do canal trocados no Studio (Raio-X, Método Venda Blindada, site, Instagram).
- **09/12/2026, Diego: "responde todos, mesmo antigos".** Os 16 que tinham ficado de fora (mais de 30 dias, ou TikTok com resposta
  de terceiros) foram respondidos à mão (textos escritos pelo Claude, gravados como `tipo: manual`). Desde então o robô confere no
  TikTok se a resposta existente é do @vendanaobra (`jaRespondiTT`). `REVER=1 JANELA_DIAS=9999 node outras-redes.mjs --seco` com
  `SECO_ARQUIVO=<arquivo>` refaz essa varredura sem enviar. Com isso, todo comentário dos dois canais até 09/12 tem resposta.
