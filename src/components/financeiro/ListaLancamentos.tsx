"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { reais, dataCurta } from "@/lib/formato";
import { catDe, contatoDe, recebidoDe, faltaDe, quitadoDe, type Lancamento } from "@/lib/financeiro";
import NovoLancamento, { type Categoria, type Contato, type LancamentoEdit } from "./NovoLancamento";
import RegistrarPagamento from "./RegistrarPagamento";

const hoje = () => new Date().toISOString().slice(0, 10);

export default function ListaLancamentos({
  tenantId,
  tipo,
  itens,
  categorias,
  contatos,
}: {
  tenantId: string;
  tipo: "receita" | "despesa";
  itens: Lancamento[];
  categorias: Categoria[];
  contatos: Contato[];
}) {
  const router = useRouter();
  const ehReceita = tipo === "receita";
  const [form, setForm] = useState(false);
  const [editar, setEditar] = useState<LancamentoEdit | null>(null);
  const [pagar, setPagar] = useState<Lancamento | null>(null);
  const [filtro, setFiltro] = useState<"todos" | "aberto" | "pago">("aberto");
  const [ocupado, setOcupado] = useState<string | null>(null);

  const visiveis = useMemo(
    () => itens.filter((l) => (filtro === "todos" ? true : filtro === "pago" ? quitadoDe(l) : !quitadoDe(l))),
    [itens, filtro],
  );

  // Em aberto = o que ainda falta; Recebido/Pago = o que já entrou (inclui parciais).
  const totalAberto = itens.reduce((n, l) => n + faltaDe(l), 0);
  const totalPago = itens.reduce((n, l) => n + recebidoDe(l), 0);

  async function alternarPago(l: Lancamento) {
    setOcupado(l.id);
    const { error } = await createClient()
      .from("fin_lancamentos")
      .update({ pago: !l.pago, pago_em: !l.pago ? hoje() : null })
      .eq("id", l.id);
    setOcupado(null);
    if (!error) router.refresh();
  }

  async function excluir(l: Lancamento) {
    if (!window.confirm(`Excluir "${l.descricao}"? Isso não pode ser desfeito.`)) return;
    setOcupado(l.id);
    const { error } = await createClient().from("fin_lancamentos").delete().eq("id", l.id);
    setOcupado(null);
    if (!error) router.refresh();
  }

  const corValor = ehReceita ? "#2f6a4f" : "#a0453a";

  return (
    <div className="mx-auto max-w-[1100px] px-5 py-8 md:px-10 md:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="olho">Financeiro</div>
          <h1 className="mt-3 font-head text-4xl leading-none md:text-[3.4rem]">
            {ehReceita ? <>A <span className="fat">receber.</span></> : <>A <span className="fat">pagar.</span></>}
          </h1>
        </div>
        <button type="button" className="botao" style={{ background: corValor }} onClick={() => setForm(true)}>
          {ehReceita ? "+ Nova entrada" : "+ Nova saída"}
        </button>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 sm:max-w-md">
        <div className="quadro">
          <div className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-muted">Em aberto</div>
          <div className="fat mt-2 text-3xl" style={{ color: corValor }}>{reais(totalAberto)}</div>
        </div>
        <div className="quadro">
          <div className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-muted">{ehReceita ? "Recebido" : "Pago"}</div>
          <div className="fat mt-2 text-3xl">{reais(totalPago)}</div>
        </div>
      </div>

      <div className="mt-8 flex gap-2">
        {([["aberto", "Em aberto"], ["pago", ehReceita ? "Recebidos" : "Pagos"], ["todos", "Todos"]] as const).map(([v, l]) => (
          <button key={v} type="button" className={`botao ${filtro === v ? "" : "claro"}`} onClick={() => setFiltro(v)}>
            {l}
          </button>
        ))}
      </div>

      {visiveis.length === 0 ? (
        <div className="mt-8 rounded-2xl bg-panel-2 px-6 py-16 text-center text-muted">
          Nenhum lançamento {filtro === "aberto" ? "em aberto" : filtro === "pago" ? (ehReceita ? "recebido" : "pago") : ""} por aqui.
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-panel-2 text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Descrição</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">{ehReceita ? "Cliente" : "Fornecedor"}</th>
                <th className="px-4 py-3 font-medium">Vencimento</th>
                <th className="px-4 py-3 text-right font-medium">Valor</th>
                <th className="px-4 py-3 text-right font-medium">Situação</th>
              </tr>
            </thead>
            <tbody>
              {visiveis.map((l) => {
                const cat = catDe(l);
                const contato = contatoDe(l);
                const trav = ocupado === l.id;
                return (
                  <tr key={l.id} className={`border-t border-line align-top ${trav ? "opacity-50" : ""}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-ink">{l.descricao}</span>
                        {l.parcela_total && l.parcela_total > 1 && (
                          <span className="rounded-full bg-panel-2 px-2 py-0.5 text-[0.65rem] font-medium text-muted">
                            {l.parcela_num}/{l.parcela_total}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                        {cat && <span className="h-2 w-2 rounded-full" style={{ background: cat.cor }} />}
                        {cat?.nome ?? "Sem categoria"}
                        {l.recorrente && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.65rem] text-accent">recorrente</span>}
                      </div>
                    </td>
                    <td className="hidden px-4 py-3 text-muted sm:table-cell">{contato?.nome ?? "—"}</td>
                    <td className="px-4 py-3 text-muted">{dataCurta(l.vencimento)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="font-medium" style={{ color: corValor }}>{reais(l.valor_centavos)}</div>
                      {recebidoDe(l) > 0 && !quitadoDe(l) && (
                        <div className="mt-0.5 text-[0.7rem] text-muted">
                          {ehReceita ? "recebido" : "pago"} {reais(recebidoDe(l))} · falta {reais(faltaDe(l))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-end gap-1.5">
                        {(() => {
                          const quit = quitadoDe(l);
                          const parcial = !quit && recebidoDe(l) > 0;
                          const pct = Math.round((recebidoDe(l) / Math.max(1, l.valor_centavos)) * 100);
                          const cls = quit
                            ? "bg-[#e4efe8] text-[#2f6a4f]"
                            : parcial
                            ? "bg-[#fbf0d9] text-[#9a6a1a]"
                            : "bg-panel-2 text-muted hover:text-ink";
                          return (
                            <button type="button" onClick={() => setPagar(l)} disabled={trav} className={`rounded-full px-3 py-1 text-xs font-medium ${cls}`}>
                              {quit ? (ehReceita ? "Recebido" : "Pago") : parcial ? `Parcial · ${pct}%` : "Registrar pagamento"}
                            </button>
                          );
                        })()}
                        <div className="flex gap-3 text-xs">
                          <button
                            type="button"
                            className="text-muted hover:text-ink"
                            onClick={() => alternarPago(l)}
                            disabled={trav}
                          >
                            {quitadoDe(l) ? "Reabrir" : `Marcar ${ehReceita ? "recebido" : "pago"}`}
                          </button>
                          <button type="button" className="text-muted hover:text-ink" onClick={() => setEditar({
                            id: l.id, descricao: l.descricao, valor_centavos: l.valor_centavos, vencimento: l.vencimento,
                            categoria_id: l.categoria_id, contato_id: l.contato_id, recorrente: l.recorrente, pago: l.pago,
                            pago_em: l.pago_em, observacao: null,
                          })}>Editar</button>
                          <button type="button" className="text-[#b3261e] hover:underline" onClick={() => excluir(l)}>Excluir</button>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {(form || editar) && (
        <NovoLancamento
          tenantId={tenantId}
          tipo={tipo}
          categorias={categorias}
          contatos={contatos}
          editar={editar ?? undefined}
          aoFechar={() => { setForm(false); setEditar(null); }}
        />
      )}

      {pagar && (
        <RegistrarPagamento
          tenantId={tenantId}
          tipo={tipo}
          lancamento={{ id: pagar.id, descricao: pagar.descricao, valor_centavos: pagar.valor_centavos, pago: pagar.pago }}
          aoFechar={() => setPagar(null)}
        />
      )}
    </div>
  );
}
