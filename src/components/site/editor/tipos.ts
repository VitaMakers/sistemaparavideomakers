// Linha da tabela site_pages, como o painel usa.
export type PaginaDoSite = {
  id: string;
  slug: string;
  titulo: string | null;
  tipo: "pagina" | "blog";
  blocos: unknown;
  publicada: boolean;
  ordem: number;
  no_menu: boolean;
  resumo: string | null;
  capa_chave: string | null;
  seo_descricao: string | null;
  criado_em: string;
  atualizado_em: string;
};

export const COLUNAS_PAGINA =
  "id, slug, titulo, tipo, blocos, publicada, ordem, no_menu, resumo, capa_chave, seo_descricao, criado_em, atualizado_em";

// Endereço público de uma página do site.
export function enderecoDaPagina(estudioSlug: string, p: { slug: string; tipo: string }): string {
  if (p.tipo === "blog") return `/${estudioSlug}/blog/${p.slug}`;
  return p.slug === "home" ? `/${estudioSlug}` : `/${estudioSlug}/p/${p.slug}`;
}
