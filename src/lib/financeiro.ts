// Cálculos do financeiro. Recebe os lançamentos e devolve os números da
// visão geral: receita recebida, a receber, despesas, lucro, fluxo etc.

export type Periodo = { ano: number; mes: number }; // mes: 1-12

export type CategoriaRef = { nome: string; grupo: string | null; cor: string } | null;
export type ContatoRef = { nome: string } | null;

export type Lancamento = {
  id: string;
  tipo: "receita" | "despesa";
  descricao: string;
  valor_centavos: number;
  recebido_centavos?: number; // soma dos pagamentos parciais (0 se nenhum)
  vencimento: string;
  competencia: string;
  pago: boolean;
  pago_em: string | null;
  recorrente: boolean;
  categoria_id: string | null;
  contato_id: string | null;
  parcela_num?: number | null; // posição da parcela (1, 2, 3…) ou null se à vista
  parcela_total?: number | null; // total de parcelas do grupo
  categoria: CategoriaRef | CategoriaRef[];
  contato: ContatoRef | ContatoRef[];
};

// Colunas lidas em todas as telas do financeiro (inclui o recebido parcial e as parcelas).
export const SELECT_LANCAMENTO =
  "id, tipo, descricao, valor_centavos, recebido_centavos, vencimento, competencia, pago, pago_em, recorrente, categoria_id, contato_id, parcela_num, parcela_total, categoria:fin_categorias(nome,grupo,cor), contato:fin_contatos(nome)";

const um = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);
export const catDe = (l: Lancamento) => um(l.categoria);
export const contatoDe = (l: Lancamento) => um(l.contato);

// Quanto já entrou de um lançamento. "Pago" (quitado pelo atalho) conta o valor
// cheio; caso contrário, a soma dos pagamentos parciais.
export const recebidoDe = (l: Lancamento) =>
  l.pago ? l.valor_centavos : Math.min(l.recebido_centavos ?? 0, l.valor_centavos);
// Quanto ainda falta receber/pagar.
export const faltaDe = (l: Lancamento) => Math.max(0, l.valor_centavos - recebidoDe(l));
// Está totalmente quitado?
export const quitadoDe = (l: Lancamento) => recebidoDe(l) >= l.valor_centavos;

// ---------- cobranças da semana ----------
export type ItemCobranca = {
  id: string;
  descricao: string;
  cliente: string | null;
  valor_centavos: number;
  falta: number;
  vencimento: string;
  dias: number; // dias até o vencimento (negativo = vencido)
  parcela: string | null; // ex.: "2/6" ou null
};
export type Cobrancas = {
  vencidas: ItemCobranca[];
  semana: ItemCobranca[];
  totalVencido: number;
  totalSemana: number;
};

// A partir das receitas em aberto, separa o que já venceu e o que vence nos
// próximos 7 dias — para o painel de cobranças do dashboard.
export function cobrancasDaSemana(aberto: Lancamento[]): Cobrancas {
  const itens: ItemCobranca[] = aberto
    .filter((l) => faltaDe(l) > 0)
    .map((l) => ({
      id: l.id,
      descricao: l.descricao,
      cliente: contatoDe(l)?.nome ?? null,
      valor_centavos: l.valor_centavos,
      falta: faltaDe(l),
      vencimento: l.vencimento,
      dias: diasAte(l.vencimento),
      parcela: l.parcela_total && l.parcela_total > 1 ? `${l.parcela_num}/${l.parcela_total}` : null,
    }));
  const vencidas = itens.filter((i) => i.dias < 0).sort((a, b) => a.dias - b.dias);
  const semana = itens.filter((i) => i.dias >= 0 && i.dias <= 7).sort((a, b) => a.dias - b.dias);
  return {
    vencidas,
    semana,
    totalVencido: vencidas.reduce((n, i) => n + i.falta, 0),
    totalSemana: semana.reduce((n, i) => n + i.falta, 0),
  };
}

