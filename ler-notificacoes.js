// Colar no javascript_tool do Chrome com o painel de Notificações do Instagram aberto na aba "Tudo".
// Devolve quem curtiu ou respondeu os nossos comentários (o painel só guarda cerca de 3 horas: ler em toda rodada). Só lê.
const t = document.querySelector('[role=tablist]'); let c = t;
while (c && !(c.scrollHeight > c.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(c).overflowY))) c = c.parentElement;
if (c) for (let i = 0; i < 6; i++) { c.scrollTop = c.scrollHeight; await new Promise(r => setTimeout(r, 800)); }
const L = {};
if (c) [...c.querySelectorAll('a[href*="/p/"],a[href*="/reel/"]')].forEach(a => {
  let r = a; for (let k = 0; k < 8 && r.parentElement; k++) { r = r.parentElement; if ((r.innerText || '').length > 15) break; }
  const x = (r.innerText || '').replace(/\s+/g, ' ').trim();
  if (x.length < 400 && /seu coment|mencionou você|respondeu/.test(x)) L[a.getAttribute('href').split('?')[0] + ' | ' + x.slice(0, 250)] = 1;
});
[c ? 'painel lido' : 'PAINEL NÃO ENCONTRADO', ...Object.keys(L)]
