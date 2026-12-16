import { estudioAtual } from "@/lib/estudio";
import GaleriasLista, { type ProjetoCartao } from "@/components/projeto/GaleriasLista";

type GaleriaLinha = {
  slug: string | null;
  publicada: boolean | null;
  visualizacoes: number | null;
  capa_asset_id: string | null;
};

type Chaves = { chave_thumb: string | null; chave_preview: string | null; chave_original: string };

type Linha = {
  id: string;
  titulo: string;
  tipo: "foto" | "video" | "story";
  cliente_nome: string | null;
  criado_em: string;
  arquivado: boolean;
  galleries: GaleriaLinha[] | GaleriaLinha | null;
  assets: { count: number }[] | null;
  capa: Chaves[] | null;
};

export default async function Galerias() {
  const { supabase, estudio } = await estudioAtual();

  const { data: projetos } = await supabase
    .from("projects")
    .select(
      "id, titulo, tipo, cliente_nome, criado_em, arquivado, galleries(slug, publicada, visualizacoes, capa_asset_id), assets!project_id(count), capa:assets!project_id(chave_thumb, chave_preview, chave_original, tipo)",
    )
    .is("assets.excluido_em", null)
    .eq("capa.tipo", "image")
    .is("capa.excluido_em", null)
    .order("ordem", { referencedTable: "capa", ascending: true })
    .limit(1, { referencedTable: "capa" })
    .order("criado_em", { ascending: false });

  const linhas = (projetos ?? []) as unknown as Linha[];
  const galeriaDe = (l: Linha): GaleriaLinha | null =>
    Array.isArray(l.galleries) ? (l.galleries[0] ?? null) : l.galleries;

  // Capa escolhida à mão nos ajustes da galeria tem prioridade sobre a primeira foto.
  const idsCapa = linhas.map((l) => galeriaDe(l)?.capa_asset_id).filter((x): x is string => !!x);
  const capas = new Map<string, Chaves>();
  if (idsCapa.length) {
    const { data } = await supabase
      .from("assets")
      .select("id, chave_thumb, chave_preview, chave_original")
      .in("id", idsCapa)
      .is("excluido_em", null);
    for (const a of (data ?? []) as (Chaves & { id: string })[]) capas.set(a.id, a);
  }

  const { count: naLixeira } = await supabase
    .from("assets")
    .select("id", { count: "exact", head: true })
    .not("excluido_em", "is", null);

  const lista: ProjetoCartao[] = linhas.map((l) => {
    const g = galeriaDe(l);
    const c = (g?.capa_asset_id ? capas.get(g.capa_asset_id) : undefined) ?? l.capa?.[0] ?? null;
    return {
      id: l.id,
      titulo: l.titulo,
      tipo: l.tipo,
      cliente_nome: l.cliente_nome,
      criado_em: l.criado_em,
      arquivado: l.arquivado,
      publicada: !!g?.publicada,
      visualizacoes: g?.visualizacoes ?? 0,
      arquivos: l.assets?.[0]?.count ?? 0,
      capa: c ? (c.chave_thumb ?? c.chave_preview ?? c.chave_original) : null,
    };
  });

  return (
    <GaleriasLista
      tenantId={estudio.id}
      projetos={lista}
      naLixeira={naLixeira ?? 0}
      temPix={!!estudio.pix_chave}
    />
  );
}
