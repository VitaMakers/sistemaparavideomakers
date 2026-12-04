// Gera o "Pix copia e cola" (BR Code estático, padrão do Banco Central).
// O dinheiro cai direto na conta do estúdio: não há intermediário.

function campo(id: string, valor: string): string {
  return id + String(valor.length).padStart(2, "0") + valor;
}

function semAcento(texto: string, max: number): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 ]/g, "")
    .trim()
    .slice(0, max)
    .toUpperCase();
}

function crc16(texto: string): string {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

// Telefone vira +55..., CPF/CNPJ ficam só com dígitos, e-mail e chave aleatória ficam como estão.
export function normalizarChavePix(chave: string): string {
  const c = chave.trim();
  if (c.includes("@")) return c.toLowerCase();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c)) return c.toLowerCase();
  if (c.startsWith("+")) return "+" + c.replace(/\D/g, "");
  const d = c.replace(/\D/g, "");
  // 11 dígitos com DDD + 9 na frente do número = celular; senão é CPF.
  if (d.length === 11 && d[2] === "9" && /[()\s-]/.test(c)) return "+55" + d;
  return d || c;
}

export function pixCopiaECola(dados: {
  chave: string;
  nome: string;
  cidade: string;
  centavos: number;
  codigo?: string;
}): string {
  const conta = campo("00", "br.gov.bcb.pix") + campo("01", normalizarChavePix(dados.chave));
  const txid = (dados.codigo ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";
  const corpo =
    campo("00", "01") +
    campo("26", conta) +
    campo("52", "0000") +
    campo("53", "986") +
    (dados.centavos > 0 ? campo("54", (dados.centavos / 100).toFixed(2)) : "") +
    campo("58", "BR") +
    campo("59", semAcento(dados.nome, 25) || "RECEBEDOR") +
    campo("60", semAcento(dados.cidade, 15) || "BRASIL") +
    campo("62", campo("05", txid)) +
    "6304";
  return corpo + crc16(corpo);
}
