export type Tela = { chave: string; tipo: "image" | "video"; texto: string };

// Limpa a lista de telas que vem do banco.
export function lerTelas(bruto: unknown): Tela[] {
  if (!Array.isArray(bruto)) return [];
  const telas: Tela[] = [];
  for (const s of bruto) {
    const o = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
    if (typeof o.chave !== "string" || !o.chave) continue;
    telas.push({
      chave: o.chave,
      tipo: o.tipo === "video" ? "video" : "image",
      texto: typeof o.texto === "string" ? o.texto : "",
    });
  }
  return telas;
}
