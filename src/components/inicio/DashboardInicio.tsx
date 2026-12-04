"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { reais } from "@/lib/formato";
import type { BarraMes } from "@/lib/financeiro";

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

const VERDE = "#2f6a4f";
const VERMELHO = "#a0453a";

const pad = (n: number) => String(n).padStart(2, "0");
const chaveDia = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const diaMes = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");

function relativo(iso: string): string {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "agora";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  return `há ${Math.floor(s / 86400)} d`;
}

function Barra({ pct, cor }: { pct: number; cor?: string }) {
  return (
    <div className="h-2 rounded-full bg-panel-2">
      <div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: cor ?? "var(--cor-accent, #a0694a)" }} />
    </div>
  );
}

function Metrica({ label, pct, cor }: { label: string; pct: number; cor: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-xs text-muted">{label}</span>
        <span className="text-sm font-semibold">{Math.round(pct)}%</span>
      </div>
      <div className="mt-1.5">
        <Barra pct={pct} cor={cor} />
      </div>
    </div>
  );
}

function BigStat({ valor, label }: { valor: string; label: string }) {
  return (
    <div className="text-center">
      <div className="fat text-3xl leading-none md:text-4xl">{valor}</div>
      <div className="mt-1.5 text-xs text-muted">{label}</div>
    </div>
  );
}

