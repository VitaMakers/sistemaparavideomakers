import { estudioAtual } from "@/lib/estudio";
import {
  calcularVisaoGeral,
  desloca,
  fatiaCategoria,
  fimMes,
  inicioMes,
  periodoAtual,
  periodoISO,
  type Lancamento,
} from "@/lib/financeiro";
import DashboardInicio from "@/components/inicio/DashboardInicio";

const SELECT_FIN =
  "id, tipo, descricao, valor_centavos, vencimento, competencia, pago, pago_em, recorrente, categoria_id, contato_id, categoria:fin_categorias(nome,grupo,cor), contato:fin_contatos(nome)";

export default async function Inicio() {
  const { supabase, estudio } = await estudioAtual();
  const periodo = periodoAtual();
  const de = inicioMes(desloca(periodo, -5));
  const ate = fimMes(periodo);

  const agora = new Date();
  const inicioHoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate()).toISOString();
  const ha30 = new Date(agora.getTime() - 30 * 86400000).toISOString();

  const [janelaRes, abertoRes, eventosRes, atvRes, naoLidasRes, galerias, noAr, fotos, clientes, visitas] =
    await Promise.all([
      supabase.from("fin_lancamentos").select(SELECT_FIN).gte("competencia", de).lte("competencia", ate),
      supabase.from("fin_lancamentos").select(SELECT_FIN).eq("tipo", "receita").eq("pago", false),
      supabase
        .from("eventos")
        .select("id, titulo, cliente_nome, inicio, fim, local, status")
        .neq("status", "cancelado")
        .gte("inicio", inicioHoje)
        .order("inicio", { ascending: true })
        .limit(24),
      supabase.from("atividades").select("id, tipo, texto, link, lida, criado_em").order("criado_em", { ascending: false }).limit(8),
      supabase.from("atividades").select("id", { count: "exact", head: true }).eq("lida", false),
      supabase.from("projects").select("id", { count: "exact", head: true }),
      supabase.from("galleries").select("id", { count: "exact", head: true }).eq("publicada", true),
      supabase.from("assets").select("id", { count: "exact", head: true }).is("excluido_em", null),
      supabase.from("fin_contatos").select("id", { count: "exact", head: true }).eq("tipo", "cliente"),
      supabase.from("visitas").select("id", { count: "exact", head: true }).gte("criado_em", ha30),
    ]);

  const janela = (janelaRes.data ?? []) as unknown as Lancamento[];
  const aberto = (abertoRes.data ?? []) as unknown as Lancamento[];
  const visao = calcularVisaoGeral(janela, aberto, periodo);
  const alvo = periodoISO(periodo);
  const receitasMes = janela.filter((l) => l.tipo === "receita" && l.competencia.slice(0, 7) === alvo);
  const receitaCat = fatiaCategoria(receitasMes, "receita");

  return (
    <DashboardInicio
      tenantId={estudio.id}
      nome={estudio.nome}
      hojeISO={inicioHoje.slice(0, 10)}
      topo={{
        clientes: clientes.count ?? 0,
        galerias: galerias.count ?? 0,
        galeriasNoAr: noAr.count ?? 0,
        fotos: fotos.count ?? 0,
        visitas: visitas.count ?? 0,
        aReceber: visao.aReceber,
        receitaMes: visao.receitaRecebida,
      }}
      fin={{
        receitaRecebida: visao.receitaRecebida,
        aReceber: visao.aReceber,
        aReceberQtd: visao.aReceberQtd,
        aPagar: visao.aPagar,
        aPagarQtd: visao.aPagarQtd,
        saldo: visao.saldo,
        margem: visao.margem,
        despesaPaga: visao.despesaPaga,
        lucroRealizado: visao.lucroRealizado,
        fluxo: visao.fluxo,
        receitaCat,
      }}
      eventos={(eventosRes.data ?? []) as EventoInicio[]}
      notificacoes={(atvRes.data ?? []) as NotificacaoInicio[]}
      naoLidas={naoLidasRes.count ?? 0}
    />
  );
}

export type EventoInicio = {
  id: string;
  titulo: string;
  cliente_nome: string | null;
  inicio: string;
  fim: string | null;
  local: string | null;
  status: string;
};
export type NotificacaoInicio = {
  id: string;
  tipo: string;
  texto: string;
  link: string | null;
  lida: boolean;
  criado_em: string;
};
