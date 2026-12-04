import { estudioAtual } from "@/lib/estudio";
import LixeiraClient from "@/components/projeto/LixeiraClient";
import { COLUNAS_MIDIA, type Midia } from "@/components/projeto/tipos";

export default async function Lixeira() {
  const { supabase, estudio } = await estudioAtual();

  const midias: Midia[] = [];
  for (let de = 0; ; de += 1000) {
    const { data } = await supabase
      .from("assets")
      .select(COLUNAS_MIDIA)
      .not("excluido_em", "is", null)
      .order("excluido_em", { ascending: false })
      .order("id")
      .range(de, de + 999);
    const lote = (data ?? []) as Midia[];
    midias.push(...lote);
    if (lote.length < 1000) break;
  }

  const ids = [...new Set(midias.map((m) => m.project_id))];
  const titulos: Record<string, string> = {};
  if (ids.length) {
    const { data } = await supabase.from("projects").select("id, titulo").in("id", ids);
    for (const p of (data ?? []) as { id: string; titulo: string }[]) titulos[p.id] = p.titulo;
  }

  return <LixeiraClient tenantId={estudio.id} midias={midias} titulos={titulos} />;
}
