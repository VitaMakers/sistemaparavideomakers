import { estudioAtual } from "@/lib/estudio";
import {
  calcularVisaoGeral,
  desloca,
  fimMes,
  inicioMes,
  parsePeriodo,
  type Lancamento,
} from "@/lib/financeiro";
import FinanceiroVisao from "@/components/financeiro/FinanceiroVisao";
import type { Categoria, Contato } from "@/components/financeiro/NovoLancamento";

const SELECT =
  "id, tipo, descricao, valor_centavos, vencimento, competencia, pago, pago_em, recorrente, categoria_id, contato_id, categoria:fin_categorias(nome,grupo,cor), contato:fin_contatos(nome)";

export default async function FinanceiroPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string }>;
}) {
  const { supabase, estudio } = await estudioAtual();
  const { mes } = await searchParams;
  const periodo = parsePeriodo(mes);

  const de = inicioMes(desloca(periodo, -5));
  const ate = fimMes(periodo);

  const [janelaRes, abertoRes, catRes, contRes] = await Promise.all([
    supabase.from("fin_lancamentos").select(SELECT).gte("competencia", de).lte("competencia", ate),
    supabase.from("fin_lancamentos").select(SELECT).eq("tipo", "receita").eq("pago", false),
    supabase.from("fin_categorias").select("id, nome, tipo, grupo, cor").order("tipo").order("ordem"),
    supabase.from("fin_contatos").select("id, nome, tipo").order("nome"),
  ]);

  const janela = (janelaRes.data ?? []) as unknown as Lancamento[];
  const aberto = (abertoRes.data ?? []) as unknown as Lancamento[];
  const visao = calcularVisaoGeral(janela, aberto, periodo);

  return (
    <FinanceiroVisao
      tenantId={estudio.id}
      periodo={periodo}
      visao={visao}
      categorias={(catRes.data ?? []) as Categoria[]}
      contatos={(contRes.data ?? []) as Contato[]}
    />
  );
}
