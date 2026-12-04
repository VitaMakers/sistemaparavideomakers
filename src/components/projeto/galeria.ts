import type { createClient } from "@/lib/supabase/client";

type Cliente = ReturnType<typeof createClient>;

// Texto aleatório de 10 caracteres para o endereço público da galeria.
export function novoSlug(): string {
  const abc = "abcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => abc[b % abc.length]).join("");
}

// Devolve a galeria do projeto; cria (uma por projeto) se ainda não existir.
export async function garantirGaleria(
  supabase: Cliente,
  tenantId: string,
  projectId: string,
  publicada = false,
): Promise<{ id: string; slug: string } | null> {
  const buscar = async () => {
    const { data } = await supabase
      .from("galleries")
      .select("id, slug")
      .eq("project_id", projectId)
      .maybeSingle();
    return (data as { id: string; slug: string } | null) ?? null;
  };

  const ja = await buscar();
  if (ja) return ja;

  for (let i = 0; i < 3; i++) {
    const { data, error } = await supabase
      .from("galleries")
      .insert({ tenant_id: tenantId, project_id: projectId, slug: novoSlug(), publicada })
      .select("id, slug")
      .single();
    if (data) return data as { id: string; slug: string };
    if (error?.code !== "23505") return null;
    // Conflito: ou outra aba criou a galeria, ou o endereço sorteado já existia.
    const existente = await buscar();
    if (existente) return existente;
  }
  return null;
}
