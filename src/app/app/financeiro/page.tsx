import { estudioAtual } from "@/lib/estudio";
import {
  calcularVisaoGeral,
  cobrancasDaSemana,
  desloca,
  fimMes,
  inicioMes,
  parsePeriodo,
  SELECT_LANCAMENTO as SELECT,
  type Lancamento,
} from "@/lib/financeiro";
import FinanceiroVisao from "@/components/financeiro/FinanceiroVisao";
import type { Categoria, Contato } from "@/components/financeiro/NovoLancamento";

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
  const cobrancas = cobrancasDaSemana(aberto);

  return (
    <FinanceiroVisao
      tenantId={estudio.id}
      periodo={periodo}
      visao={visao}
      cobrancas={cobrancas}
      categorias={(catRes.data ?? []) as Categoria[]}
      contatos={(contRes.data ?? []) as Contato[]}
    />
  );
}
