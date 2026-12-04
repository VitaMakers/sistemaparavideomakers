"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { paraCentavos, reais } from "@/lib/formato";
import type { Categoria, Contato } from "./NovoLancamento";

export type Negocio = {
  id: string;
  titulo: string;
  contato_id: string | null;
  categoria_id: string | null;
  valor_centavos: number;
  etapa: string;
  probabilidade: number;
  previsao: string | null;
  proxima_acao: string | null;
  proxima_acao_em: string | null;
  observacao: string | null;
  lancamento_id: string | null;
  fechado_em: string | null;
  criado_em: string;
  maior_etapa: number;
  contato: { nome: string } | { nome: string }[] | null;
};

export const ETAPAS = [
  { chave: "contato", rotulo: "Novo contato", curto: "Contato", dica: "Primeiro contato e entendimento do pedido", prob: 20 },
  { chave: "proposta", rotulo: "Proposta", curto: "Proposta", dica: "Orçamento enviado ao cliente", prob: 50 },
  { chave: "negociacao", rotulo: "Negociação", curto: "Negociação", dica: "Ajustando data, valor e contrato", prob: 75 },
  { chave: "ganho", rotulo: "Fechado e ganho", curto: "Fechado e ganho", dica: "Já lançado em A Receber", prob: 100 },
  { chave: "perdido", rotulo: "Perdido", curto: "Perdido", dica: "Não fechou", prob: 0 },
] as const;
const ORDEM = ["contato", "proposta", "negociacao", "ganho"];

const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const dia = (iso: string) =>
  new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
const nomeContato = (n: Negocio) => (Array.isArray(n.contato) ? n.contato[0]?.nome : n.contato?.nome) ?? null;
const campoValor = (c: number) => (c / 100).toFixed(2).replace(".", ",");
const iniciais = (s: string) =>
  s.split(/\s+/).filter((p) => /^[A-Za-zÀ-ÿ0-9]/.test(p)).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
function curto(centavos: number): string {
  const v = Math.abs(centavos) / 100;
  const sinal = centavos < 0 ? "−" : "";
  const f = (n: number, d: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: d });
  if (v >= 1e6) return `${sinal}R$ ${f(v / 1e6, 2)} mi`;
  if (v >= 1e4) return `${sinal}R$ ${f(v / 1e3, 1)} mil`;
  return `${sinal}R$ ${f(v, 0)}`;
}

