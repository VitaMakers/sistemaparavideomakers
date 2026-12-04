// Peças compartilhadas pelas telas da loja.

export const TIPOS_PRODUTO: { valor: string; rotulo: string }[] = [
  { valor: "foto_digital", rotulo: "Arquivo digital" },
  { valor: "servico", rotulo: "Serviço" },
  { valor: "impresso", rotulo: "Produto impresso" },
];

export function rotuloTipo(tipo: string): string {
  return TIPOS_PRODUTO.find((t) => t.valor === tipo)?.rotulo ?? "Produto";
}

export const SITUACAO: Record<string, { rotulo: string; classe: string }> = {
  pendente: { rotulo: "Aguardando pagamento", classe: "etiqueta alerta" },
  pago: { rotulo: "Pago", classe: "etiqueta ok" },
  cancelado: { rotulo: "Cancelado", classe: "etiqueta" },
  reembolsado: { rotulo: "Devolvido", classe: "etiqueta" },
};

// Copia um texto; devolve se deu certo.
export async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    try {
      const t = document.createElement("textarea");
      t.value = texto;
      t.style.position = "fixed";
      t.style.opacity = "0";
      document.body.appendChild(t);
      t.select();
      const ok = document.execCommand("copy");
      t.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

// Data e hora no horário de Brasília (igual no servidor e no navegador).
export function quando(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  });
}
