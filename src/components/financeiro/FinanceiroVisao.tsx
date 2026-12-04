"use client";

import { useState } from "react";
import Link from "next/link";
import { reais } from "@/lib/formato";
import { desloca, periodoISO, nomeMes, type Periodo, type VisaoGeral } from "@/lib/financeiro";
import NovoLancamento, { type Categoria, type Contato } from "./NovoLancamento";

function venceEm(dias: number | null): string {
  if (dias === null) return "";
  if (dias < 0) return `· vencido há ${-dias} ${-dias === 1 ? "dia" : "dias"}`;
  if (dias === 0) return "· vence hoje";
  return `· vence em ${dias} ${dias === 1 ? "dia" : "dias"}`;
}

function CartaoCheio({ titulo, valor, rodape, cor }: { titulo: string; valor: string; rodape: React.ReactNode; cor: string }) {
  return (
    <div className="rounded-3xl p-6 text-white" style={{ background: cor }}>
      <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] opacity-85">{titulo}</div>
      <div className="fat mt-3 text-4xl leading-none md:text-[2.6rem]">{valor}</div>
      <div className="mt-3 text-sm opacity-85">{rodape}</div>
    </div>
  );
}

function Cartao({ titulo, valor, rodape, cor, href }: { titulo: string; valor: string; rodape: React.ReactNode; cor?: string; href?: string }) {
  const corpo = (
    <>
      <div className="flex items-center justify-between">
        <div className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">{titulo}</div>
        {href && <span className="text-muted">→</span>}
      </div>
      <div className="fat mt-2.5 text-3xl leading-none md:text-4xl" style={cor ? { color: cor } : undefined}>{valor}</div>
      <div className="mt-2 text-sm text-muted">{rodape}</div>
    </>
  );
  return href ? (
    <Link href={href} className="quadro block transition hover:border-ink/30">{corpo}</Link>
  ) : (
    <div className="quadro">{corpo}</div>
  );
}

