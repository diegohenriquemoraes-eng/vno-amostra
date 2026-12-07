// Publica, na nuvem, as respostas aos comentários antigos do @vendanaobra (pedido do Diego, 07/12/2026).
// A fila (comentarios/envio.json) e o que já saiu (comentarios/enviados.json) moram no repo privado de estado.
// Uma resposta a cada ~45 s; confere antes se o comentário já tem resposta do @vendanaobra. Os logs só mostram contagens.
import { ler, mudar } from "./lib/estado.js";
const T = process.env.META_TOKEN, A = "https://graph.facebook.com/v21.0";
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const LIMITE_MS = 5.3 * 3600e3, inicio = Date.now();
const fila = (await ler("comentarios/envio.json", [])).dados;
const feito = (await ler("comentarios/enviados.json", {})).dados;
const novos = {}; let n = 0, pulados = 0, err = 0;
const salvar = async () => { if (!Object.keys(novos).length) return; await mudar("comentarios/enviados.json", {}, (d) => { Object.assign(d, novos); }, "respostas a comentários"); for (const k of Object.keys(novos)) delete novos[k]; };
for (const o of fila) {
  if (feito[o.id] || Date.now() - inicio > LIMITE_MS) continue;
  const chk = await (await fetch(`${A}/${o.id}?fields=replies.limit(50){username}&access_token=${T}`)).json();
  if (chk.error) { feito[o.id] = novos[o.id] = { pulado: "comentário indisponível" }; pulados++; continue; }
  if ((chk.replies?.data || []).some((r) => r.username === "vendanaobra")) { feito[o.id] = novos[o.id] = { pulado: "já respondido" }; pulados++; continue; }
  const r = await (await fetch(`${A}/${o.id}/replies`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ message: o.r, access_token: T }) })).json();
  if (r.id) { feito[o.id] = novos[o.id] = { rid: r.id, t: new Date().toISOString(), n: o.n }; n++; }
  else { err++; if (err >= 3) break; await dorme(120000); continue; }
  if (n % 5 === 0) await salvar();
  await dorme(40000 + Math.random() * 15000);
}
await salvar();
const faltam = fila.filter((o) => !feito[o.id]).length;
console.log(JSON.stringify({ enviados: n, pulados, erros: err, faltam }));
if (err >= 3) process.exit(1);
