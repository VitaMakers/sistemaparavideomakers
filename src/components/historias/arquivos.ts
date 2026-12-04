import type { SupabaseClient } from "@supabase/supabase-js";

export function extensao(nome: string): string {
  const p = nome.lastIndexOf(".");
  const e = p >= 0 ? nome.slice(p + 1).toLowerCase().replace(/[^a-z0-9]/g, "") : "";
  return e || "bin";
}

// Sobe um arquivo para a pasta do estúdio e soma o tamanho no uso de armazenamento.
export async function subirArquivo(
  supabase: SupabaseClient,
  estudioId: string,
  pasta: string,
  file: File,
): Promise<{ chave: string } | { erro: string }> {
  const chave = `${estudioId}/${pasta}/${crypto.randomUUID()}.${extensao(file.name)}`;
  const { error } = await supabase.storage
    .from("media")
    .upload(chave, file, { contentType: file.type || "application/octet-stream" });
  if (error) return { erro: error.message };
  await supabase.rpc("bump_tenant_storage", { p_tenant: estudioId, p_delta: file.size });
  return { chave };
}

// Apaga arquivos e desconta o tamanho deles do uso de armazenamento.
export async function apagarArquivos(supabase: SupabaseClient, estudioId: string, chaves: string[]): Promise<void> {
  const minhas = chaves.filter((c) => c && c.startsWith(`${estudioId}/`));
  if (!minhas.length) return;
  let total = 0;
  for (const chave of minhas) {
    const corte = chave.lastIndexOf("/");
    const { data } = await supabase.storage
      .from("media")
      .list(chave.slice(0, corte), { search: chave.slice(corte + 1), limit: 10 });
    const achado = data?.find((o) => o.name === chave.slice(corte + 1));
    const bytes = Number((achado?.metadata as { size?: number } | null)?.size ?? 0);
    if (Number.isFinite(bytes)) total += bytes;
  }
  const { error } = await supabase.storage.from("media").remove(minhas);
  if (!error && total > 0) {
    await supabase.rpc("bump_tenant_storage", { p_tenant: estudioId, p_delta: -total });
  }
}
