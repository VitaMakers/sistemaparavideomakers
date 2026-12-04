import type { Metadata } from "next";
import { notFound } from "next/navigation";
import GalleryClient, { type DadosGaleria } from "@/components/GalleryClient";
import { createClient } from "@/lib/supabase/server";
import { MARCA } from "@/lib/marca";

export const dynamic = "force-dynamic";

// A galeria que o cliente abre pelo link: /g/[slug]
async function abrir(slug: string): Promise<DadosGaleria | null> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("galeria_abrir", { p_slug: slug });
  const dados = data as DadosGaleria | null;
  if (!dados || dados.estado === "nao_encontrada") return null;
  return dados;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const dados = await abrir(slug);
  if (!dados) return { title: `Galeria não encontrada — ${MARCA}` };
  return {
    title: `${dados.titulo} — ${dados.estudio}`,
    robots: { index: false, follow: false },
  };
}

export default async function GalleryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const dados = await abrir(slug);
  if (!dados) notFound();
  return <GalleryClient slug={slug} inicial={dados} />;
}
