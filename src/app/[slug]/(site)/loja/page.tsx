import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LojaPublica, { type ProdutoVitrine } from "@/components/loja/LojaPublica";

export const dynamic = "force-dynamic";

type Site = {
  estudio: { nome: string; slug: string; tem_pix: boolean; whatsapp: string | null };
  produtos: ProdutoVitrine[] | null;
};

async function abrir(slug: string): Promise<Site | null> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("site_abrir", { p_slug: slug });
  return (data ?? null) as Site | null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const site = await abrir(slug);
  if (!site) return {};
  return {
    title: `Loja — ${site.estudio.nome}`,
    description: `Produtos e serviços de ${site.estudio.nome}. Pagamento por Pix.`,
  };
}

export default async function PaginaLoja({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await abrir(slug);
  if (!site) notFound();

  return (
    <LojaPublica
      slug={site.estudio.slug}
      nomeEstudio={site.estudio.nome}
      temPix={!!site.estudio.tem_pix}
      whatsapp={site.estudio.whatsapp}
      produtos={site.produtos ?? []}
    />
  );
}