// Rosca de receita por categoria.
function Rosca({ fatias }: { fatias: { nome: string; cor: string; total: number }[] }) {
  const total = fatias.reduce((n, f) => n + f.total, 0);
  const r = 52;
  const C = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0 -rotate-90">
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--cor-panel-2, #f3f1ed)" strokeWidth="16" />
        {total > 0 &&
          fatias.map((f) => {
            const frac = f.total / total;
            const dash = frac * C;
            const el = (
              <circle
                key={f.nome}
                cx="70"
                cy="70"
                r={r}
                fill="none"
                stroke={f.cor}
                strokeWidth="16"
                strokeDasharray={`${dash} ${C - dash}`}
                strokeDashoffset={-acc * C}
              />
            );
            acc += frac;
            return el;
          })}
      </svg>
      <div className="flex-1 self-stretch">
        {total === 0 ? (
          <p className="text-sm text-muted">Sem receitas lançadas neste mês.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {fatias.map((f) => (
              <div key={f.nome} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: f.cor }} />
                  {f.nome}
                </span>
                <span className="whitespace-nowrap font-medium">{reais(f.total)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function DashboardInicio({
  nome,
  hojeISO,
  topo,
  fin,
  eventos,
  notificacoes,
  naoLidas,
}: {
  tenantId: string;
  nome: string;
  hojeISO: string;
  topo: { clientes: number; galerias: number; galeriasNoAr: number; fotos: number; visitas: number; aReceber: number; receitaMes: number };
  fin: {
    receitaRecebida: number; aReceber: number; aReceberQtd: number; aPagar: number; aPagarQtd: number;
    saldo: number; margem: number; despesaPaga: number; lucroRealizado: number; fluxo: BarraMes[];
    receitaCat: { nome: string; cor: string; total: number }[];
  };
  eventos: EventoInicio[];
  notificacoes: NotificacaoInicio[];
  naoLidas: number;
}) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState<string | null>(null);

  const recebidoPct = fin.receitaRecebida + fin.aReceber > 0 ? (fin.receitaRecebida / (fin.receitaRecebida + fin.aReceber)) * 100 : 0;
  const pagasPct = fin.despesaPaga + fin.aPagar > 0 ? (fin.despesaPaga / (fin.despesaPaga + fin.aPagar)) * 100 : 0;

  const eventosHoje = eventos.filter((e) => chaveDia(e.inicio) === hojeISO);
  const proximo = eventos[0];

  // Semana atual (segunda a domingo) a partir de hoje.
  const base = new Date(hojeISO + "T12:00:00");
  const diaSemana = (base.getDay() + 6) % 7; // 0 = segunda
  const segunda = new Date(base);
  segunda.setDate(base.getDate() - diaSemana);
  const diasSemana = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(segunda);
    d.setDate(segunda.getDate() + i);
    const chave = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    return {
      chave,
      num: d.getDate(),
      rotulo: ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"][i],
      hoje: chave === hojeISO,
      temEvento: eventos.some((e) => chaveDia(e.inicio) === chave),
    };
  });

  const maxFluxo = Math.max(1, ...fin.fluxo.map((f) => Math.max(f.entradas, f.saidas)));

  async function alternarFeito(e: EventoInicio) {
    setOcupado(e.id);
    await createClient().from("eventos").update({ status: e.status === "feito" ? "marcado" : "feito" }).eq("id", e.id);
    setOcupado(null);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="olho">Painel</div>
          <h1 className="mt-2 font-head text-4xl leading-none md:text-[3.2rem]">
            Bem-vindo, <span className="fat">{nome}.</span>
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/financeiro/receber" className="botao" style={{ background: VERDE }}>+ A Receber</Link>
          <Link href="/app/galerias" className="botao claro">Nova galeria</Link>
        </div>
      </div>

      {/* Faixa de indicadores */}
      <div className="mt-8 flex flex-col gap-6 rounded-3xl border border-line bg-panel px-6 py-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
        <div className="grid flex-1 gap-5 sm:grid-cols-3">
          <Metrica label="Recebido do mês" pct={recebidoPct} cor={VERDE} />
          <Metrica label="Contas pagas" pct={pagasPct} cor={VERMELHO} />
          <Metrica label="Margem" pct={Math.max(0, fin.margem)} cor="#7a5d9e" />
        </div>
        <div className="grid grid-cols-3 gap-6 border-t border-line pt-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
          <BigStat valor={String(topo.clientes)} label="Clientes" />
          <BigStat valor={String(topo.galeriasNoAr)} label="Galerias no ar" />
          <BigStat valor={reais(topo.aReceber)} label="A receber" />
        </div>
      </div>

      {/* Grade principal */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          {/* Resumo financeiro */}
          <div className="quadro">
            <div className="flex items-center justify-between">
              <h2 className="font-head text-2xl">Financeiro do mês</h2>
              <Link href="/app/financeiro" className="text-sm text-muted hover:text-ink">Abrir →</Link>
            </div>
            <div className="fat mt-4 text-4xl leading-none md:text-5xl">{reais(fin.saldo)}</div>
            <div className="mt-1 text-sm text-muted">Saldo do período · a receber menos a pagar</div>
            <div className="mt-6 grid gap-5 sm:grid-cols-3">
              <div>
                <div className="text-xs text-muted">A receber</div>
                <div className="mt-1 text-xl font-medium" style={{ color: VERDE }}>{reais(fin.aReceber)}</div>
                <div className="mt-2"><Barra pct={recebidoPct} cor={VERDE} /></div>
                <div className="mt-1 text-xs text-faint">{fin.aReceberQtd} lançamentos</div>
              </div>
              <div>
                <div className="text-xs text-muted">A pagar</div>
                <div className="mt-1 text-xl font-medium" style={{ color: VERMELHO }}>{reais(fin.aPagar)}</div>
                <div className="mt-2"><Barra pct={pagasPct} cor={VERMELHO} /></div>
                <div className="mt-1 text-xs text-faint">{fin.aPagarQtd} lançamentos</div>
              </div>
              <div>
                <div className="text-xs text-muted">Recebido no mês</div>
                <div className="mt-1 text-xl font-medium">{reais(fin.receitaRecebida)}</div>
                <div className="mt-2"><Barra pct={100} cor="#1b1815" /></div>
                <div className="mt-1 text-xs text-faint">lucro {reais(fin.lucroRealizado)}</div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Fluxo */}
            <div className="quadro">
              <h2 className="font-head text-xl">Fluxo · 6 meses</h2>
              <div className="mt-4 flex flex-col gap-2.5">
                {fin.fluxo.map((f) => {
                  const larg = (Math.abs(f.saldo) / Math.max(1, ...fin.fluxo.map((x) => Math.abs(x.saldo)))) * 100;
                  const pos = f.saldo >= 0;
                  return (
                    <div key={f.rotulo} className="flex items-center gap-2 text-xs">
                      <span className={`w-8 shrink-0 ${f.atual ? "font-semibold text-ink" : "text-muted"}`}>{f.rotulo}</span>
                      <div className="h-2 flex-1 rounded-full bg-panel-2">
                        <div className="h-full rounded-full" style={{ width: `${Math.max(larg, f.saldo !== 0 ? 5 : 0)}%`, background: pos ? VERDE : VERMELHO }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Próximo compromisso */}
            <div className="quadro flex flex-col">
              <div className="flex items-center justify-between">
                <h2 className="font-head text-xl">Agenda</h2>
                <Link href="/app/agenda" className="text-sm text-muted hover:text-ink">Abrir →</Link>
              </div>
              {proximo ? (
                <div className="mt-4 flex-1">
                  <div className="text-xs uppercase tracking-wide text-faint">Próximo</div>
                  <div className="mt-1 font-medium leading-snug">{proximo.titulo}</div>
                  <div className="mt-1 text-sm text-muted">
                    {diaMes(proximo.inicio)} · {hora(proximo.inicio)}
                    {proximo.cliente_nome ? ` · ${proximo.cliente_nome}` : ""}
                  </div>
                  {eventos.length > 1 && (
                    <div className="mt-3 text-sm text-muted">+{eventos.length - 1} compromisso(s) a caminho</div>
                  )}
                </div>
              ) : (
                <p className="mt-4 flex-1 text-sm text-muted">Nenhum compromisso marcado.</p>
              )}
            </div>
          </div>
        </div>

        {/* Painel tarefas · notificações · calendário */}
        <div className="quadro flex flex-col gap-6">
          {/* Mini calendário da semana */}
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-head text-xl">Esta semana</h2>
              <Link href="/app/agenda" className="text-sm text-muted hover:text-ink">Agenda →</Link>
            </div>
            <div className="mt-4 grid grid-cols-7 gap-1 text-center">
              {diasSemana.map((d) => (
                <div key={d.chave} className="flex flex-col items-center gap-1">
                  <span className="text-[0.65rem] uppercase text-faint">{d.rotulo}</span>
                  <span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm ${d.hoje ? "bg-ink text-bg" : "text-ink"}`}>
                    {d.num}
                  </span>
                  <span className={`h-1.5 w-1.5 rounded-full ${d.temEvento ? "bg-accent" : "bg-transparent"}`} />
                </div>
              ))}
            </div>
          </div>

          {/* Tarefas de hoje */}
          <div>
            <h3 className="text-sm font-semibold">Tarefas de hoje</h3>
            {eventosHoje.length === 0 ? (
              <p className="mt-2 text-sm text-muted">Nada marcado para hoje.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {eventosHoje.map((e) => (
                  <li key={e.id} className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => alternarFeito(e)}
                      disabled={ocupado === e.id}
                      aria-label={e.status === "feito" ? "Desmarcar" : "Concluir"}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${e.status === "feito" ? "border-ink bg-ink text-bg" : "border-line"}`}
                    >
                      {e.status === "feito" ? "✓" : ""}
                    </button>
                    <div className="min-w-0">
                      <div className={`text-sm leading-snug ${e.status === "feito" ? "text-faint line-through" : "text-ink"}`}>{e.titulo}</div>
                      <div className="text-xs text-muted">{hora(e.inicio)}{e.cliente_nome ? ` · ${e.cliente_nome}` : ""}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Notificações */}
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold">Notificações</h3>
              {naoLidas > 0 && <span className="rounded-full bg-accent px-2 py-0.5 text-[0.65rem] font-semibold text-white">{naoLidas}</span>}
            </div>
            {notificacoes.length === 0 ? (
              <p className="mt-2 text-sm text-muted">Nenhuma novidade por enquanto.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-3">
                {notificacoes.slice(0, 5).map((n) => {
                  const corpo = (
                    <>
                      <div className={`text-sm leading-snug ${n.lida ? "text-muted" : "text-ink"}`}>{n.texto}</div>
                      <div className="mt-0.5 text-xs text-faint">{relativo(n.criado_em)}</div>
                    </>
                  );
                  return (
                    <li key={n.id}>
                      {n.link ? <Link href={n.link} className="block hover:opacity-80">{corpo}</Link> : corpo}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Visão geral do desempenho */}
      <div className="mt-10">
        <div className="olho">Desempenho</div>
        <h2 className="mt-2 font-head text-3xl leading-none md:text-4xl">Visão geral do <span className="fat">mês.</span></h2>

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {/* Cartões */}
          <div className="grid grid-cols-2 gap-4">
            <div className="quadro"><div className="text-xs text-muted">Receita recebida</div><div className="fat mt-2 text-2xl" style={{ color: VERDE }}>{reais(fin.receitaRecebida)}</div></div>
            <div className="quadro"><div className="text-xs text-muted">Despesas pagas</div><div className="fat mt-2 text-2xl" style={{ color: VERMELHO }}>{reais(fin.despesaPaga)}</div></div>
            <div className="quadro"><div className="text-xs text-muted">Lucro realizado</div><div className="fat mt-2 text-2xl">{reais(fin.lucroRealizado)}</div></div>
            <div className="quadro"><div className="text-xs text-muted">Fotos entregues</div><div className="fat mt-2 text-2xl">{topo.fotos.toLocaleString("pt-BR")}</div></div>
          </div>

          {/* Gráfico de barras */}
          <div className="quadro">
            <h3 className="font-head text-xl">Entradas e saídas</h3>
            <p className="mt-1 text-xs text-muted">Últimos 6 meses</p>
            <div className="mt-5 flex h-40 justify-between gap-2">
              {fin.fluxo.map((f) => (
                <div key={f.rotulo} className="flex h-full flex-1 flex-col items-center gap-1">
                  <div className="flex w-full flex-1 items-end justify-center gap-1">
                    <div className="w-2.5 rounded-t" style={{ height: `${(f.entradas / maxFluxo) * 100}%`, background: VERDE, minHeight: f.entradas > 0 ? 3 : 0 }} />
                    <div className="w-2.5 rounded-t" style={{ height: `${(f.saidas / maxFluxo) * 100}%`, background: VERMELHO, minHeight: f.saidas > 0 ? 3 : 0 }} />
                  </div>
                  <span className={`text-[0.7rem] ${f.atual ? "font-semibold text-ink" : "text-muted"}`}>{f.rotulo}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-4 text-xs text-muted">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: VERDE }} />Entradas</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: VERMELHO }} />Saídas</span>
            </div>
          </div>

          {/* Rosca por categoria */}
          <div className="quadro">
            <h3 className="font-head text-xl">Receita por categoria</h3>
            <p className="mt-1 text-xs text-muted">De onde vem o dinheiro, no mês</p>
            <div className="mt-5">
              <Rosca fatias={fin.receitaCat} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
