import type { createClient } from "@/lib/supabase/client";
import { COLUNAS_MIDIA, type Midia } from "./tipos";

type Cliente = ReturnType<typeof createClient>;
type Apagavel = Pick<Midia, "id" | "chave_original" | "chave_preview" | "chave_thumb" | "tamanho_bytes">;

function emLotes<T>(xs: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n));
  return out;
}

// Tira os arquivos do armazenamento (original, visualização e miniatura).
async function removerArquivos(supabase: Cliente, midias: Apagavel[]): Promise<string | null> {
  const chaves = midias.flatMap((m) =>
    [m.chave_original, m.chave_preview, m.chave_thumb].filter((c): c is string => !!c),
  );
  for (const lote of emLotes(chaves, 100)) {
    const { error } = await supabase.storage.from("media").remove(lote);
    if (error) return error.message;
  }
  return null;
}

// Apaga mídias de vez: arquivos, linhas e desconta do armazenamento do estúdio.
export async function apagarMidiasDeVez(
  supabase: Cliente,
  tenantId: string,
  midias: Apagavel[],
): Promise<string | null> {
  if (!midias.length) return null;
  const erroArquivos = await removerArquivos(supabase, midias);
  if (erroArquivos) return erroArquivos;

  for (const lote of emLotes(midias, 100)) {
    const { error } = await supabase
      .from("assets")
      .delete()
      .in(
        "id",
        lote.map((m) => m.id),
      );
    if (error) return error.message;
    const bytes = lote.reduce((n, m) => n + (m.tamanho_bytes ?? 0), 0);
    if (bytes > 0) {
      await supabase.rpc("bump_tenant_storage", { p_tenant: tenantId, p_delta: -bytes });
    }
  }
  return null;
}

// Todas as mídias de um projeto (inclusive as que estão na lixeira), de mil em mil.
export async function midiasDoProjeto(supabase: Cliente, projectId: string): Promise<Midia[]> {
  const todas: Midia[] = [];
  for (let de = 0; ; de += 1000) {
    const { data } = await supabase
      .from("assets")
      .select(COLUNAS_MIDIA)
      .eq("project_id", projectId)
      .order("id")
      .range(de, de + 999);
    const lote = (data ?? []) as Midia[];
    todas.push(...lote);
    if (lote.length < 1000) break;
  }
  return todas;
}

// Apaga a galeria inteira: arquivos do armazenamento, mídias e o projeto.
export async function apagarProjeto(
  supabase: Cliente,
  tenantId: string,
  projectId: string,
): Promise<string | null> {
  const midias = await midiasDoProjeto(supabase, projectId);
  const erro = await apagarMidiasDeVez(supabase, tenantId, midias);
  if (erro) return erro;
  const { error } = await supabase.from("projects").delete().eq("id", projectId);
  return error?.message ?? null;
}
