import { cache } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type SiteEstudio = {
  nome: string;
  slug: string;
  logo: string | null;
  capa: string | null;
  bio: string | null;
  cidade: string | null;
  email: string | null;
  whatsapp: string | null;
  instagram: string | null;
  facebook: string | null;
  youtube: string | null;
  tiktok: string | null;
  tema: string;
  cor: string | null;
  fonte: string;
  seo_titulo: string | null;
  seo_descricao: string | null;
  tem_termos: boolean;
  tem_privacidade: boolean;
  tem_pix: boolean;
  cartao: Record<string, unknown> | null;
  integracoes: Record<string, unknown> | null;
};

export type SitePagina = {
  slug: string;
  titulo: string | null;
  tipo: "pagina" | "blog";
  no_menu: boolean;
  ordem: number;
  resumo: string | null;
  capa: string | null;
  seo_descricao: string | null;
  blocos: unknown;
  publicada: boolean;
  criado_em: string;
};

export type SiteGaleria = { slug: string; titulo: string; tipo: string; total: number; capa: string | null };
export type SiteFoto = { ver: string; mini: string; w: number | null; h: number | null; galeria: string };
export type SiteAvaliacao = { nome: string | null; nota: number; texto: string | null; criado_em: string };
export type SiteProduto = {
  id: string;
  nome: string;
  descricao: string | null;
  preco: number;
  tipo: string;
  imagem: string | null;
};
export type SiteHistoria = { slug: string; titulo: string; capa: string | null; total: number };

export type SiteDados = {
  dono: boolean;
  // Começo dos links internos do site: "/slug" no domínio do sistema,
  // ou "" quando o site está sendo servido no domínio próprio do estúdio.
  base: string;
  estudio: SiteEstudio;
  paginas: SitePagina[];
  galerias: SiteGaleria[];
  fotos: SiteFoto[];
  avaliacoes: SiteAvaliacao[];
  produtos: SiteProduto[];
  historias: SiteHistoria[];
};

// O site inteiro do estúdio numa consulta só. O cache() garante que o layout
// e as páginas de dentro dividam a mesma resposta no mesmo pedido.
export const abrirSite = cache(async (slug: string): Promise<SiteDados | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("site_abrir", { p_slug: slug });
  if (error || !data) return null;
  const d = data as Partial<SiteDados>;
  if (!d.estudio) return null;
  // No domínio próprio o site fica na raiz, então os links não levam o /slug.
  const dominio = (await headers()).get("x-tona-dominio");
  return {
    dono: !!d.dono,
    base: dominio ? "" : `/${d.estudio.slug}`,
    estudio: d.estudio,
    paginas: d.paginas ?? [],
    galerias: d.galerias ?? [],
    fotos: d.fotos ?? [],
    avaliacoes: d.avaliacoes ?? [],
    produtos: d.produtos ?? [],
    historias: d.historias ?? [],
  };
});

// Para as páginas de dentro: devolve o site ou mostra "não encontrado".
export async function siteOuNada(slug: string): Promise<SiteDados> {
  const dados = await abrirSite(slug);
  if (!dados) notFound();
  return dados;
}

export function postsDoBlog(dados: SiteDados): SitePagina[] {
  return dados.paginas
    .filter((p) => p.tipo === "blog" && p.publicada)
    .sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1));
}

// Endereço de uma rede social a partir do que o estúdio digitou (@nome ou link).
export function linkRede(rede: "instagram" | "facebook" | "youtube" | "tiktok", valor: string | null): string | null {
  const v = (valor ?? "").trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  if (/^(www\.)?(instagram|facebook|youtube|tiktok)\.com\//i.test(v)) return `https://${v}`;
  const nome = encodeURIComponent(v.replace(/^@/, "").replace(/\s+/g, ""));
  if (!nome) return null;
  if (rede === "instagram") return `https://instagram.com/${nome}`;
  if (rede === "facebook") return `https://facebook.com/${nome}`;
  if (rede === "youtube") return `https://youtube.com/@${nome}`;
  return `https://tiktok.com/@${nome}`;
}
