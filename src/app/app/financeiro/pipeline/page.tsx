import { estudioAtual } from "@/lib/estudio";
import Pipeline, { type EtapaLinha, type Negocio } from "@/components/financeiro/Pipeline";
import type { Categoria, Contato } from "@/components/financeiro/NovoLancamento";

export default async function PipelinePagina() {
  const { supabase, estudio } = await estudioAtual();
  const [etRes, negRes, catRes, contRes] = await Promise.all([
    supabase.from("fin_etapas").select("id, chave, nome, dica, prob, ordem, tipo").order("ordem"),
    supabase
      .from("fin_negocios")
      .select(
        "id, titulo, contato_id, categoria_id, valor_centavos, etapa, probabilidade, previsao, proxima_acao, proxima_acao_em, observacao, lancamento_id, fechado_em, criado_em, maior_etapa, contato:fin_contatos(nome)",
      )
      .order("criado_em", { ascending: false })
      .limit(400),
    supabase.from("fin_categorias").select("id, nome, tipo, grupo, cor").order("tipo").order("ordem"),
    supabase.from("fin_contatos").select("id, nome, tipo").order("nome"),
  ]);
  return (
    <Pipeline
      tenantId={estudio.id}
      etapas={(etRes.data ?? []) as EtapaLinha[]}
      negocios={(negRes.data ?? []) as unknown as Negocio[]}
      categorias={(catRes.data ?? []) as Categoria[]}
      contatos={(contRes.data ?? []) as Contato[]}
    />
  );
}
