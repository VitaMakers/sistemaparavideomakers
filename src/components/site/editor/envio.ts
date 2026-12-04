import { createClient } from "@/lib/supabase/client";

const LIMITE = 20 * 1024 * 1024;

// Sobe uma imagem para a pasta do site do estúdio e devolve a chave do arquivo.
export async function enviarImagem(estudioId: string, arquivo: File): Promise<string> {
  if (!arquivo.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem.");
  if (arquivo.size > LIMITE) throw new Error("A imagem passa de 20 MB. Envie uma versão menor.");
  const ext = (arquivo.name.includes(".") ? arquivo.name.split(".").pop() ?? "" : "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "jpg";
  const caminho = `${estudioId}/site/${crypto.randomUUID()}.${ext}`;
  const supabase = createClient();
  const { error } = await supabase.storage.from("media").upload(caminho, arquivo, { contentType: arquivo.type });
  if (error) throw new Error("Não foi possível enviar a imagem. Tente de novo.");
  await supabase.rpc("bump_tenant_storage", { p_tenant: estudioId, p_delta: arquivo.size });
  return caminho;
}
