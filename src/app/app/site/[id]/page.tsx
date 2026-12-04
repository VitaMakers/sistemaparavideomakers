import { notFound } from "next/navigation";
import { estudioAtual } from "@/lib/estudio";
import EditorPagina from "@/components/site/editor/EditorPagina";
import { COLUNAS_PAGINA, type PaginaDoSite } from "@/components/site/editor/tipos";

export default async function EditarPagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, estudio } = await estudioAtual();

  const [{ data }, { data: outras }] = await Promise.all([
    supabase.from("site_pages").select(COLUNAS_PAGINA).eq("tenant_id", estudio.id).eq("id", id).maybeSingle(),
    supabase.from("site_pages").select("slug, titulo").eq("tenant_id", estudio.id).eq("tipo", "pagina").neq("slug", "home").neq("id", id).order("ordem"),
  ]);
  if (!data) notFound();

  return (
    <EditorPagina
      key={data.id}
      pagina={data as PaginaDoSite}
      estudio={{ id: estudio.id, slug: estudio.slug }}
      outras={(outras ?? []).map((o) => ({ slug: o.slug as string, titulo: (o.titulo as string | null) || (o.slug as string) }))}
    />
  );
}
