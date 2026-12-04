// Endereço público de um arquivo guardado no bucket "media".
const BASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

export function urlMidia(chave: string | null | undefined): string {
  if (!chave) return "";
  return `${BASE}/storage/v1/object/public/media/${chave}`;
}
