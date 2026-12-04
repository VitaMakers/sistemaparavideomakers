// Formatações usadas em todo o sistema.

export function reais(centavos: number | null | undefined): string {
  return ((centavos ?? 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// "12,50" ou "12.50" -> 1250
export function paraCentavos(texto: string): number {
  const limpo = texto.replace(/[^\d,.]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  const n = Number.parseFloat(limpo);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export function dataCurta(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("pt-BR");
}

export function dataHora(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export function tamanho(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1).replace(".", ",")} GB`;
  if (bytes >= 1e6) return `${Math.round(bytes / 1e6)} MB`;
  return `${Math.max(1, Math.round(bytes / 1e3))} KB`;
}

// Transforma um título em pedaço de endereço: "Ensaio da Ana" -> "ensaio-da-ana"
export function paraSlug(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

// Só os dígitos de um telefone, com o 55 do Brasil na frente.
export function foneBR(numero: string | null | undefined): string {
  const d = (numero ?? "").replace(/\D/g, "");
  if (!d) return "";
  return d.startsWith("55") && d.length >= 12 ? d : `55${d}`;
}

// Link que abre o WhatsApp com a mensagem já escrita.
// Sem número, abre a lista de contatos para a pessoa escolher para quem mandar.
export function linkWhats(numero: string | null | undefined, texto: string): string {
  const fone = foneBR(numero);
  const msg = encodeURIComponent(texto);
  return fone ? `https://wa.me/${fone}?text=${msg}` : `https://wa.me/?text=${msg}`;
}
