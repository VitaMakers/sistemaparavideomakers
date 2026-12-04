import Link from "next/link";
import { notFound } from "next/navigation";
import { estudioAtual } from "@/lib/estudio";
import EditorHistoria from "@/components/historias/EditorHistoria";
import { lerTelas } from "@/components/historias/tipos";

export const metadata = { title: "Editar história" };

export default async function EditarHistoria({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, estudio } = await estudioAtual();
  const { data } = await supabase
    .from("historias")
    .select("id, titulo, slug, capa_chave, slides, publicada, visualizacoes")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <Link href="/app/historias" className="text-sm text-muted hover:text-ink">
        ← Todas as histórias
      </Link>
      <EditorHistoria
        estudioId={estudio.id}
        estudioSlug={estudio.slug}
        inicial={{
          id: data.id as string,
          titulo: data.titulo as string,
          slug: data.slug as string,
          capa: (data.capa_chave as string | null) ?? null,
          telas: lerTelas(data.slides),
          publicada: Boolean(data.publicada),
          visualizacoes: Number(data.visualizacoes ?? 0),
        }}
      />
    </div>
  );
}
