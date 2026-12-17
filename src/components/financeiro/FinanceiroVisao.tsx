"use client";

import { useState } from "react";
import Link from "next/link";
import { reais, dataCurta } from "@/lib/formato";
import { desloca, periodoISO, nomeMes, type Periodo, type VisaoGeral, type Cobrancas, type ItemCobranca } from "@/lib/financeiro";
import NovoLancamento, { type Categoria, type Contato } from "./NovoLancamento";
import RegistrarPagamento from "./RegistrarPagamento";

const VERDE = "#2f6a4f";
const VERMELHO = "#a0453a";

function venceEm(dias: number | null): string {
  if (dias === null) return "";
  if (dias < 0) return ` · vencido há ${-dias} ${-dias === 1 ? "dia" : "dias"}`;
  if (dias === 0) return " · vence hoje";
  return ` · vence em ${dias} ${dias === 1 ? "dia" : "dias"}`;
}
function curto(centavos: number): string {
  const v = Math.abs(centavos) / 100;
  const sinal = centavos < 0 ? "−" : "";
  const f = (n: number, d: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: d });
  if (v >= 1e6) return `${sinal}R$ ${f(v / 1e6, 2)} mi`;
  if (v >= 1e4) return `${sinal}R$ ${f(v / 1e3, 1)} mil`;
  return `${sinal}R$ ${f(v, 0)}`;
}

function diasRotulo(dias: number): string {
  if (dias < 0) return `venceu há ${-dias} ${-dias === 1 ? "dia" : "dias"}`;
  if (dias === 0) return "vence hoje";
  if (dias === 1) return "vence amanhã";
  return `vence em ${dias} dias`;
}

function LinhaCobranca({ item, cor, aoCobrar }: { item: ItemCobranca; cor: string; aoCobrar: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-dashed border-line py-2.5 first:border-t-0">
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium text-ink">{item.cliente ?? item.descricao}</span>
          {item.parcela && <span className="shrink-0 rounded-full bg-panel-2 px-1.5 py-0.5 text-[0.6rem] text-muted">{item.parcela}</span>}
        </div>
        <div className="truncate text-xs text-muted">
          <span style={{ color: item.dias < 0 ? cor : undefined }}>{diasRotulo(item.dias)}</span>
          {" · "}{dataCurta(item.vencimento)}
          {item.cliente ? ` · ${item.descricao}` : ""}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <div className="whitespace-nowrap text-right text-sm font-semibold" style={{ color: cor }}>{reais(item.falta)}</div>
        <button
          type="button"
          onClick={aoCobrar}
          className="rounded-full border border-line bg-panel px-3 py-1 text-xs font-medium text-ink hover:bg-panel-2"
        >
          Registrar
        </button>
      </div>
    </div>
  );
}

function Mini({ titulo, valor, rodape, cor }: { titulo: string; valor: string; rodape: string; cor?: string }) {
  return (
    <div className="flex min-h-[7.5rem] flex-col justify-between rounded-[22px] border border-line bg-panel p-4">
      <div className="text-xs text-muted">{titulo}</div>
      <div className="mt-3 text-xl font-medium tracking-tight xl:text-2xl" style={cor ? { color: cor } : undefined}>{valor}</div>
      <div className="mt-2 text-[0.7rem] text-faint">{rodape}</div>
    </div>
  );
}

