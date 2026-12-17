import { estudioAtual } from "@/lib/estudio";
import { SELECT_LANCAMENTO as SELECT, type Lancamento } from "@/lib/financeiro";
import ListaLancamentos from "@/components/financeiro/ListaLancamentos";
import type { Categoria, Contato } from "@/components/financeiro/NovoLancamento";

export default async function APagar() {
  const { supabase, estudio } = await estudioAtual();
  const [lancRes, catRes, contRes] = await Promise.all([
    supabase.from("fin_lancamentos").select(SELECT).eq("tipo", "despesa").order("vencimento", { ascending: false }).limit(300),
    supabase.from("fin_categorias").select("id, nome, tipo, grupo, cor").order("tipo").order("ordem"),
    supabase.from("fin_contatos").select("id, nome, tipo").order("nome"),
  ]);
  return (
    <ListaLancamentos
      tenantId={estudio.id}
      tipo="despesa"
      itens={(lancRes.data ?? []) as unknown as Lancamento[]}
      categorias={(catRes.data ?? []) as Categoria[]}
      contatos={(contRes.data ?? []) as Contato[]}
    />
  );
}
