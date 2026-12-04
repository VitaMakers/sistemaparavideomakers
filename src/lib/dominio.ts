// Regras do domínio próprio, usadas no painel e no servidor.

// Tira http://, barras, espaços e deixa só o domínio em minúsculas.
export function limparDominio(bruto: string): string {
  return bruto
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/\s+/g, "");
}

// Domínio válido de verdade (tem ponto, nada de espaços, termina em letras).
export function dominioValido(d: string): boolean {
  if (d.length < 4 || d.length > 253) return false;
  if (d.includes("..") || d.startsWith(".") || d.endsWith(".")) return false;
  if (!/^[a-z0-9.-]+$/.test(d)) return false;
  const partes = d.split(".");
  if (partes.length < 2) return false;
  if (partes.some((p) => p.length < 1 || p.length > 63 || p.startsWith("-") || p.endsWith("-"))) return false;
  // a última parte (com, br, net…) só tem letras e ao menos duas
  if (!/^[a-z]{2,}$/.test(partes[partes.length - 1])) return false;
  return true;
}

// Domínios que o próprio sistema usa — ninguém pode cadastrar.
const PROIBIDOS = ["vercel.app", "localhost", "tona.app", "tona.com.br"];

export function dominioProibido(d: string): boolean {
  return PROIBIDOS.some((p) => d === p || d.endsWith(`.${p}`));
}

// É um domínio "raiz" (seuestudio.com.br) ou um "sub" (www.seuestudio.com.br)?
// Trata .com.br, .com, .net.br etc. para saber quantas partes são o domínio raiz.
export function ehRaiz(d: string): boolean {
  const partes = d.split(".");
  // sufixos de dois níveis comuns no Brasil
  const composto = ["com.br", "net.br", "org.br", "art.br", "co.uk"].some((s) => d.endsWith(`.${s}`) || d === s);
  const base = composto ? 3 : 2;
  return partes.length <= base;
}

// O alvo que a Vercel usa para apontar o domínio.
export const IP_VERCEL = "76.76.21.21";
export const CNAME_VERCEL = "cname.vercel-dns.com";

// Os registros de DNS que o estúdio precisa criar no provedor do domínio.
export function registrosDNS(d: string): { tipo: string; nome: string; valor: string }[] {
  if (ehRaiz(d)) {
    return [{ tipo: "A", nome: "@", valor: IP_VERCEL }];
  }
  const nome = d.split(".")[0]; // "www" em www.seuestudio.com.br
  return [{ tipo: "CNAME", nome, valor: CNAME_VERCEL }];
}
