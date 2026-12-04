import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Estudio = {
  id: string;
  nome: string;
  slug: string;
  dominio: string | null;
  dominio_verificado: boolean;
  dominio_em: string | null;
  plano: string;
  storage_usado_bytes: number;
  logo_chave: string | null;
  capa_chave: string | null;
  bio: string | null;
  cidade: string | null;
  email_contato: string | null;
  whatsapp: string | null;
  instagram: string | null;
  facebook: string | null;
  youtube: string | null;
  tiktok: string | null;
  pix_chave: string | null;
  pix_nome: string | null;
  pix_cidade: string | null;
  tema: string;
  cor_destaque: string | null;
  fonte: string;
  seo_titulo: string | null;
  seo_descricao: string | null;
  termos: string | null;
  privacidade: string | null;
  avisos: Record<string, unknown>;
  cartao: Record<string, unknown>;
  integracoes: Record<string, unknown>;
};

// Para páginas do painel (servidor): devolve o cliente do banco, o usuário
// e o estúdio dele. Sem login, manda para a tela de entrar.
export async function estudioAtual() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  const { data } = await supabase.from("tenant_members").select("tenants(*)").limit(1);
  const estudio = (data?.[0]?.tenants ?? null) as unknown as Estudio | null;
  if (!estudio) redirect("/entrar");

  return { supabase, user, estudio };
}
