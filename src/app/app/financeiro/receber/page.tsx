import { estudioAtual } from "@/lib/estudio";
import type { Lancamento } from "@/lib/financeiro";
import ListaLancamentos from "@/components/financeiro/ListaLancamentos";
import type { Categoria, Contato } from "@/components/financeiro/NovoLancamento";

const SELECT =
  "id, tipo, descricao, valor_centavos, vencimento, competencia, pago, pago_em, recorrente, categoria_id, contato_id, categoria:fin_categorias(nome,grupo,cor), contato:fin_contatos(nome)";

export default async function AReceber() {
  const { supabase, estudio } = await estudioAtual();
  const [lancRes, catRes, contRes] = await Promise.all([
    supabase.from("fin_lancamentos").select(SELECT).eq("tipo", "receita").order("vencimento", { ascending: false }).limit(300),
    supabase.from("fin_categorias").select("id, nome, tipo, grupo, cor").order("tipo").order("ordem"),
    supabase.from("fin_contatos").select("id, nome, tipo").order("nome"),
  ]);
  return (
    <ListaLancamentos
      tenantId={estudio.id}
      tipo="receita"
      itens={(lancRes.data ?? []) as unknown as Lancamento[]}
      categorias={(catRes.data ?? []) as Categoria[]}
      contatos={(contRes.data ?? []) as Contato[]}
    />
  );
}
