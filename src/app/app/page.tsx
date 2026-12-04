import { estudioAtual } from "@/lib/estudio";
import {
  calcularVisaoGeral,
  contatoDe,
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
  // Agenda: da semana passada até quatro semanas à frente (para navegar no calendário).
  const seg = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - ((agora.getDay() + 6) % 7));
  const agendaDe = new Date(seg.getTime() - 7 * 86400000).toISOString();
  const agendaAte = new Date(seg.getTime() + 35 * 86400000).toISOString();
  const ha30 = new Date(agora.getTime() - 30 * 86400000).toISOString();

  const [janelaRes, abertoRes, eventosRes, atvRes, naoLidasRes, galerias, noAr, fotos, clientes, visitas, negRes] =
    await Promise.all([
      supabase.from("fin_lancamentos").select(SELECT_FIN).gte("competencia", de).lte("competencia", ate),
      supabase.from("fin_lancamentos").select(SELECT_FIN).eq("tipo", "receita").eq("pago", false),
      supabase
        .from("eventos")
        .select("id, titulo, cliente_nome, inicio, fim, local, status, cor, dia_inteiro")
        .neq("status", "cancelado")
        .lt("inicio", agendaAte)
        .or(`inicio.gte.${agendaDe},fim.gte.${agendaDe}`)
        .order("inicio", { ascending: true })
        .limit(200),
      supabase.from("atividades").select("id, tipo, texto, link, lida, criado_em").order("criado_em", { ascending: false }).limit(8),
      supabase.from("atividades").select("id", { count: "exact", head: true }).eq("lida", false),
      supabase.from("projects").select("id", { count: "exact", head: true }),
      supabase.from("galleries").select("id", { count: "exact", head: true }).eq("publicada", true),
      supabase.from("assets").select("id", { count: "exact", head: true }).is("excluido_em", null),
      supabase.from("fin_contatos").select("id", { count: "exact", head: true }).eq("tipo", "cliente"),
      supabase.from("visitas").select("id", { count: "exact", head: true }).gte("criado_em", ha30),
      supabase.from("fin_negocios").select("valor_centavos").not("etapa", "in", "(ganho,perdido)"),
    ]);

  const janela = (janelaRes.data ?? []) as unknown as Lancamento[];
  const aberto = (abertoRes.data ?? []) as unknown as Lancamento[];
  const visao = calcularVisaoGeral(janela, aberto, periodo);
  const alvo = periodoISO(periodo);
  const receitasMes = janela.filter((l) => l.tipo === "receita" && l.competencia.slice(0, 7) === alvo);
  const receitaCat = fatiaCategoria(receitasMes, "receita");

  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const hojeISO = iso(agora);
  const item = (l: Lancamento) => ({
    id: l.id,
    descricao: l.descricao,
    contato: contatoDe(l)?.nome ?? null,
    valor: l.valor_centavos,
    vencimento: l.vencimento,
  });
  const porVenc = (a: Lancamento, b: Lancamento) => a.vencimento.localeCompare(b.vencimento);
  const receberLista = [...aberto].sort(porVenc).slice(0, 3).map(item);
  const pagarAberto = janela.filter((l) => l.tipo === "despesa" && !l.pago).sort(porVenc);
  const pagarLista = pagarAberto.slice(0, 3).map(item);
  const proximos7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + i);
    const chave = iso(d);
    return {
      rotulo: d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "").slice(0, 3),
      hoje: i === 0,
      valor: aberto.filter((l) => l.vencimento === chave).reduce((n, l) => n + l.valor_centavos, 0),
    };
  });

  return (
    <DashboardInicio
      receberLista={receberLista}
      receberQtd={aberto.length}
      pagarLista={pagarLista}
      pagarQtd={pagarAberto.length}
      proximos7={proximos7}
      pipeline={{
        qtd: (negRes.data ?? []).length,
        valor: (negRes.data ?? []).reduce((n, x) => n + Number(x.valor_centavos), 0),
      }}
      tenantId={estudio.id}
      nome={estudio.nome}
      hojeISO={hojeISO}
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
  cor?: string | null;
  dia_inteiro?: boolean | null;
};
export type NotificacaoInicio = {
  id: string;
  tipo: string;
  texto: string;
  link: string | null;
  lida: boolean;
  criado_em: string;
};
