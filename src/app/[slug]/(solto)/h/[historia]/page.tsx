import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { urlMidia } from "@/lib/midia";
import VisualizadorHistoria from "@/components/historias/VisualizadorHistoria";
import RegistrarVisita from "@/components/cartao/RegistrarVisita";
import { lerTelas } from "@/components/historias/tipos";

type Params = Promise<{ slug: string; historia: string }>;

async function abrir(slug: string, historia: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("historia_abrir", { p_estudio: slug, p_slug: historia });
  const h = data as Record<string, unknown> | null;
  if (!h || typeof h.titulo !== "string") return null;
  const telas = lerTelas(h.slides);
  return {
    titulo: h.titulo,
    slug: typeof h.slug === "string" ? h.slug : historia,
    telas,
    capa: typeof h.capa === "string" ? h.capa : null,
    estudio: typeof h.estudio === "string" ? h.estudio : "",
    estudioSlug: typeof h.estudio_slug === "string" ? h.estudio_slug : slug,
    logo: typeof h.logo === "string" ? h.logo : null,
    whatsapp: typeof h.whatsapp === "string" ? h.whatsapp : null,
  };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, historia } = await params;
  const h = await abrir(slug, historia);
  if (!h) return { title: "História não encontrada" };
  const capa = h.telas.find((t) => t.chave === h.capa && t.tipo === "image") ?? h.telas.find((t) => t.tipo === "image");
  return {
    title: `${h.titulo} — ${h.estudio}`,
    openGraph: { title: h.titulo, images: capa ? [urlMidia(capa.chave)] : undefined },
  };
}

export default async function HistoriaPublica({ params }: { params: Params }) {
  const { slug, historia } = await params;
  const h = await abrir(slug, historia);
  if (!h) notFound();

  return (
    <>
      <RegistrarVisita tipo="historia" slug={h.estudioSlug} refe={h.slug} />
      <VisualizadorHistoria
        titulo={h.titulo}
        telas={h.telas}
        estudio={h.estudio}
        estudioSlug={h.estudioSlug}
        logo={h.logo}
        whatsapp={h.whatsapp}
      />
    </>
  );
}