export default function FinanceiroVisao({
  tenantId,
  periodo,
  visao,
  categorias,
  contatos,
}: {
  tenantId: string;
  periodo: Periodo;
  visao: VisaoGeral;
  categorias: Categoria[];
  contatos: Contato[];
}) {
  const [form, setForm] = useState<null | "receita" | "despesa">(null);
  const anterior = periodoISO(desloca(periodo, -1));
  const proximo = periodoISO(desloca(periodo, 1));

  const maxFluxo = Math.max(1, ...visao.fluxo.map((f) => Math.abs(f.saldo)));

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="olho">Financeiro</div>
          <h1 className="mt-3 font-head text-4xl leading-none md:text-[3.4rem]">
            Visão <span className="fat">geral.</span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="botao" style={{ background: "#2f6a4f" }} onClick={() => setForm("receita")}>
            + A Receber
          </button>
          <button type="button" className="botao" style={{ background: "#a0453a" }} onClick={() => setForm("despesa")}>
            + A Pagar
          </button>
        </div>
      </div>

      {/* Seletor de mês */}
      <div className="mt-6 flex items-center gap-2">
        <Link href={`?mes=${anterior}`} aria-label="Mês anterior" className="flex h-10 w-10 items-center justify-center rounded-full border border-line hover:border-ink">‹</Link>
        <div className="min-w-[13rem] rounded-full border border-line px-5 py-2.5 text-center font-medium">{nomeMes(periodo)}</div>
        <Link href={`?mes=${proximo}`} aria-label="Próximo mês" className="flex h-10 w-10 items-center justify-center rounded-full border border-line hover:border-ink">›</Link>
      </div>

      {/* Cartões grandes */}
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <CartaoCheio
          titulo="Receita recebida"
          valor={reais(visao.receitaRecebida)}
          rodape={<>+{reais(visao.aReceber)} a receber · {visao.aReceberQtd} lançamentos</>}
          cor="#2f6a4f"
        />
        <CartaoCheio
          titulo="Despesas pagas"
          valor={reais(visao.despesaPaga)}
          rodape={<>Fixa {reais(visao.despesaFixaPaga)} · Variável {reais(visao.despesaVariavelPaga)}<br />−{reais(visao.aPagar)} a pagar · {visao.aPagarQtd} lançamentos</>}
          cor="#a0453a"
        />
        <CartaoCheio
          titulo="Lucro realizado"
          valor={reais(visao.lucroRealizado)}
          rodape={<>Projetado: {reais(visao.lucroProjetado)} · margem {visao.margem}%</>}
          cor="#1b1815"
        />
      </div>

      {/* Cartões médios */}
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Cartao titulo="A Receber" valor={reais(visao.aReceber)} cor="#2f6a4f" href="/app/financeiro/receber"
          rodape={<>{visao.aReceberQtd} lançamentos {venceEm(visao.proximoReceberDias)}</>} />
        <Cartao titulo="A Pagar" valor={reais(visao.aPagar)} cor="#a0453a" href="/app/financeiro/pagar"
          rodape={<>{visao.aPagarQtd} lançamentos {venceEm(visao.proximoPagarDias)}</>} />
        <Cartao titulo="Saldo" valor={reais(visao.saldo)}
          rodape="A receber menos a pagar no período" />
      </div>

      {/* Cartões menores */}
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Cartao titulo="Receita recorrente" valor={reais(visao.receitaRecorrente)} cor="#7a5d9e"
          rodape="Por mês · soma das recorrências do mês" />
        <Cartao titulo="Ticket médio" valor={reais(visao.ticketMedio)}
          rodape={visao.clientesNoPeriodo > 0 ? `${visao.clientesNoPeriodo} ${visao.clientesNoPeriodo === 1 ? "cliente" : "clientes"} no período` : "Sem receita por cliente no período"} />
        <Cartao titulo="Inadimplência" valor={`${visao.inadimplenciaPct}%`} cor="#c58a3a"
          rodape={<>{reais(visao.vencidoValor)} vencido · {visao.emAbertoQtd} em aberto</>} />
      </div>

      {/* Fluxo + categorias */}
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="quadro">
          <h2 className="font-head text-2xl">Fluxo mensal</h2>
          <p className="mt-1 text-sm text-muted">Entradas menos saídas · últimos 6 meses</p>
          <div className="mt-6 flex flex-col gap-3">
            {visao.fluxo.map((f) => {
              const larg = (Math.abs(f.saldo) / maxFluxo) * 100;
              const pos = f.saldo >= 0;
              return (
                <div key={f.rotulo} className="flex items-center gap-3">
                  <div className={`w-10 shrink-0 text-sm ${f.atual ? "font-semibold text-ink" : "text-muted"}`}>
                    {f.rotulo}
                  </div>
                  <div className="h-3 flex-1 rounded-full bg-panel-2">
                    <div className="h-full rounded-full" style={{ width: `${Math.max(larg, f.saldo !== 0 ? 4 : 0)}%`, background: pos ? "#2f6a4f" : "#a0453a" }} />
                  </div>
                  <div className={`w-24 shrink-0 text-right text-sm ${pos ? "text-[#2f6a4f]" : "text-[#a0453a]"}`}>
                    {pos ? "+" : "−"}{reais(Math.abs(f.saldo))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="quadro">
          <h2 className="font-head text-2xl">Despesas por categoria</h2>
          <p className="mt-1 text-sm text-muted">Agrupadas por tipo</p>
          {visao.despesasPorCategoria.length === 0 ? (
            <p className="mt-6 text-sm text-muted">Nenhuma despesa lançada neste mês.</p>
          ) : (
            <div className="mt-5 flex flex-col gap-5">
              {visao.despesasPorCategoria.map((g) => (
                <div key={g.grupo}>
                  <div className="flex items-center justify-between border-b border-line pb-2">
                    <span className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-muted">{g.rotulo}</span>
                    <span className="font-head text-lg">{reais(g.total)}</span>
                  </div>
                  <div className="mt-3 flex flex-col gap-3">
                    {g.itens.map((it) => (
                      <div key={it.nome}>
                        <div className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ background: it.cor }} />
                            {it.nome}
                          </span>
                          <span className="font-medium">{reais(it.total)}</span>
                        </div>
                        <div className="mt-1 text-xs text-faint">
                          {reais(it.pago)} pago · {reais(it.aPagar)} a pagar
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lucro por cliente */}
      <div className="quadro mt-4">
        <h2 className="font-head text-2xl">Lucro por cliente</h2>
        <p className="mt-1 text-sm text-muted">Receita menos custos vinculados ao cliente, no mês</p>
        {visao.lucroPorCliente.length === 0 ? (
          <p className="mt-6 text-center text-sm text-muted">Nenhum lançamento vinculado a cliente no período.</p>
        ) : (
          <div className="mt-5 overflow-x-auto rounded-2xl border border-line">
            <table className="w-full min-w-[30rem] text-left text-sm">
              <thead className="bg-panel-2 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Cliente</th>
                  <th className="px-4 py-2.5 text-right font-medium">Receita</th>
                  <th className="px-4 py-2.5 text-right font-medium">Custos</th>
                  <th className="px-4 py-2.5 text-right font-medium">Lucro</th>
                </tr>
              </thead>
              <tbody>
                {visao.lucroPorCliente.map((c) => (
                  <tr key={c.nome} className="border-t border-line">
                    <td className="px-4 py-3">{c.nome}</td>
                    <td className="px-4 py-3 text-right text-[#2f6a4f]">{reais(c.receita)}</td>
                    <td className="px-4 py-3 text-right text-[#a0453a]">{reais(c.custo)}</td>
                    <td className="px-4 py-3 text-right font-medium">{reais(c.lucro)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {form && (
        <NovoLancamento
          tenantId={tenantId}
          tipo={form}
          categorias={categorias}
          contatos={contatos}
          aoFechar={() => setForm(null)}
        />
      )}
    </div>
  );
}
