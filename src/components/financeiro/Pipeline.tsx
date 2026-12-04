"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/PageHeader";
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
  contato: { nome: string } | { nome: string }[] | null;
};

export const ETAPAS = [
  { chave: "contato", rotulo: "Novo contato", prob: 20, cor: "#9a938a" },
  { chave: "proposta", rotulo: "Proposta enviada", prob: 50, cor: "#3b6ea5" },
  { chave: "negociacao", rotulo: "Negociação", prob: 75, cor: "#c58a3a" },
  { chave: "ganho", rotulo: "Fechado e ganho", prob: 100, cor: "#2f6a4f" },
  { chave: "perdido", rotulo: "Perdido", prob: 0, cor: "#a0453a" },
] as const;

const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const dia = (iso: string) =>
  new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
const nomeContato = (n: Negocio) => (Array.isArray(n.contato) ? n.contato[0]?.nome : n.contato?.nome) ?? null;
const campoValor = (c: number) => (c / 100).toFixed(2).replace(".", ",");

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
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; erro?: boolean } | null>(null);
  const [verPerdidos, setVerPerdidos] = useState(false);

  const abertos = negocios.filter((n) => n.etapa !== "ganho" && n.etapa !== "perdido");
  const ganhos = negocios.filter((n) => n.etapa === "ganho");
  const perdidos = negocios.filter((n) => n.etapa === "perdido");
  const mes = hoje().slice(0, 7);
  const ganhosMes = ganhos.filter((n) => (n.fechado_em ?? "").slice(0, 7) === mes);
  const soma = (l: Negocio[]) => l.reduce((t, n) => t + n.valor_centavos, 0);
  const ponderado = abertos.reduce((t, n) => t + Math.round((n.valor_centavos * n.probabilidade) / 100), 0);
  const decididos = ganhos.length + perdidos.length;
  const conversao = decididos > 0 ? Math.round((ganhos.length / decididos) * 100) : null;

  const colunas = ETAPAS.filter((e) => e.chave !== "perdido" || verPerdidos);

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

    const { error } = await supabase
      .from("fin_negocios")
      .update({
        etapa,
        probabilidade: alvo.prob,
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
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 py-8 md:px-10 md:py-12">
      <PageHeader
        eyebrow="Financeiro"
        titulo="Pipeline de vendas"
        acao={
          <button type="button" className="botao" onClick={() => setForm({ etapa: "contato" })}>
            + Novo negócio
          </button>
        }
      />
      <p className="mt-3 max-w-2xl text-sm text-muted">
        Acompanhe cada orçamento até o fechamento. Ao mover um negócio para “Fechado e ganho”, o valor entra
        sozinho em A Receber.
      </p>

      {/* Números */}
      <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[22px] bg-ink p-5 text-bg">
          <div className="text-xs opacity-70">Pipeline em aberto</div>
          <div className="mt-2 text-2xl font-medium tracking-tight">{reais(soma(abertos))}</div>
          <div className="mt-1 text-xs opacity-60">{abertos.length} {abertos.length === 1 ? "negócio" : "negócios"}</div>
        </div>
        <div className="quadro !p-5">
          <div className="text-xs text-muted">Previsão ponderada</div>
          <div className="mt-2 text-2xl font-medium tracking-tight">{reais(ponderado)}</div>
          <div className="mt-1 text-xs text-faint">valor × chance de fechar</div>
        </div>
        <div className="quadro !p-5">
          <div className="text-xs text-muted">Ganho neste mês</div>
          <div className="mt-2 text-2xl font-medium tracking-tight" style={{ color: "#2f6a4f" }}>{reais(soma(ganhosMes))}</div>
          <div className="mt-1 text-xs text-faint">{ganhosMes.length} {ganhosMes.length === 1 ? "fechado" : "fechados"}</div>
        </div>
        <div className="quadro !p-5">
          <div className="text-xs text-muted">Taxa de conversão</div>
          <div className="mt-2 text-2xl font-medium tracking-tight">{conversao === null ? "—" : `${conversao}%`}</div>
          <div className="mt-1 text-xs text-faint">{ganhos.length} {ganhos.length === 1 ? "ganho" : "ganhos"} · {perdidos.length} {perdidos.length === 1 ? "perdido" : "perdidos"}</div>
        </div>
      </div>

      {aviso && (
        <p className={`mt-5 rounded-2xl px-4 py-3 text-sm ${aviso.erro ? "bg-[#f6e3df] text-[#a0453a]" : "bg-[#e3efe7] text-[#2f6a4f]"}`} role={aviso.erro ? "alert" : "status"}>
          {aviso.texto}{" "}
          {!aviso.erro && <Link href="/app/financeiro/receber" className="underline">Ver em A Receber</Link>}
        </p>
      )}

      <div className="mt-5 flex justify-end">
        <button type="button" className="text-xs text-muted hover:text-ink" onClick={() => setVerPerdidos((v) => !v)}>
          {verPerdidos ? "Ocultar perdidos" : `Mostrar perdidos (${perdidos.length})`}
        </button>
      </div>

      {/* Quadro */}
      <div className="mt-2 flex gap-3 overflow-x-auto pb-4">
        {colunas.map((et) => {
          const itens = negocios.filter((n) => n.etapa === et.chave);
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
              className={`flex w-[17.5rem] shrink-0 flex-col rounded-[22px] border p-3 transition-colors lg:w-auto lg:min-w-0 lg:flex-1 ${sobre === et.chave ? "border-ink bg-panel" : "border-line bg-panel-2/60"}`}
            >
              <div className="flex items-center gap-2 px-1.5 pb-1 pt-1">
                <span className="h-2 w-2 rounded-full" style={{ background: et.cor }} />
                <span className="flex-1 text-sm font-medium">{et.rotulo}</span>
                <span className="rounded-full bg-panel px-2 py-0.5 text-xs text-muted">{itens.length}</span>
              </div>
              <div className="px-1.5 pb-3 text-xs text-muted">{reais(soma(itens))}</div>

              <div className="flex min-h-[6rem] flex-1 flex-col gap-2">
                {itens.map((n) => {
                  const atrasada = n.proxima_acao_em && n.proxima_acao_em < hoje() && et.chave !== "ganho" && et.chave !== "perdido";
                  return (
                    <div
                      key={n.id}
                      draggable
                      onDragStart={() => setArrastando(n.id)}
                      onDragEnd={() => setArrastando(null)}
                      className={`cursor-grab rounded-2xl border border-line bg-panel p-3.5 active:cursor-grabbing ${ocupado === n.id || arrastando === n.id ? "opacity-50" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button type="button" className="min-w-0 text-left" onClick={() => setForm({ editar: n })}>
                          <div className="text-sm font-medium leading-snug hover:underline">{n.titulo}</div>
                          <div className="mt-0.5 truncate text-xs text-muted">{nomeContato(n) ?? "Sem cliente"}</div>
                        </button>
                        <button type="button" aria-label="Excluir" className="text-lg leading-none text-faint hover:text-ink" onClick={() => excluir(n)}>×</button>
                      </div>
                      <div className="mt-3 flex items-end justify-between gap-2">
                        <div className="text-base font-medium tracking-tight">{reais(n.valor_centavos)}</div>
                        {et.chave !== "ganho" && et.chave !== "perdido" && (
                          <span className="rounded-full bg-panel-2 px-2 py-0.5 text-[0.7rem] text-muted">{n.probabilidade}%</span>
                        )}
                        {et.chave === "ganho" && n.lancamento_id && (
                          <Link href="/app/financeiro/receber" className="rounded-full bg-[#e3efe7] px-2 py-0.5 text-[0.7rem] text-[#2f6a4f]">em A Receber</Link>
                        )}
                      </div>
                      {et.chave !== "ganho" && et.chave !== "perdido" && (
                        <div className="mt-2 h-1 rounded-full bg-panel-2">
                          <div className="h-full rounded-full" style={{ width: `${n.probabilidade}%`, background: et.cor }} />
                        </div>
                      )}
                      {(n.proxima_acao || n.previsao) && (
                        <div className="mt-3 flex flex-col gap-1 border-t border-dashed border-line pt-2.5 text-xs text-muted">
                          {n.proxima_acao && (
                            <div className="flex items-start gap-1.5">
                              <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${atrasada ? "bg-[#a0453a]" : "bg-accent"}`} />
                              <span className="min-w-0">
                                {n.proxima_acao}
                                {n.proxima_acao_em && <span className={atrasada ? "text-[#a0453a]" : "text-faint"}> · {dia(n.proxima_acao_em)}</span>}
                              </span>
                            </div>
                          )}
                          {n.previsao && <div className="text-faint">Fecha em {dia(n.previsao)}</div>}
                        </div>
                      )}
                      {/* Mover sem arrastar (celular) */}
                      <select
                        aria-label="Mover para a etapa"
                        className="mt-3 w-full rounded-lg border border-line bg-bg px-2 py-1.5 text-xs text-muted"
                        value={n.etapa}
                        disabled={ocupado === n.id}
                        onChange={(e) => mover(n, e.target.value)}
                      >
                        {ETAPAS.map((e) => <option key={e.chave} value={e.chave}>{e.rotulo}</option>)}
                      </select>
                    </div>
                  );
                })}
                {et.chave !== "ganho" && et.chave !== "perdido" && (
                  <button type="button" className="rounded-2xl border border-dashed border-line py-2.5 text-xs text-muted hover:border-ink hover:text-ink" onClick={() => setForm({ etapa: et.chave })}>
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
        />
      )}
    </div>
  );
}