export default function Pipeline({
  tenantId, negocios, categorias, contatos,
}: {
  tenantId: string;
  negocios: Negocio[];
  categorias: Categoria[];
  contatos: Contato[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<{ editar?: Negocio; etapa?: string } | null>(null);
  const [filtro, setFiltro] = useState<string>("todos");
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; erro?: boolean } | null>(null);

  const abertos = negocios.filter((n) => n.etapa !== "ganho" && n.etapa !== "perdido");
  const ganhos = negocios.filter((n) => n.etapa === "ganho");
  const perdidos = negocios.filter((n) => n.etapa === "perdido");
  const soma = (l: Negocio[]) => l.reduce((t, n) => t + n.valor_centavos, 0);
  const ponderado = abertos.reduce((t, n) => t + Math.round((n.valor_centavos * n.probabilidade) / 100), 0);
  const decididos = ganhos.length + perdidos.length;
  const vitoria = decididos > 0 ? Math.round((ganhos.length / decididos) * 100) : null;

  // Funil: quantos negócios já chegaram a cada etapa.
  const funil = ORDEM.map((_, i) => negocios.filter((n) => n.maior_etapa >= i).length);

  // Ciclo: dias entre criar e ganhar.
  const ciclos = ganhos
    .filter((n) => n.fechado_em)
    .map((n) => Math.max(0, (new Date(n.fechado_em + "T12:00:00").getTime() - new Date(n.criado_em).getTime()) / 86400000));
  const cicloMedio = ciclos.length ? ciclos.reduce((a, b) => a + b, 0) / ciclos.length : null;

  const faixas = [
    { rotulo: "Grandes (acima de R$ 5 mil)", itens: abertos.filter((n) => n.valor_centavos > 500000) },
    { rotulo: "Médios (R$ 1,5 mil a R$ 5 mil)", itens: abertos.filter((n) => n.valor_centavos >= 150000 && n.valor_centavos <= 500000) },
    { rotulo: "Pequenos (até R$ 1,5 mil)", itens: abertos.filter((n) => n.valor_centavos < 150000) },
  ];

  const colunas = ETAPAS.filter((e) =>
    filtro === "todos" ? e.chave !== "perdido" : e.chave === filtro,
  );

  // Muda a etapa. Ao ganhar, o negócio vira uma receita a receber no financeiro.
  async function mover(n: Negocio, etapa: string) {
    if (n.etapa === etapa) return;
    setOcupado(n.id);
    setAviso(null);
    const supabase = createClient();
    const alvo = ETAPAS.find((e) => e.chave === etapa)!;
    let lancamentoId = n.lancamento_id;
    let texto = "";

    if (etapa === "ganho" && !lancamentoId) {
      const vencimento = n.previsao && n.previsao >= hoje() ? n.previsao : hoje();
      const { data, error } = await supabase
        .from("fin_lancamentos")
        .insert({
          tenant_id: tenantId,
          tipo: "receita",
          descricao: n.titulo,
          valor_centavos: n.valor_centavos,
          vencimento,
          competencia: `${vencimento.slice(0, 7)}-01`,
          categoria_id: n.categoria_id,
          contato_id: n.contato_id,
          observacao: "Negócio fechado no pipeline",
        })
        .select("id")
        .single();
      if (error || !data) {
        setOcupado(null);
        setAviso({ texto: "Não foi possível lançar a receita. Tente de novo.", erro: true });
        return;
      }
      lancamentoId = data.id;
      texto = `"${n.titulo}" ganho: ${reais(n.valor_centavos)} entrou em A Receber, com vencimento em ${dia(vencimento)}.`;
    }

    if (n.etapa === "ganho" && etapa !== "ganho" && lancamentoId) {
      const { data: l } = await supabase.from("fin_lancamentos").select("pago").eq("id", lancamentoId).maybeSingle();
      if (l?.pago) {
        setOcupado(null);
        setAviso({ texto: "Este negócio já foi recebido no financeiro. Desmarque o recebimento em A Receber antes de reabrir.", erro: true });
        return;
      }
      if (l) await supabase.from("fin_lancamentos").delete().eq("id", lancamentoId);
      lancamentoId = null;
      texto = `"${n.titulo}" reaberto: a receita saiu de A Receber.`;
    }

    const idx = ORDEM.indexOf(etapa);
    const { error } = await supabase
      .from("fin_negocios")
      .update({
        etapa,
        probabilidade: alvo.prob,
        maior_etapa: Math.max(n.maior_etapa, idx),
        lancamento_id: lancamentoId,
        fechado_em: etapa === "ganho" || etapa === "perdido" ? hoje() : null,
        atualizado_em: new Date().toISOString(),
      })
      .eq("id", n.id);
    setOcupado(null);
    if (error) setAviso({ texto: "Não foi possível mover. Tente de novo.", erro: true });
    else if (texto) setAviso({ texto });
    router.refresh();
  }

  async function excluir(n: Negocio) {
    const extra = n.lancamento_id ? " A receita já lançada no financeiro continua lá." : "";
    if (!window.confirm(`Excluir o negócio "${n.titulo}"?${extra}`)) return;
    setOcupado(n.id);
    await createClient().from("fin_negocios").delete().eq("id", n.id);
    setOcupado(null);
    setForm(null);
    router.refresh();
  }

  const chips = [{ chave: "todos", rotulo: "Todos" }, ...ETAPAS.map((e) => ({ chave: e.chave, rotulo: e.curto }))];
  const coresFunil = ["var(--ink)", "var(--accent)", "#8d877e", "var(--ink)"];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 md:px-8 md:py-8">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-normal leading-none tracking-tight md:text-[2.2rem]">Pipeline de vendas &amp; etapas</h1>
          <p className="mt-2 text-sm text-muted">
            {reais(soma(abertos))} em aberto em {abertos.length} {abertos.length === 1 ? "negócio" : "negócios"} · {reais(ponderado)} ponderados.
            Arraste um cartão para movê-lo.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex max-w-full gap-0.5 overflow-x-auto rounded-full border border-line bg-panel p-1 no-scrollbar">
            {chips.map((c) => (
              <button
                key={c.chave} type="button" onClick={() => setFiltro(c.chave)}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs ${filtro === c.chave ? "bg-ink text-bg" : "text-ink hover:bg-panel-2"}`}
              >
                {c.rotulo}
              </button>
            ))}
          </div>
          <button type="button" className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-xs text-bg" onClick={() => setForm({ etapa: "contato" })}>
            <span className="text-sm leading-none">+</span> Novo negócio
          </button>
        </div>
      </div>

      {/* Funil + velocidade */}
      <div className="mt-5 grid gap-3 lg:grid-cols-[1.5fr_1fr]">
        <div className="dash-cartao">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-medium tracking-tight">Funil de conversão por etapa</h2>
              <p className="text-xs text-muted">Cada barra mostra quantos negócios da etapa anterior chegaram até aqui</p>
            </div>
            {vitoria !== null && (
              <span className="whitespace-nowrap rounded-full bg-accent px-2.5 py-1 text-[0.7rem] font-medium text-white">Taxa de vitória de {vitoria}%</span>
            )}
          </div>
          <div className="mt-4 flex flex-col gap-2.5">
            {ORDEM.map((chave, i) => {
              const et = ETAPAS.find((e) => e.chave === chave)!;
              const base = i === 0 ? funil[0] : funil[i - 1];
              const pct = base > 0 ? (funil[i] / base) * 100 : 0;
              return (
                <div key={chave} className="flex items-end gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-panel-2 text-[0.65rem] text-muted">0{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between text-xs">
                      <span>{i === 0 ? "Negócios criados" : `Chegou a ${et.rotulo.toLowerCase()}`}</span>
                      <span className="text-faint">{funil[i]} {funil[i] === 1 ? "negócio" : "negócios"}</span>
                    </div>
                    <div className="mt-1 h-4 rounded-full bg-panel-2">
                      <div
                        className="flex h-full items-center justify-end rounded-full pr-2 text-[0.65rem] text-white"
                        style={{ width: `${Math.max(pct, funil[i] > 0 ? 12 : 0)}%`, background: coresFunil[i] }}
                      >
                        {funil[i] > 0 && `${pct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} %`}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="dash-cartao">
          <h2 className="text-lg font-medium tracking-tight">Velocidade do ciclo de vendas</h2>
          <p className="text-xs text-muted">Tempo médio entre criar o negócio e fechar</p>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-4xl font-light tracking-tight">
              {cicloMedio === null ? "—" : cicloMedio.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}
            </span>
            <span className="text-sm text-muted">{cicloMedio === null ? "sem negócios ganhos ainda" : "dias"}</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-2xl border border-line bg-bg px-4 py-3">
              <div className="text-[0.7rem] text-muted">Pipeline aberto</div>
              <div className="mt-0.5 text-lg font-medium tracking-tight">{curto(soma(abertos))}</div>
            </div>
            <div className="rounded-2xl bg-ink px-4 py-3 text-bg">
              <div className="text-[0.7rem] opacity-70">Previsão ponderada</div>
              <div className="mt-0.5 text-lg font-medium tracking-tight" style={{ color: "#e0a583" }}>{curto(ponderado)}</div>
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-2">
            {faixas.map((f) => (
              <div key={f.rotulo} className="flex items-center gap-3 text-xs">
                <span className="min-w-0 flex-1 truncate text-muted">{f.rotulo}</span>
                <span className="h-1.5 w-24 rounded-full bg-panel-2 sm:w-32">
                  <span className="block h-full rounded-full bg-ink" style={{ width: `${abertos.length ? (f.itens.length / abertos.length) * 100 : 0}%` }} />
                </span>
                <span className="w-16 text-right">{f.itens.length} {f.itens.length === 1 ? "aberto" : "abertos"}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {aviso && (
        <p className={`mt-3 rounded-2xl px-4 py-3 text-sm ${aviso.erro ? "bg-[#f6e3df] text-[#a0453a]" : "bg-[#e3efe7] text-[#2f6a4f]"}`} role={aviso.erro ? "alert" : "status"}>
          {aviso.texto}{" "}
          {!aviso.erro && <Link href="/app/financeiro/receber" className="underline">Ver em A Receber</Link>}
        </p>
      )}

      {/* Quadro */}
      <div className="mt-3 flex gap-3 overflow-x-auto pb-4">
        {colunas.map((et) => {
          const itens = negocios.filter((n) => n.etapa === et.chave);
          const ganho = et.chave === "ganho";
          const perdido = et.chave === "perdido";
          const proxima = ORDEM[ORDEM.indexOf(et.chave) + 1];
          return (
            <div
              key={et.chave}
              onDragOver={(e) => { e.preventDefault(); setSobre(et.chave); }}
              onDragLeave={() => setSobre((s) => (s === et.chave ? null : s))}
              onDrop={(e) => {
                e.preventDefault();
                setSobre(null);
                const n = negocios.find((x) => x.id === arrastando);
                setArrastando(null);
                if (n) mover(n, et.chave);
              }}
              className={`flex w-[18.5rem] shrink-0 flex-col rounded-[26px] border bg-panel p-2.5 transition-colors ${filtro === "todos" ? "lg:w-auto lg:min-w-0 lg:flex-1" : "sm:w-[22rem]"} ${sobre === et.chave ? "border-ink" : "border-line"}`}
            >
              <div className="flex items-center gap-2 px-2 pt-1.5">
                <span className={`h-1.5 w-1.5 rounded-full ${ganho ? "bg-ink" : et.chave === "negociacao" ? "bg-accent" : "bg-faint"}`} />
                <span className="text-sm font-medium">{et.rotulo}</span>
                <span className="rounded-full bg-panel-2 px-1.5 text-[0.65rem] text-muted">{itens.length}</span>
                <span className="ml-auto text-xs font-medium">{curto(soma(itens))}</span>
              </div>
              <div className="px-2 pb-2.5 pt-0.5 text-[0.7rem] text-faint">{et.dica}</div>

              <div className="flex min-h-[6rem] flex-1 flex-col gap-2.5">
                {itens.map((n) => {
                  const atrasada = !ganho && !perdido && n.proxima_acao_em && n.proxima_acao_em < hoje();
                  const escuro = ganho;
                  const cliente = nomeContato(n);
                  return (
                    <div
                      key={n.id}
                      draggable
                      onDragStart={() => setArrastando(n.id)}
                      onDragEnd={() => setArrastando(null)}
                      className={`cursor-grab rounded-[20px] p-3.5 active:cursor-grabbing ${escuro ? "bg-ink text-bg" : "border border-line bg-bg"} ${ocupado === n.id || arrastando === n.id ? "opacity-50" : ""}`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[0.7rem] font-medium ${escuro ? "bg-white/15" : et.chave === "negociacao" ? "bg-accent-soft text-accent" : "bg-panel-2 text-ink"}`}>
                          {iniciais(cliente ?? n.titulo)}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium">{cliente ?? n.titulo}</div>
                          <div className="truncate text-xs opacity-60">{cliente ? n.titulo : "Sem cliente"}</div>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between text-[0.7rem]">
                        <span className="opacity-60">Probabilidade de ganhar</span>
                        <span className="font-medium">{n.probabilidade} %</span>
                      </div>
                      <div className={`mt-1 h-1 rounded-full ${escuro ? "bg-white/15" : "bg-panel-2"}`}>
                        <div className="h-full rounded-full" style={{ width: `${n.probabilidade}%`, background: ganho || et.chave === "negociacao" ? "var(--accent)" : "#8d877e" }} />
                      </div>

                      <div className="mt-3 flex items-end justify-between gap-2">
                        <span className="text-[0.7rem] opacity-60">
                          {ganho ? (n.fechado_em ? `Fechado em ${dia(n.fechado_em)}` : "Fechado") : perdido ? "Não fechou" : n.previsao ? `Encerra em ${dia(n.previsao)}` : "Sem previsão"}
                        </span>
                        <span className="whitespace-nowrap text-base font-medium tracking-tight" style={ganho ? { color: "#e0a583" } : undefined}>{reais(n.valor_centavos)}</span>
                      </div>
                      {n.proxima_acao && !ganho && !perdido && (
                        <div className={`mt-1.5 truncate text-[0.7rem] ${atrasada ? "text-[#a0453a]" : "opacity-60"}`}>
                          Próxima tarefa: {n.proxima_acao}{n.proxima_acao_em ? ` · ${dia(n.proxima_acao_em)}` : ""}
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <button type="button" onClick={() => setForm({ editar: n })} className={`rounded-full px-3.5 py-1.5 text-xs ${escuro ? "bg-white/15 hover:bg-white/25" : "border border-line bg-panel hover:border-ink"}`}>
                          Abrir negócio
                        </button>
                        {ganho ? (
                          <Link href="/app/financeiro/receber" className="rounded-full bg-accent px-3.5 py-1.5 text-xs font-medium text-white">✓ Em A Receber</Link>
                        ) : perdido ? (
                          <button type="button" disabled={ocupado === n.id} onClick={() => mover(n, "contato")} className="rounded-full bg-ink px-3.5 py-1.5 text-xs text-bg">Reabrir →</button>
                        ) : (
                          <button type="button" disabled={ocupado === n.id} onClick={() => mover(n, proxima)} className="rounded-full bg-ink px-3.5 py-1.5 text-xs text-bg">
                            {proxima === "ganho" ? "Ganhar" : "Avançar"} →
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {itens.length === 0 && <p className="px-2 py-6 text-center text-xs text-faint">Nenhum negócio nesta etapa.</p>}
                {!ganho && !perdido && (
                  <button type="button" className="rounded-[20px] border border-dashed border-line py-2.5 text-xs text-muted hover:border-ink hover:text-ink" onClick={() => setForm({ etapa: et.chave })}>
                    + Adicionar negócio
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {form && (
        <FormNegocio
          tenantId={tenantId}
          editar={form.editar}
          etapaInicial={form.etapa ?? "contato"}
          categorias={categorias}
          contatos={contatos}
          aoFechar={() => setForm(null)}
          aoMover={mover}
          aoExcluir={excluir}
        />
      )}
    </div>
  );
}

function FormNegocio({
  tenantId, editar, etapaInicial, categorias, contatos, aoFechar, aoMover, aoExcluir,
}: {
  tenantId: string;
  editar?: Negocio;
  etapaInicial: string;
  categorias: Categoria[];
  contatos: Contato[];
  aoFechar: () => void;
  aoMover: (n: Negocio, etapa: string) => Promise<void>;
  aoExcluir: (n: Negocio) => Promise<void>;
}) {
  const router = useRouter();
  const [titulo, setTitulo] = useState(editar?.titulo ?? "");
  const [contato, setContato] = useState(editar ? (nomeContato(editar) ?? "") : "");
  const [valor, setValor] = useState(editar ? campoValor(editar.valor_centavos) : "");
  const [etapa, setEtapa] = useState(editar?.etapa ?? etapaInicial);
  const [prob, setProb] = useState(editar?.probabilidade ?? ETAPAS.find((e) => e.chave === etapaInicial)?.prob ?? 20);
  const [previsao, setPrevisao] = useState(editar?.previsao ?? "");
  const [categoriaId, setCategoriaId] = useState(editar?.categoria_id ?? "");
  const [acao, setAcao] = useState(editar?.proxima_acao ?? "");
  const [acaoEm, setAcaoEm] = useState(editar?.proxima_acao_em ?? "");
  const [obs, setObs] = useState(editar?.observacao ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const mudouEtapa = !!editar && etapa !== editar.etapa;
  const fechado = etapa === "ganho" || etapa === "perdido";

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const centavos = paraCentavos(valor);
    if (!titulo.trim()) return setErro("Dê um nome ao negócio.");
    if (centavos <= 0) return setErro("Informe um valor maior que zero.");
    setOcupado(true);
    setErro("");
    const supabase = createClient();

    let contatoId: string | null = null;
    const nome = contato.trim();
    if (nome) {
      const achado = contatos.find((c) => c.tipo === "cliente" && c.nome.toLowerCase() === nome.toLowerCase());
      if (achado) contatoId = achado.id;
      else {
        const { data } = await supabase.from("fin_contatos").insert({ tenant_id: tenantId, nome, tipo: "cliente" }).select("id").single();
        contatoId = data?.id ?? null;
      }
    }

    const campos = {
      titulo: titulo.trim(),
      contato_id: contatoId,
      categoria_id: categoriaId || null,
      valor_centavos: centavos,
      probabilidade: Math.max(0, Math.min(100, Math.round(prob))),
      previsao: previsao || null,
      proxima_acao: acao.trim() || null,
      proxima_acao_em: acaoEm || null,
      observacao: obs.trim() || null,
      atualizado_em: new Date().toISOString(),
    };
    const inicial = etapa === "ganho" ? "contato" : etapa; // novo negócio já ganho passa pelo mover()
    const r = editar
      ? await supabase.from("fin_negocios").update(campos).eq("id", editar.id).select("id").single()
      : await supabase
          .from("fin_negocios")
          .insert({ ...campos, tenant_id: tenantId, etapa: inicial, maior_etapa: Math.max(0, ORDEM.indexOf(inicial)), fechado_em: inicial === "perdido" ? hoje() : null })
          .select("id")
          .single();
    if (r.error || !r.data) {
      setOcupado(false);
      return setErro("Não foi possível salvar. Tente de novo.");
    }
    // Negócio já ganho: mantém a receita vinculada (ainda não recebida) com os mesmos dados.
    if (editar?.lancamento_id && !mudouEtapa) {
      await supabase
        .from("fin_lancamentos")
        .update({ descricao: campos.titulo, valor_centavos: centavos, contato_id: contatoId, categoria_id: campos.categoria_id })
        .eq("id", editar.lancamento_id)
        .eq("pago", false);
    }
    const base: Negocio = {
      ...(editar ?? { id: r.data.id, lancamento_id: null, fechado_em: null, criado_em: new Date().toISOString(), maior_etapa: 0, contato: null }),
      ...campos,
      id: r.data.id,
      etapa: editar?.etapa ?? inicial,
    } as Negocio;
    if (mudouEtapa || (!editar && etapa === "ganho")) await aoMover(base, etapa);
    setOcupado(false);
    router.refresh();
    aoFechar();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={aoFechar}>
      <div className="dash max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-panel p-6 shadow-xl sm:rounded-3xl md:p-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-medium tracking-tight">{editar ? "Negócio" : "Novo negócio"}</h2>
          <button type="button" onClick={aoFechar} aria-label="Fechar" className="text-2xl leading-none text-muted hover:text-ink">×</button>
        </div>
        <p className="mt-1 text-sm text-muted">Um orçamento ou venda que você está acompanhando.</p>

        <form onSubmit={salvar} className="mt-6 flex flex-col gap-4">
          <div>
            <label className="rotulo" htmlFor="n-titulo">Negócio</label>
            <input id="n-titulo" className="campo" autoFocus maxLength={160} placeholder="Ex.: Casamento Marina & Léo" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="rotulo" htmlFor="n-cliente">Cliente</label>
              <input id="n-cliente" className="campo" list="n-clientes" maxLength={120} placeholder="Nome do cliente" value={contato} onChange={(e) => setContato(e.target.value)} />
              <datalist id="n-clientes">
                {contatos.filter((c) => c.tipo === "cliente").map((c) => <option key={c.id} value={c.nome} />)}
              </datalist>
            </div>
            <div>
              <label className="rotulo" htmlFor="n-valor">Valor (R$)</label>
              <input id="n-valor" className="campo" inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => setValor(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="rotulo" htmlFor="n-etapa">Etapa</label>
              <select
                id="n-etapa" className="campo" value={etapa}
                onChange={(e) => { setEtapa(e.target.value); setProb(ETAPAS.find((x) => x.chave === e.target.value)?.prob ?? prob); }}
              >
                {ETAPAS.map((e) => <option key={e.chave} value={e.chave}>{e.rotulo}</option>)}
              </select>
            </div>
            <div>
              <label className="rotulo" htmlFor="n-prev">Previsão de fechamento</label>
              <input id="n-prev" type="date" className="campo" value={previsao} onChange={(e) => setPrevisao(e.target.value)} />
            </div>
          </div>
          {etapa === "ganho" && editar?.etapa !== "ganho" && (
            <p className="rounded-xl bg-[#e3efe7] px-3 py-2 text-xs text-[#2f6a4f]">Ao salvar, o valor entra em A Receber no financeiro.</p>
          )}
          <div>
            <label className="rotulo" htmlFor="n-cat">Categoria da receita</label>
            <select id="n-cat" className="campo" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
              <option value="">Sem categoria</option>
              {categorias.filter((c) => c.tipo === "receita").map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </div>
          {!fechado && !mudouEtapa && (
            <div>
              <label className="rotulo" htmlFor="n-prob">Chance de fechar: {prob}%</label>
              <input id="n-prob" type="range" min={0} max={100} step={5} className="w-full accent-[#a0694a]" value={prob} onChange={(e) => setProb(Number(e.target.value))} />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <div>
              <label className="rotulo" htmlFor="n-acao">Próxima tarefa (opcional)</label>
              <input id="n-acao" className="campo" maxLength={160} placeholder="Ex.: Enviar proposta revisada" value={acao} onChange={(e) => setAcao(e.target.value)} />
            </div>
            <div>
              <label className="rotulo" htmlFor="n-acao-em">Para quando</label>
              <input id="n-acao-em" type="date" className="campo" value={acaoEm} onChange={(e) => setAcaoEm(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="rotulo" htmlFor="n-obs">Observação (opcional)</label>
            <input id="n-obs" className="campo" maxLength={240} value={obs} onChange={(e) => setObs(e.target.value)} />
          </div>

          {erro && <p className="text-sm text-[#b3261e]">{erro}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button className="botao" disabled={ocupado}>{ocupado ? "Salvando…" : editar ? "Salvar" : "Adicionar"}</button>
            <button type="button" className="botao claro" onClick={aoFechar}>Cancelar</button>
            {editar && (
              <button type="button" className="ml-auto text-sm text-[#a0453a] hover:underline" onClick={() => aoExcluir(editar)}>Excluir negócio</button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
