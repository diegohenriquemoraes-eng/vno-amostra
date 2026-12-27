// Trava das respostas da IA (YouTube, TikTok e Instagram): sem número, sem preço, sem link solto, curta.
export function travar(texto) {
  let t = (texto || "").trim().replace(/^["“']|["”']$/g, "").replace(/\s+/g, " ");
  if (!t || t.length > 220) return null;
  if (/\d/.test(t.replace(/raio-x|5 passos/gi, ""))) return null;   // nunca número
  if (/r\$|https?:|www\.|@/i.test(t.replace("vendanaobra.com.br/raio-x", ""))) return null;
  const semLink = t.replace("vendanaobra.com.br/raio-x", "").replace(/[^\p{L} ]/gu, " ").trim();
  if (t.includes("raio-x") && semLink.split(/\s+/).filter(Boolean).length < 4) return null;   // link solto, sem frase
  return t.replace(/\.$/, "");
}