function FormNegocio({
  tenantId, editar, etapaInicial, categorias, contatos, aoFechar,
}: {
  tenantId: string;
  editar?: Negocio;
  etapaInicial: string;
  categorias: Categoria[];
  contatos: Contato[];
  aoFechar: () => void;
}) {
  const router = useRouter();
  const [titulo, setTitulo] = useState(editar?.titulo ?? "");
  const [contato, setContato] = useState(editar ? (nomeContato(editar) ?? "") : "");
  const [valor, setValor] = useState(editar ? campoValor(editar.valor_centavos) : "");
  const [prob, setProb] = useState(editar?.probabilidade ?? ETAPAS.find((e) => e.chave === etapaInicial)?.prob ?? 20);
  const [previsao, setPrevisao] = useState(editar?.previsao ?? "");
  const [categoriaId, setCategoriaId] = useState(editar?.categoria_id ?? "");
  const [acao, setAcao] = useState(editar?.proxima_acao ?? "");
  const [acaoEm, setAcaoEm] = useState(editar?.proxima_acao_em ?? "");
  const [obs, setObs] = useState(editar?.observacao ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const fechado = editar?.etapa === "ganho" || editar?.etapa === "perdido";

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
    const r = editar
      ? await supabase.from("fin_negocios").update(campos).eq("id", editar.id)
      : await supabase.from("fin_negocios").insert({ ...campos, tenant_id: tenantId, etapa: etapaInicial });
    // Negócio já ganho: mantém a receita vinculada (ainda não recebida) com os mesmos dados.
    if (!r.error && editar?.lancamento_id) {
      await supabase
        .from("fin_lancamentos")
        .update({ descricao: campos.titulo, valor_centavos: centavos, contato_id: contatoId, categoria_id: campos.categoria_id })
        .eq("id", editar.lancamento_id)
        .eq("pago", false);
    }
    setOcupado(false);
    if (r.error) return setErro("Não foi possível salvar. Tente de novo.");
    router.refresh();
    aoFechar();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={aoFechar}>
      <div className="dash max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-panel p-6 shadow-xl sm:rounded-3xl md:p-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-head text-2xl">{editar ? "Editar negócio" : "Novo negócio"}</h2>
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
              <label className="rotulo" htmlFor="n-prev">Previsão de fechamento</label>
              <input id="n-prev" type="date" className="campo" value={previsao} onChange={(e) => setPrevisao(e.target.value)} />
            </div>
            <div>
              <label className="rotulo" htmlFor="n-cat">Categoria da receita</label>
              <select id="n-cat" className="campo" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
                <option value="">Sem categoria</option>
                {categorias.filter((c) => c.tipo === "receita").map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
          </div>
          {!fechado && (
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
          <div className="mt-2 flex gap-2">
            <button className="botao" disabled={ocupado}>{ocupado ? "Salvando…" : editar ? "Salvar" : "Adicionar"}</button>
            <button type="button" className="botao claro" onClick={aoFechar}>Cancelar</button>
          </div>
        </form>
      </div>
    </div>
  );
}