export default function FinanceiroVisao({
  tenantId, periodo, visao, cobrancas, categorias, contatos,
}: {
  tenantId: string;
  periodo: Periodo;
  visao: VisaoGeral;
  cobrancas: Cobrancas;
  categorias: Categoria[];
  contatos: Contato[];
}) {
  const [form, setForm] = useState<null | "receita" | "despesa">(null);
  const [cobrar, setCobrar] = useState<ItemCobranca | null>(null);
  const anterior = periodoISO(desloca(periodo, -1));
  const proximo = periodoISO(desloca(periodo, 1));

  const partes = [
    { rotulo: "Recebido", valor: visao.receitaRecebida, estilo: "bg-ink text-bg" },
    { rotulo: "A receber", valor: visao.aReceber, estilo: "bg-accent text-white" },
    { rotulo: "Contas pagas", valor: visao.despesaPaga, estilo: "dash-hachura bg-panel-2 text-ink" },
    { rotulo: "A pagar", valor: visao.aPagar, estilo: "border border-line bg-panel text-ink" },
  ];
  const totalPartes = partes.reduce((n, p) => n + p.valor, 0);
  const recebidoPct = visao.receitaRecebida + visao.aReceber > 0 ? (visao.receitaRecebida / (visao.receitaRecebida + visao.aReceber)) * 100 : 0;
  const pagoPct = visao.despesaPaga + visao.aPagar > 0 ? (visao.despesaPaga / (visao.despesaPaga + visao.aPagar)) * 100 : 0;

  const fx = visao.fluxo;
  const maxMes = Math.max(1, ...fx.map((f) => Math.max(f.entradas, f.saidas)));
  const totalEntradas = fx.reduce((n, f) => n + f.entradas, 0);

  const despesas = visao.despesasPorCategoria.flatMap((g) => g.itens).sort((a, b) => b.total - a.total);
  const totalDesp = despesas.reduce((n, d) => n + d.total, 0);
  const r = 50;
  const C = 2 * Math.PI * r;
  let acc = 0;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 md:px-8 md:py-8">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <h1 className="text-3xl font-normal leading-none tracking-tight md:text-[2.6rem]">Financeiro</h1>
          <div className="flex items-center gap-1.5">
            <Link href={`?mes=${anterior}`} aria-label="Mês anterior" className="dash-seta bg-panel">‹</Link>
            <div className="min-w-[10.5rem] rounded-full border border-line bg-panel px-4 py-2 text-center text-sm">{nomeMes(periodo)}</div>
            <Link href={`?mes=${proximo}`} aria-label="Próximo mês" className="dash-seta bg-panel">›</Link>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setForm("receita")} className="inline-flex items-center gap-2.5 rounded-full bg-ink py-1.5 pl-1.5 pr-5 text-sm text-bg">
            <span className="flex h-7 w-7 items-center justify-center rounded-full text-base text-white" style={{ background: VERDE }}>+</span>A receber
          </button>
          <button type="button" onClick={() => setForm("despesa")} className="inline-flex items-center gap-2.5 rounded-full border border-line bg-panel py-1.5 pl-1.5 pr-5 text-sm">
            <span className="flex h-7 w-7 items-center justify-center rounded-full text-base text-white" style={{ background: VERMELHO }}>+</span>A pagar
          </button>
        </div>
      </div>

      {/* Faixa */}
      <div className="mt-5 flex flex-col gap-5 xl:flex-row xl:items-end xl:gap-8">
        <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto no-scrollbar">
          {partes.map((p) => {
            const pct = totalPartes > 0 ? (p.valor / totalPartes) * 100 : 0;
            return (
              <div key={p.rotulo} className="min-w-[104px]" style={{ flexGrow: Math.max(pct, 8), flexBasis: 0 }}>
                <div className="mb-1.5 truncate pl-1 text-xs text-muted">{p.rotulo}</div>
                <div className={`flex h-9 items-center rounded-full px-4 text-xs ${p.estilo}`}>{Math.round(pct)}%</div>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-end gap-x-9 gap-y-3">
          {[
            { v: curto(visao.lucroRealizado), l: "Lucro realizado" },
            { v: `${visao.margem}%`, l: "Margem" },
            { v: curto(visao.saldo), l: "Saldo · a receber − a pagar" },
          ].map((s) => (
            <div key={s.l}>
              <div className="text-4xl font-light leading-none tracking-tight md:text-[2.9rem]">{s.v}</div>
              <div className="mt-1.5 text-xs text-muted">{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Quatro cartões principais */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[26px] bg-ink p-5 text-bg">
          <div className="olho !text-bg/70">Receita recebida</div>
          <div className="mt-2 text-3xl font-medium tracking-tight">{reais(visao.receitaRecebida)}</div>
          <div className="mt-4 h-1.5 rounded-full bg-white/15"><div className="h-full rounded-full bg-accent" style={{ width: `${recebidoPct}%` }} /></div>
          <div className="mt-2 text-xs opacity-65">{Math.round(recebidoPct)}% do previsto para o mês</div>
        </div>
        <div className="dash-cartao">
          <div className="olho">Despesas pagas</div>
          <div className="mt-2 text-3xl font-medium tracking-tight">{reais(visao.despesaPaga)}</div>
          <div className="mt-4 h-1.5 rounded-full bg-panel-2"><div className="h-full rounded-full bg-ink" style={{ width: `${pagoPct}%` }} /></div>
          <div className="mt-2 text-xs text-muted">Fixa {reais(visao.despesaFixaPaga)} · Variável {reais(visao.despesaVariavelPaga)}</div>
        </div>
        <div className="dash-cartao">
          <div className="flex items-start justify-between">
            <div className="olho">A receber</div>
            <Link href="/app/financeiro/receber" className="dash-seta -mt-1" aria-label="Abrir A Receber">↗</Link>
          </div>
          <div className="mt-1 text-3xl font-medium tracking-tight" style={{ color: VERDE }}>{reais(visao.aReceber)}</div>
          <div className="mt-4 text-xs text-muted">{visao.aReceberQtd} {visao.aReceberQtd === 1 ? "lançamento" : "lançamentos"}{venceEm(visao.proximoReceberDias)}</div>
        </div>
        <div className="dash-cartao">
          <div className="flex items-start justify-between">
            <div className="olho">A pagar</div>
            <Link href="/app/financeiro/pagar" className="dash-seta -mt-1" aria-label="Abrir A Pagar">↗</Link>
          </div>
          <div className="mt-1 text-3xl font-medium tracking-tight" style={{ color: VERMELHO }}>{reais(visao.aPagar)}</div>
          <div className="mt-4 text-xs text-muted">{visao.aPagarQtd} {visao.aPagarQtd === 1 ? "lançamento" : "lançamentos"}{venceEm(visao.proximoPagarDias)}</div>
        </div>
      </div>

      {/* Cobranças da semana */}
      {(cobrancas.vencidas.length > 0 || cobrancas.semana.length > 0) && (
        <div className="dash-cartao mt-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-medium tracking-tight">Cobranças da semana</h2>
              <p className="text-xs text-muted">Quem precisa pagar — vencidas e a vencer nos próximos 7 dias</p>
            </div>
            <Link href="/app/financeiro/receber" className="dash-seta -mt-1" aria-label="Abrir A Receber">↗</Link>
          </div>

          <div className="mt-4 grid gap-x-8 gap-y-5 md:grid-cols-2">
            {/* Vencidas */}
            <div className="min-w-0">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <span className="h-2 w-2 rounded-full" style={{ background: VERMELHO }} />
                  Vencidas
                  <span className="text-xs text-muted">({cobrancas.vencidas.length})</span>
                </span>
                <span className="text-sm font-semibold" style={{ color: VERMELHO }}>{reais(cobrancas.totalVencido)}</span>
              </div>
              <div className="mt-1.5">
                {cobrancas.vencidas.length === 0 ? (
                  <p className="py-2.5 text-xs text-muted">Nada vencido. 🎉</p>
                ) : (
                  <>
                    {cobrancas.vencidas.slice(0, 5).map((i) => (
                      <LinhaCobranca key={i.id} item={i} cor={VERMELHO} aoCobrar={() => setCobrar(i)} />
                    ))}
                    {cobrancas.vencidas.length > 5 && (
                      <Link href="/app/financeiro/receber" className="mt-2 block text-xs text-muted hover:text-ink">
                        + {cobrancas.vencidas.length - 5} vencidas →
                      </Link>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Esta semana */}
            <div className="min-w-0">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <span className="h-2 w-2 rounded-full" style={{ background: "#c58a3a" }} />
                  Esta semana
                  <span className="text-xs text-muted">({cobrancas.semana.length})</span>
                </span>
                <span className="text-sm font-semibold" style={{ color: "#c58a3a" }}>{reais(cobrancas.totalSemana)}</span>
              </div>
              <div className="mt-1.5">
                {cobrancas.semana.length === 0 ? (
                  <p className="py-2.5 text-xs text-muted">Nada vencendo nos próximos 7 dias.</p>
                ) : (
                  <>
                    {cobrancas.semana.slice(0, 5).map((i) => (
                      <LinhaCobranca key={i.id} item={i} cor="#c58a3a" aoCobrar={() => setCobrar(i)} />
                    ))}
                    {cobrancas.semana.length > 5 && (
                      <Link href="/app/financeiro/receber" className="mt-2 block text-xs text-muted hover:text-ink">
                        + {cobrancas.semana.length - 5} a vencer →
                      </Link>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Indicadores + gráficos */}
      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_1.45fr_1.1fr]">
        <div className="grid grid-cols-2 gap-3">
          <Mini titulo="Lucro projetado" valor={reais(visao.lucroProjetado)} rodape="se tudo for recebido e pago" />
          <Mini titulo="Receita recorrente" valor={reais(visao.receitaRecorrente)} rodape="recorrências do mês" cor="#7a5d9e" />
          <Mini titulo="Ticket médio" valor={reais(visao.ticketMedio)} rodape={`${visao.clientesNoPeriodo} ${visao.clientesNoPeriodo === 1 ? "cliente" : "clientes"} no período`} />
          <Mini titulo="Inadimplência" valor={`${visao.inadimplenciaPct}%`} rodape={`${reais(visao.vencidoValor)} vencido`} cor={visao.inadimplenciaPct > 0 ? "#c58a3a" : undefined} />
        </div>

        <div className="dash-cartao flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-medium tracking-tight">Entradas e saídas</h2>
              <p className="text-xs text-muted">Últimos 6 meses até {nomeMes(periodo).toLowerCase()}</p>
            </div>
            <div className="flex gap-1.5 text-[0.7rem]">
              <span className="flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1"><span className="h-2 w-2 rounded-sm bg-ink" />Entradas</span>
              <span className="flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1"><span className="h-2 w-2 rounded-sm bg-accent" />Saídas</span>
            </div>
          </div>
          <div className="mt-3 flex items-end gap-3">
            <div className="text-3xl font-light tracking-tight">{curto(totalEntradas)}</div>
            <div className="pb-1 text-xs leading-tight text-muted">de entradas<br />no período</div>
          </div>
          <div className="mt-4 flex min-h-[11rem] flex-1 justify-between gap-2 border-b border-dashed border-line">
            {fx.map((f) => (
              <div key={f.rotulo} className="flex h-full flex-1 items-end justify-center gap-1" title={`${reais(f.entradas)} de entradas · ${reais(f.saidas)} de saídas`}>
                <div className="w-4 rounded-t-lg bg-ink" style={{ height: `${(f.entradas / maxMes) * 100}%`, minHeight: f.entradas > 0 ? 6 : 0 }} />
                <div className="w-4 rounded-t-lg bg-accent" style={{ height: `${(f.saidas / maxMes) * 100}%`, minHeight: f.saidas > 0 ? 6 : 0 }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between gap-2">
            {fx.map((f) => (
              <div key={f.rotulo} className="flex-1 text-center">
                <div className={`text-[0.7rem] capitalize ${f.atual ? "font-semibold text-ink" : "text-muted"}`}>{f.rotulo}</div>
                <div className="text-[0.65rem]" style={{ color: f.saldo >= 0 ? VERDE : VERMELHO }}>{f.saldo >= 0 ? "+" : "−"}{curto(Math.abs(f.saldo)).replace("R$ ", "")}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="dash-cartao">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-medium tracking-tight">Despesas por categoria</h2>
              <p className="text-xs text-muted">Pagas e a pagar · neste mês</p>
            </div>
            <span className="whitespace-nowrap rounded-full bg-accent px-2.5 py-1 text-[0.7rem] font-medium text-white">{curto(totalDesp)}</span>
          </div>
          {totalDesp === 0 ? (
            <p className="mt-6 text-sm text-muted">Nenhuma despesa lançada neste mês.</p>
          ) : (
            <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
              <div className="relative h-36 w-36 shrink-0">
                <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                  <circle cx="70" cy="70" r={r} fill="none" stroke="var(--panel-2)" strokeWidth="18" />
                  {despesas.map((d) => {
                    const frac = d.total / totalDesp;
                    const el = <circle key={d.nome} cx="70" cy="70" r={r} fill="none" stroke={d.cor} strokeWidth="18" strokeDasharray={`${Math.max(0, frac * C - 2)} ${C}`} strokeDashoffset={-acc * C} />;
                    acc += frac;
                    return el;
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <div className="text-[0.6rem] text-muted">fixas</div>
                  <div className="text-sm font-medium">{curto(visao.despesasPorCategoria.find((g) => g.grupo === "fixa")?.total ?? 0)}</div>
                </div>
              </div>
              <div className="flex w-full flex-1 flex-col gap-2.5">
                {despesas.slice(0, 6).map((d) => (
                  <div key={d.nome}>
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="flex min-w-0 items-center gap-2"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: d.cor }} /><span className="truncate">{d.nome}</span></span>
                      <span className="whitespace-nowrap font-medium">{curto(d.total)}</span>
                    </div>
                    <div className="ml-4 mt-1.5 h-1 rounded-full bg-panel-2">
                      <div className="h-full rounded-full" style={{ width: `${(d.pago / d.total) * 100}%`, background: d.cor }} title={`${reais(d.pago)} pago · ${reais(d.aPagar)} a pagar`} />
                    </div>
                  </div>
                ))}
                <p className="text-[0.65rem] text-faint">A barra mostra quanto de cada categoria já foi pago.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Lucro por cliente */}
      <div className="dash-cartao mt-3">
        <h2 className="text-lg font-medium tracking-tight">Lucro por cliente</h2>
        <p className="text-xs text-muted">Receita menos custos vinculados ao cliente, no mês</p>
        {visao.lucroPorCliente.length === 0 ? (
          <p className="mt-6 text-center text-sm text-muted">Nenhum lançamento vinculado a cliente no período.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[30rem] text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="pb-2 font-normal">Cliente</th>
                  <th className="pb-2 text-right font-normal">Receita</th>
                  <th className="pb-2 text-right font-normal">Custos</th>
                  <th className="pb-2 text-right font-normal">Lucro</th>
                </tr>
              </thead>
              <tbody>
                {visao.lucroPorCliente.map((c) => (
                  <tr key={c.nome} className="border-t border-dashed border-line">
                    <td className="py-2.5">
                      <span className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-panel-2 text-[0.65rem]">{c.nome.charAt(0).toUpperCase()}</span>
                        {c.nome}
                      </span>
                    </td>
                    <td className="py-2.5 text-right" style={{ color: VERDE }}>{reais(c.receita)}</td>
                    <td className="py-2.5 text-right" style={{ color: VERMELHO }}>{reais(c.custo)}</td>
                    <td className="py-2.5 text-right font-medium">{reais(c.lucro)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {form && (
        <NovoLancamento tenantId={tenantId} tipo={form} categorias={categorias} contatos={contatos} aoFechar={() => setForm(null)} />
      )}

      {cobrar && (
        <RegistrarPagamento
          tenantId={tenantId}
          tipo="receita"
          lancamento={{ id: cobrar.id, descricao: cobrar.descricao, valor_centavos: cobrar.valor_centavos, pago: false }}
          aoFechar={() => setCobrar(null)}
        />
      )}
    </div>
  );
}