// ---------- período ----------
export function periodoAtual(): Periodo {
  const d = new Date();
  return { ano: d.getFullYear(), mes: d.getMonth() + 1 };
}
export function parsePeriodo(s?: string | null): Periodo {
  if (s && /^\d{4}-\d{2}$/.test(s)) {
    const [a, m] = s.split("-").map(Number);
    if (m >= 1 && m <= 12) return { ano: a, mes: m };
  }
  return periodoAtual();
}
export const periodoISO = (p: Periodo) => `${p.ano}-${String(p.mes).padStart(2, "0")}`;
export const inicioMes = (p: Periodo) => `${periodoISO(p)}-01`;
export function fimMes(p: Periodo) {
  const dias = new Date(p.ano, p.mes, 0).getDate();
  return `${periodoISO(p)}-${String(dias).padStart(2, "0")}`;
}
export function desloca(p: Periodo, n: number): Periodo {
  const d = new Date(p.ano, p.mes - 1 + n, 1);
  return { ano: d.getFullYear(), mes: d.getMonth() + 1 };
}
export function nomeMes(p: Periodo) {
  const s = new Date(p.ano, p.mes - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
const mesDe = (iso: string) => iso.slice(0, 7); // "2026-10-05" -> "2026-10"

// Fatia os lançamentos de um tipo por categoria (para rosca/legenda).
export function fatiaCategoria(lancs: Lancamento[], tipo: "receita" | "despesa") {
  const m = new Map<string, { nome: string; cor: string; total: number }>();
  for (const l of lancs) {
    if (l.tipo !== tipo) continue;
    const c = catDe(l);
    const nome = c?.nome ?? "Sem categoria";
    const it = m.get(nome) ?? { nome, cor: c?.cor ?? "#9a938a", total: 0 };
    it.total += l.valor_centavos;
    m.set(nome, it);
  }
  return [...m.values()].sort((a, b) => b.total - a.total);
}

// ---------- números ----------
const soma = (l: Lancamento[]) => l.reduce((n, x) => n + x.valor_centavos, 0);

export type ItemCategoria = { nome: string; cor: string; total: number; pago: number; aPagar: number };
export type GrupoCategoria = { grupo: string; rotulo: string; total: number; pago: number; aPagar: number; itens: ItemCategoria[] };
export type BarraMes = { rotulo: string; atual: boolean; entradas: number; recebido: number; saidas: number; saldo: number };
export type LucroCliente = { nome: string; receita: number; custo: number; lucro: number };

export type VisaoGeral = {
  receitaRecebida: number;
  aReceber: number;
  aReceberQtd: number;
  despesaPaga: number;
  despesaFixaPaga: number;
  despesaVariavelPaga: number;
  aPagar: number;
  aPagarQtd: number;
  lucroRealizado: number;
  margem: number;
  lucroProjetado: number;
  saldo: number;
  receitaRecorrente: number;
  ticketMedio: number;
  clientesNoPeriodo: number;
  inadimplenciaPct: number;
  vencidoValor: number;
  emAbertoQtd: number;
  proximoReceberDias: number | null;
  proximoPagarDias: number | null;
  fluxo: BarraMes[];
  despesasPorCategoria: GrupoCategoria[];
  lucroPorCliente: LucroCliente[];
};

const diasAte = (iso: string) => {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const d = new Date(iso + "T00:00:00");
  return Math.round((d.getTime() - hoje.getTime()) / 86400000);
};

// `janela` = lançamentos dos últimos 6 meses (para o gráfico).
// `aberto`  = todas as receitas ainda não pagas (para a inadimplência global).
export function calcularVisaoGeral(janela: Lancamento[], aberto: Lancamento[], p: Periodo): VisaoGeral {
  const alvo = periodoISO(p);
  const doMes = janela.filter((l) => mesDe(l.competencia) === alvo);

  const receitas = doMes.filter((l) => l.tipo === "receita");
  const despesas = doMes.filter((l) => l.tipo === "despesa");

  // Recebido/pago contam os pagamentos parciais; "a receber/pagar" é o que falta.
  const somaReceb = (l: Lancamento[]) => l.reduce((n, x) => n + recebidoDe(x), 0);
  const somaFalta = (l: Lancamento[]) => l.reduce((n, x) => n + faltaDe(x), 0);

  const receitaRecebida = somaReceb(receitas);
  const aReceberLista = receitas.filter((l) => !quitadoDe(l));
  const aReceber = somaFalta(aReceberLista);

  const despesaPaga = somaReceb(despesas);
  const despesaFixaPaga = somaReceb(despesas.filter((l) => catDe(l)?.grupo === "fixa"));
  const despesaVariavelPaga = despesaPaga - despesaFixaPaga;
  const aPagarLista = despesas.filter((l) => !quitadoDe(l));
  const aPagar = somaFalta(aPagarLista);

  const lucroRealizado = receitaRecebida - despesaPaga;
  const margem = receitaRecebida > 0 ? Math.round((lucroRealizado / receitaRecebida) * 100) : 0;
  const lucroProjetado = receitaRecebida + aReceber - (despesaPaga + aPagar);
  const saldo = aReceber - aPagar;

  const receitaRecorrente = soma(receitas.filter((l) => l.recorrente));

  const clientes = new Set(receitas.filter((l) => recebidoDe(l) > 0 && l.contato_id).map((l) => l.contato_id));
  const clientesNoPeriodo = clientes.size;
  const ticketMedio = clientesNoPeriodo > 0 ? Math.round(receitaRecebida / clientesNoPeriodo) : 0;

  // Inadimplência: sobre o que falta receber de todas as receitas em aberto.
  const totalAberto = somaFalta(aberto);
  const vencidas = aberto.filter((l) => diasAte(l.vencimento) < 0);
  const vencidoValor = somaFalta(vencidas);
  const inadimplenciaPct = totalAberto > 0 ? Math.round((vencidoValor / totalAberto) * 100) : 0;
  const emAbertoQtd = aberto.length;

  const proxReceber = aReceberLista.map((l) => diasAte(l.vencimento)).sort((a, b) => a - b)[0];
  const proxPagar = aPagarLista.map((l) => diasAte(l.vencimento)).sort((a, b) => a - b)[0];

  // Fluxo dos últimos 6 meses.
  const fluxo: BarraMes[] = [];
  for (let i = 5; i >= 0; i--) {
    const pm = desloca(p, -i);
    const chave = periodoISO(pm);
    const doMesM = janela.filter((l) => mesDe(l.competencia) === chave);
    const entradas = soma(doMesM.filter((l) => l.tipo === "receita"));
    const saidas = soma(doMesM.filter((l) => l.tipo === "despesa"));
    fluxo.push({
      rotulo: new Date(pm.ano, pm.mes - 1, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
      atual: i === 0,
      entradas,
      recebido: somaReceb(doMesM.filter((l) => l.tipo === "receita")),
      saidas,
      saldo: entradas - saidas,
    });
  }

  // Despesas por categoria, agrupadas em fixa/variável.
  const porGrupo: Record<string, GrupoCategoria> = {
    fixa: { grupo: "fixa", rotulo: "Despesas fixas", total: 0, pago: 0, aPagar: 0, itens: [] },
    variavel: { grupo: "variavel", rotulo: "Despesas variáveis", total: 0, pago: 0, aPagar: 0, itens: [] },
  };
  const mapaCat = new Map<string, ItemCategoria & { grupo: string }>();
  for (const l of despesas) {
    const c = catDe(l);
    const grupo = c?.grupo === "fixa" ? "fixa" : "variavel";
    const nome = c?.nome ?? "Sem categoria";
    const chave = `${grupo}·${nome}`;
    let item = mapaCat.get(chave);
    if (!item) {
      item = { nome, cor: c?.cor ?? "#9a938a", total: 0, pago: 0, aPagar: 0, grupo };
      mapaCat.set(chave, item);
    }
    item.total += l.valor_centavos;
    item.pago += recebidoDe(l);
    item.aPagar += faltaDe(l);
  }
  for (const item of mapaCat.values()) {
    const g = porGrupo[item.grupo];
    g.total += item.total;
    g.pago += item.pago;
    g.aPagar += item.aPagar;
    g.itens.push({ nome: item.nome, cor: item.cor, total: item.total, pago: item.pago, aPagar: item.aPagar });
  }
  for (const g of Object.values(porGrupo)) g.itens.sort((a, b) => b.total - a.total);
  const despesasPorCategoria = [porGrupo.fixa, porGrupo.variavel].filter((g) => g.itens.length > 0);

  // Lucro por cliente (receita − despesas vinculadas ao mesmo contato).
  const porCliente = new Map<string, LucroCliente>();
  for (const l of doMes) {
    const contato = contatoDe(l);
    if (!l.contato_id || !contato) continue;
    let r = porCliente.get(l.contato_id);
    if (!r) {
      r = { nome: contato.nome, receita: 0, custo: 0, lucro: 0 };
      porCliente.set(l.contato_id, r);
    }
    if (l.tipo === "receita") r.receita += l.valor_centavos;
    else r.custo += l.valor_centavos;
  }
  const lucroPorCliente = [...porCliente.values()]
    .filter((r) => r.receita > 0) // só clientes (quem gerou receita), não fornecedores
    .map((r) => ({ ...r, lucro: r.receita - r.custo }))
    .sort((a, b) => b.lucro - a.lucro);

  return {
    receitaRecebida,
    aReceber,
    aReceberQtd: aReceberLista.length,
    despesaPaga,
    despesaFixaPaga,
    despesaVariavelPaga,
    aPagar,
    aPagarQtd: aPagarLista.length,
    lucroRealizado,
    margem,
    lucroProjetado,
    saldo,
    receitaRecorrente,
    ticketMedio,
    clientesNoPeriodo,
    inadimplenciaPct,
    vencidoValor,
    emAbertoQtd,
    proximoReceberDias: proxReceber ?? null,
    proximoPagarDias: proxPagar ?? null,
    fluxo,
    despesasPorCategoria,
    lucroPorCliente,
  };
}
