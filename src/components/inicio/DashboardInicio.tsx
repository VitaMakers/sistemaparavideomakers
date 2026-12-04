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
type ItemLista = { id: string; descricao: string; contato: string | null; valor: number; vencimento: string };

const ACENTO = "var(--accent)";
const TINTA = "var(--ink)";
const VERDE = "#2f6a4f";
const VERMELHO = "#a0453a";

const pad = (n: number) => String(n).padStart(2, "0");
const isoDia = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const venc = (iso: string) =>
  new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
const horaZero = (d: Date) => d.getHours() === 0 && d.getMinutes() === 0;

// Evento de dia inteiro (marcador do banco, ou dados antigos à meia-noite).
function diaInteiroDe(e: { inicio: string; fim: string | null; dia_inteiro?: boolean | null }) {
  if (e.dia_inteiro) return true;
  if (!e.fim) return false;
  const f = new Date(e.fim);
  return !Number.isNaN(f.getTime()) && horaZero(new Date(e.inicio)) && horaZero(f);
}

// Todos os dias (YYYY-MM-DD) que o evento ocupa; fim à meia-noite é exclusivo.
function diasCobertos(e: { inicio: string; fim: string | null; dia_inteiro?: boolean | null }): string[] {
  const ini = new Date(e.inicio);
  const primeiroKey = isoDia(ini);
  if (!e.fim) return [primeiroKey];
  const fim = new Date(e.fim);
  if (Number.isNaN(fim.getTime())) return [primeiroKey];
  const primeiro = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate());
  const ultimo = new Date(fim.getFullYear(), fim.getMonth(), fim.getDate());
  if (horaZero(fim) && fim.getTime() > ini.getTime()) ultimo.setDate(ultimo.getDate() - 1);
  if (ultimo.getTime() <= primeiro.getTime()) return [primeiroKey];
  const keys: string[] = [];
  for (let d = new Date(primeiro), i = 0; d.getTime() <= ultimo.getTime() && i < 370; d.setDate(d.getDate() + 1), i++) {
    keys.push(isoDia(d));
  }
  return keys;
}

// "R$ 769 mil", "R$ 1,2 mi" — para os números grandes.
function curto(centavos: number): string {
  const v = Math.abs(centavos) / 100;
  const sinal = centavos < 0 ? "−" : "";
  const f = (n: number, d: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: d });
  if (v >= 1e6) return `${sinal}R$ ${f(v / 1e6, 2)} mi`;
  if (v >= 1e4) return `${sinal}R$ ${f(v / 1e3, 1)} mil`;
  return `${sinal}R$ ${f(v, 0)}`;
}

function relativo(iso: string): string {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "agora";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  return `há ${Math.floor(s / 86400)} d`;
}

function Selo({ pct }: { pct: number | null }) {
  if (pct === null) return null;
  const pos = pct >= 0;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-medium"
      style={{ background: pos ? "#e3efe7" : "#f6e3df", color: pos ? VERDE : VERMELHO }}
    >
      {pos ? "↑" : "↓"} {Math.abs(pct).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} %
    </span>
  );
}

function Seta({ href }: { href: string }) {
  return (
    <Link href={href} className="dash-seta" aria-label="Abrir">
      ↗
    </Link>
  );
}

// Anel com marcações e arco de progresso.
function Anel({ feito, total, legenda }: { feito: number; total: number; legenda: string }) {
  const r = 46;
  const C = 2 * Math.PI * r;
  const frac = total > 0 ? Math.min(1, feito / total) : 0;
  return (
    <div className="relative h-32 w-32">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r - 9} fill="none" stroke="var(--faint)" strokeWidth="5" strokeDasharray="1.2 4.6" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--panel-2)" strokeWidth="6" />
        <circle
          cx="60" cy="60" r={r} fill="none" stroke={ACENTO} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={`${frac * C} ${C}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-2xl leading-none">{feito}/{total}</div>
        <div className="mt-1 text-[0.65rem] text-muted">{legenda}</div>
      </div>
    </div>
  );
}

function Rosca({ fatias }: { fatias: { nome: string; cor: string; total: number }[] }) {
  const total = fatias.reduce((n, f) => n + f.total, 0);
  const r = 50;
  const C = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--panel-2)" strokeWidth="18" />
        {total > 0 &&
          fatias.map((f) => {
            const frac = f.total / total;
            const el = (
              <circle
                key={f.nome} cx="70" cy="70" r={r} fill="none" stroke={f.cor} strokeWidth="18"
                strokeDasharray={`${Math.max(0, frac * C - 2)} ${C}`} strokeDashoffset={-acc * C}
              />
            );
            acc += frac;
            return el;
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <div className="text-[0.6rem] text-muted">todas</div>
        <div className="text-sm font-medium leading-tight">{curto(total)}</div>
      </div>
    </div>
  );
}

function Lista({ titulo, qtd, itens, href, aberto, cor }: { titulo: string; qtd: number; itens: ItemLista[]; href: string; aberto?: boolean; cor: string }) {
  return (
    <details open={aberto} className="group border-b border-dashed border-line py-3">
      <summary className="flex cursor-pointer list-none items-center gap-2.5 text-sm [&::-webkit-details-marker]:hidden">
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: cor }} />
        <span className="flex-1">{titulo}</span>
        <span className="text-xs text-faint">{qtd}</span>
        <span className="text-xs text-muted transition-transform group-open:rotate-180">⌄</span>
      </summary>
      <div className="mt-3 flex flex-col gap-2.5">
        {itens.length === 0 && <p className="text-xs text-muted">Nada em aberto.</p>}
        {itens.map((i) => (
          <Link key={i.id} href={href} className="flex items-center gap-3 hover:opacity-80">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-xs text-bg">
              {(i.contato ?? i.descricao).charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{i.contato ?? i.descricao}</span>
              <span className="block truncate text-xs text-muted">{venc(i.vencimento)} · {reais(i.valor)}</span>
            </span>
          </Link>
        ))}
        {qtd > itens.length && (
          <Link href={href} className="text-xs text-muted hover:text-ink">+ {qtd - itens.length} em aberto →</Link>
        )}
      </div>
    </details>
  );
}

const PERIODOS = [
  { chave: "mes", rotulo: "Mês", n: 1, texto: "Neste mês" },
  { chave: "tri", rotulo: "Trimestre", n: 3, texto: "Últimos 3 meses" },
  { chave: "sem", rotulo: "Semestre", n: 6, texto: "Últimos 6 meses" },
] as const;

export default function DashboardInicio({
  nome, hojeISO, topo, fin, eventos, notificacoes, naoLidas, receberLista, receberQtd, pagarLista, pagarQtd, proximos7, pipeline,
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
  receberLista: ItemLista[];
  receberQtd: number;
  pagarLista: ItemLista[];
  pagarQtd: number;
  proximos7: { rotulo: string; hoje: boolean; valor: number }[];
  pipeline: { qtd: number; valor: number };
}) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [semana, setSemana] = useState(0); // -1 a 4
  const [calView, setCalView] = useState<"semana" | "mes">("semana");
  const [calMes, setCalMes] = useState(0); // offset de meses a partir do atual
  const [periodo, setPeriodo] = useState<(typeof PERIODOS)[number]["chave"]>("mes");

  // ---- faixa do topo: como o dinheiro do mês se divide ----
  const partes = [
    { rotulo: "Recebido", valor: fin.receitaRecebida, estilo: "bg-ink text-bg" },
    { rotulo: "A receber", valor: fin.aReceber, estilo: "bg-accent text-white" },
    { rotulo: "Contas pagas", valor: fin.despesaPaga, estilo: "dash-hachura bg-panel-2 text-ink" },
    { rotulo: "A pagar", valor: fin.aPagar, estilo: "border border-line bg-panel text-ink" },
  ];
  const totalPartes = partes.reduce((n, p) => n + p.valor, 0);

  // ---- tarefas de hoje ----
  const tarefas = eventos.filter((e) => diasCobertos(e).includes(hojeISO));
  const feitas = tarefas.filter((e) => e.status === "feito").length;

  // ---- calendário da semana ----
  const base = new Date(hojeISO + "T12:00:00");
  const segunda = new Date(base);
  segunda.setDate(base.getDate() - ((base.getDay() + 6) % 7) + semana * 7);
  const dias = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(segunda);
    d.setDate(segunda.getDate() + i);
    return { chave: isoDia(d), num: d.getDate(), rotulo: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][i] };
  });
  const tituloSemana = (() => {
    const meio = new Date(segunda);
    meio.setDate(segunda.getDate() + 3); // o mês da maior parte da semana
    const s = meio.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    return s.charAt(0).toUpperCase() + s.slice(1);
  })();
  const daSemana = eventos
    .map((e) => {
      const idxs = diasCobertos(e)
        .map((k) => dias.findIndex((d) => d.chave === k))
        .filter((i) => i >= 0);
      return idxs.length ? { e, ini: Math.min(...idxs), fim: Math.max(...idxs) } : null;
    })
    .filter((x): x is { e: EventoInicio; ini: number; fim: number } => x !== null);
  const linhas = daSemana.slice(0, 4);

  // ---- calendário do mês (opção do Dashboard) ----
  const mref = new Date(base.getFullYear(), base.getMonth() + calMes, 1);
  const mTitulo = (() => {
    const s = mref.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    return s.charAt(0).toUpperCase() + s.slice(1);
  })();
  const primeiroDS = mref.getDay();
  const diasNoMes = new Date(mref.getFullYear(), mref.getMonth() + 1, 0).getDate();
  const totalCel = Math.ceil((primeiroDS + diasNoMes) / 7) * 7;
  const celulasMes = Array.from({ length: totalCel }, (_, i) => {
    const d = new Date(mref.getFullYear(), mref.getMonth(), i - primeiroDS + 1);
    return { chave: isoDia(d), num: d.getDate(), doMes: d.getMonth() === mref.getMonth() };
  });
  const eventosPorDia = (() => {
    const m = new Map<string, EventoInicio[]>();
    for (const e of eventos) {
      for (const k of diasCobertos(e)) m.set(k, [...(m.get(k) ?? []), e]);
    }
    return m;
  })();

  // ---- cartões ----
  const maxMes = Math.max(1, ...fin.fluxo.map((f) => f.entradas));
  const max7 = Math.max(1, ...proximos7.map((d) => d.valor));
  const total7 = proximos7.reduce((n, d) => n + d.valor, 0);
  const anterior = fin.fluxo.length > 1 ? fin.fluxo[fin.fluxo.length - 2].entradas : 0;
  const atualMes = fin.fluxo.length ? fin.fluxo[fin.fluxo.length - 1].entradas : 0;
  const variacaoMes = anterior > 0 ? ((atualMes - anterior) / anterior) * 100 : null;

  // ---- visão geral por período ----
  const per = PERIODOS.find((p) => p.chave === periodo)!;
  const fx = fin.fluxo;
  const fatia = fx.slice(-per.n);
  const antes = per.n * 2 <= fx.length ? fx.slice(-per.n * 2, -per.n) : null;
  const somar = (l: BarraMes[], k: "entradas" | "saidas" | "saldo" | "recebido") => l.reduce((n, f) => n + f[k], 0);
  const delta = (k: "entradas" | "saidas" | "saldo") => {
    if (!antes) return null;
    const a = somar(antes, k);
    return a !== 0 ? ((somar(fatia, k) - a) / Math.abs(a)) * 100 : null;
  };
  const rec = somar(fatia, "entradas");
  const desp = somar(fatia, "saidas");
  const res = rec - desp;
  const margemPer = rec > 0 ? Math.round((res / rec) * 100) : 0;
  const totalSem = somar(fx, "entradas");
  const totalCat = fin.receitaCat.reduce((n, f) => n + f.total, 0);

  async function alternarFeito(e: EventoInicio) {
    setOcupado(e.id);
    await createClient().from("eventos").update({ status: e.status === "feito" ? "marcado" : "feito" }).eq("id", e.id);
    setOcupado(null);
    router.refresh();
  }

  return (
    <div className="dash mx-auto max-w-[1440px] px-4 py-6 md:px-8 md:py-8">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-normal leading-none tracking-tight md:text-[2.6rem]">Bem-vindo, {nome}</h1>
        <Link href="/app/financeiro/receber" className="inline-flex items-center gap-2.5 rounded-full bg-ink py-1.5 pl-1.5 pr-5 text-sm text-bg">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-base text-white">+</span>
          Novo lançamento
        </Link>
      </div>

      {/* Faixa: barras + números grandes */}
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
            { v: topo.clientes.toLocaleString("pt-BR"), l: "Clientes" },
            { v: topo.visitas.toLocaleString("pt-BR"), l: "Visitas · 30 dias" },
            { v: curto(topo.aReceber), l: "A receber no mês" },
          ].map((s) => (
            <div key={s.l}>
              <div className="text-4xl font-light leading-none tracking-tight md:text-[2.9rem]">{s.v}</div>
              <div className="mt-1.5 text-xs text-muted">{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Grade principal */}
      <div className="mt-5 grid gap-3 lg:grid-cols-4">
        {/* Financeiro do mês */}
        <div className="dash-cartao flex flex-col">
          <div className="flex items-start justify-between">
            <div>
              <div className="olho">Entradas do mês</div>
              <div className="mt-1 text-2xl font-medium tracking-tight">{reais(atualMes)}</div>
            </div>
            <Selo pct={variacaoMes} />
          </div>
          <div className="mt-5 flex flex-1 items-end justify-between gap-2">
            {fin.fluxo.map((f) => (
              <div key={f.rotulo} className="flex flex-col items-center gap-2">
                <div className="relative h-24 w-5 overflow-hidden rounded-full bg-panel-2">
                  <div
                    className="absolute inset-x-0 bottom-0 rounded-full"
                    style={{ height: `${Math.max((f.entradas / maxMes) * 100, f.entradas > 0 ? 22 : 0)}%`, background: f.atual ? ACENTO : TINTA }}
                  />
                </div>
                <span className={`text-[0.7rem] capitalize ${f.atual ? "font-semibold text-ink" : "text-muted"}`}>{f.rotulo}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
            <div className="min-w-0">
              <div className="text-sm">Recebido · este mês</div>
              <div className="truncate text-xs text-muted">{fin.aReceberQtd} a receber · <Link href="/app/financeiro" className="hover:text-ink">abrir financeiro</Link></div>
            </div>
            <span className="whitespace-nowrap rounded-full bg-ink px-3.5 py-2 text-xs font-medium text-bg">{curto(fin.receitaRecebida)}</span>
          </div>
        </div>

        {/* Entradas previstas */}
        <div className="dash-cartao flex flex-col">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-medium tracking-tight">Entradas previstas</h2>
            <Seta href="/app/financeiro/receber" />
          </div>
          <div className="mt-4 flex items-end gap-3">
            <div className="text-3xl font-light tracking-tight">{curto(total7)}</div>
            <div className="pb-1 text-xs leading-tight text-muted">a receber nos<br />próximos 7 dias</div>
          </div>
          <div className="mt-4 flex flex-1 items-end justify-between gap-2">
            {proximos7.map((d, i) => (
              <div key={i} className="flex h-full min-h-[7rem] flex-col items-center justify-end gap-2">
                <div
                  className="w-1.5 rounded-full"
                  style={{ height: `${Math.max((d.valor / max7) * 100, 14)}%`, background: d.hoje ? ACENTO : d.valor > 0 ? TINTA : "var(--line)" }}
                  title={reais(d.valor)}
                />
                <span className={`text-[0.7rem] uppercase ${d.hoje ? "font-semibold text-ink" : "text-muted"}`}>{d.rotulo.charAt(0)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Galerias no ar */}
        <div className="dash-cartao flex flex-col">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-medium tracking-tight">Galerias no ar</h2>
            <Seta href="/app/galerias" />
          </div>
          <div className="flex flex-1 items-center justify-center py-3">
            <Anel feito={topo.galeriasNoAr} total={topo.galerias} legenda="publicadas" />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <Link href="/app/galerias" className="dash-seta bg-panel" aria-label="Nova galeria">+</Link>
              <Link href="/app/analises" className="dash-seta bg-panel" aria-label="Análises">›</Link>
            </div>
            <span className="text-xs text-muted">{topo.fotos.toLocaleString("pt-BR")} mídias entregues</span>
          </div>
        </div>

        {/* Notificações + tarefas (coluna alta) */}
        <div className="dash-cartao flex flex-col lg:row-span-2">
          <div className="flex items-start justify-between">
            <h2 className="text-lg font-medium tracking-tight">Notificações</h2>
            <div className="text-3xl font-light leading-none">{naoLidas}</div>
          </div>
          <div className="mt-3 flex flex-col">
            {notificacoes.length === 0 && <p className="text-sm text-muted">Nenhuma novidade por enquanto.</p>}
            {notificacoes.slice(0, 3).map((n) => {
              const corpo = (
                <div className="flex items-start gap-2.5 border-b border-dashed border-line py-2">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${n.lida ? "bg-line" : "bg-accent"}`} />
                  <span className={`min-w-0 flex-1 truncate text-sm ${n.lida ? "text-muted" : "text-ink"}`}>{n.texto}</span>
                  <span className="shrink-0 text-xs text-faint">{relativo(n.criado_em)}</span>
                </div>
              );
              return n.link ? <Link key={n.id} href={n.link} className="hover:opacity-80">{corpo}</Link> : <div key={n.id}>{corpo}</div>;
            })}
          </div>

          <div className="mt-4 flex flex-1 flex-col rounded-[22px] bg-ink p-4 text-bg">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-medium">Tarefas de hoje</h3>
              <span className="text-2xl font-light" style={{ color: "#e0a583" }}>{feitas} / {tarefas.length}</span>
            </div>
            <ul className="mt-3 flex flex-1 flex-col">
              {tarefas.length === 0 && <li className="py-3 text-sm opacity-60">Nada marcado para hoje.</li>}
              {tarefas.slice(0, 5).map((e) => {
                const ok = e.status === "feito";
                return (
                  <li key={e.id} className="flex items-center gap-3 py-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[0.65rem]">{hora(e.inicio).slice(0, 2)}h</span>
                    <div className="min-w-0 flex-1">
                      <div className={`truncate text-sm ${ok ? "line-through opacity-50" : ""}`}>{e.titulo}</div>
                      <div className="truncate text-xs opacity-55">{hora(e.inicio)}{e.cliente_nome ? ` · ${e.cliente_nome}` : ""}</div>
                    </div>
                    <button
                      type="button" onClick={() => alternarFeito(e)} disabled={ocupado === e.id}
                      aria-label={ok ? "Desmarcar" : "Concluir"}
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[0.65rem] ${ok ? "text-white" : "bg-white/15"}`}
                      style={ok ? { background: ACENTO } : undefined}
                    >
                      {ok ? "✓" : ""}
                    </button>
                  </li>
                );
              })}
            </ul>
            <Link href="/app/agenda" className="mt-3 block rounded-xl bg-white/10 py-2.5 text-center text-xs hover:bg-white/15">+ Adicionar tarefa</Link>
          </div>
        </div>

        {/* Listas */}
        <div className="dash-cartao !py-2">
          <Lista titulo="A receber em aberto" qtd={receberQtd} itens={receberLista} href="/app/financeiro/receber" aberto cor={ACENTO} />
          <Lista titulo="Contas a pagar" qtd={pagarQtd} itens={pagarLista} href="/app/financeiro/pagar" cor={TINTA} />
          <Link href="/app/financeiro/pipeline" className="flex items-center gap-2.5 border-b border-dashed border-line py-3 text-sm hover:opacity-70">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: "#3b6ea5" }} /><span className="flex-1">Pipeline de vendas</span><span className="text-xs text-faint">{pipeline.qtd} · {curto(pipeline.valor)}</span><span className="text-xs text-muted">›</span>
          </Link>
          <Link href="/app/galerias" className="flex items-center gap-2.5 border-b border-dashed border-line py-3 text-sm hover:opacity-70">
            <span className="h-1.5 w-1.5 rounded-full bg-faint" /><span className="flex-1">Galerias</span><span className="text-xs text-faint">{topo.galerias}</span><span className="text-xs text-muted">›</span>
          </Link>
          <Link href="/app/site" className="flex items-center gap-2.5 py-3 text-sm hover:opacity-70">
            <span className="h-1.5 w-1.5 rounded-full bg-faint" /><span className="flex-1">Site e loja</span><span className="text-xs text-muted">›</span>
          </Link>
        </div>

        {/* Calendário: semana ou mês */}
        <div className="dash-cartao lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-medium text-ink">{calView === "semana" ? tituloSemana : mTitulo}</div>
            <div className="flex items-center gap-2">
              <div className="flex rounded-full border border-line p-0.5 text-xs">
                <button type="button" onClick={() => setCalView("semana")} className={`rounded-full px-2.5 py-1 ${calView === "semana" ? "bg-ink text-bg" : "text-muted hover:text-ink"}`}>Semana</button>
                <button type="button" onClick={() => setCalView("mes")} className={`rounded-full px-2.5 py-1 ${calView === "mes" ? "bg-ink text-bg" : "text-muted hover:text-ink"}`}>Mês</button>
              </div>
              <button type="button" disabled={calView === "semana" && semana <= -1} onClick={() => (calView === "semana" ? setSemana((s) => s - 1) : setCalMes((m) => m - 1))} className="rounded-full border border-line bg-bg px-2.5 py-1.5 text-xs disabled:opacity-40" aria-label="Anterior">←</button>
              <button type="button" onClick={() => { setSemana(0); setCalMes(0); }} className="rounded-full border border-line bg-bg px-2.5 py-1.5 text-xs">Hoje</button>
              <button type="button" disabled={calView === "semana" && semana >= 4} onClick={() => (calView === "semana" ? setSemana((s) => s + 1) : setCalMes((m) => m + 1))} className="rounded-full border border-line bg-bg px-2.5 py-1.5 text-xs disabled:opacity-40" aria-label="Próximo">→</button>
            </div>
          </div>

          {calView === "semana" && (
          <div className="relative mt-4">
            {/* colunas pontilhadas */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-[2.6rem_repeat(7,minmax(0,1fr))]">
              <span />
              {dias.map((d) => <span key={d.chave} className="border-l border-dashed border-line" />)}
            </div>
            <div className="relative grid grid-cols-[2.6rem_repeat(7,minmax(0,1fr))] text-center">
              <span />
              {dias.map((d) => {
                const hoje = d.chave === hojeISO;
                return (
                  <div key={d.chave} className="pb-2">
                    <div className={`text-xs ${hoje ? "font-semibold text-ink" : "text-muted"}`}>{d.rotulo}</div>
                    <div className={`mx-auto mt-1 w-fit rounded-full px-2.5 py-0.5 text-xs ${hoje ? "bg-accent font-semibold text-white" : "text-muted"}`}>{d.num}</div>
                  </div>
                );
              })}
            </div>
            <div className="relative flex min-h-[9.5rem] flex-col gap-2 pb-1">
              {linhas.length === 0 && <p className="py-10 pl-12 text-sm text-muted">Nenhum compromisso nesta semana.</p>}
              {linhas.map(({ e, ini, fim }, i) => {
                const col0 = Math.min(ini, 6);
                const col1 = Math.min(Math.max(fim, ini + 2), 6); // mínimo ~3 colunas, sem passar do sábado
                const diaInteiro = diaInteiroDe(e);
                const legenda = diaInteiro
                  ? fim > ini
                    ? `${dias[ini].rotulo}–${dias[fim].rotulo} · dia inteiro`
                    : `${dias[ini].rotulo} · dia inteiro`
                  : `${dias[ini].rotulo}, ${hora(e.inicio)}${e.cliente_nome ? ` · ${e.cliente_nome}` : ""}`;
                return (
                  <div key={e.id} className="grid grid-cols-[2.6rem_repeat(7,minmax(0,1fr))] items-center">
                    <span className="text-[0.7rem] text-faint">{diaInteiro ? "" : hora(e.inicio)}</span>
                    <Link
                      href="/app/agenda"
                      style={e.cor && e.status !== "feito" ? { gridColumn: `${col0 + 2} / ${col1 + 3}`, backgroundColor: e.cor, color: "#fff" } : { gridColumn: `${col0 + 2} / ${col1 + 3}` }}
                      className={`min-w-0 rounded-xl px-3 py-2 ${e.cor && e.status !== "feito" ? "" : i % 2 === 0 ? "bg-ink text-bg" : "border border-line bg-panel"} ${e.status === "feito" ? "opacity-60" : ""}`}
                    >
                      <div className="truncate text-xs font-medium">{e.titulo}</div>
                      <div className="truncate text-[0.68rem] opacity-65">{legenda}</div>
                    </Link>
                  </div>
                );
              })}
              {daSemana.length > linhas.length && (
                <Link href="/app/agenda" className="pl-12 text-xs text-muted hover:text-ink">+ {daSemana.length - linhas.length} nesta semana →</Link>
              )}
            </div>
          </div>
          )}

          {calView === "mes" && (
          <div className="mt-4">
            <div className="grid grid-cols-7 text-center text-[0.65rem] uppercase tracking-wide text-muted">
              {["dom", "seg", "ter", "qua", "qui", "sex", "sáb"].map((d) => (
                <div key={d} className="pb-1">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl bg-line">
              {celulasMes.map((c) => {
                const doDia = eventosPorDia.get(c.chave) ?? [];
                const ehHoje = c.chave === hojeISO;
                return (
                  <Link key={c.chave} href="/app/agenda" className={`min-h-[64px] bg-panel p-1 ${c.doMes ? "" : "opacity-45"}`}>
                    <span className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[0.7rem] ${ehHoje ? "bg-accent font-semibold text-white" : "text-muted"}`}>{c.num}</span>
                    <div className="mt-0.5 flex flex-col gap-0.5">
                      {doDia.slice(0, 2).map((e) => (
                        <span
                          key={e.id}
                          style={e.cor && e.status !== "feito" ? { backgroundColor: e.cor, color: "#fff" } : undefined}
                          className={`block truncate rounded px-1 py-0.5 text-[0.6rem] ${
                            e.cor && e.status !== "feito" ? "" : e.status === "feito" ? "bg-panel-2 text-muted line-through" : "bg-accent-soft text-ink"
                          }`}
                        >
                          {e.titulo}
                        </span>
                      ))}
                      {doDia.length > 2 && <span className="px-1 text-[0.6rem] text-muted">+{doDia.length - 2}</span>}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
          )}
        </div>
      </div>

      {/* Visão geral */}
      <div className="mt-8 flex flex-wrap items-end justify-between gap-3 border-t border-line pt-6">
        <div>
          <div className="olho">Inteligência de receita</div>
          <h2 className="mt-1 text-xl font-medium tracking-tight">Visão geral do desempenho</h2>
        </div>
        <div className="flex gap-1.5">
          {PERIODOS.map((p) => (
            <button
              key={p.chave} type="button" onClick={() => setPeriodo(p.chave)}
              className={`rounded-full px-3.5 py-1.5 text-xs ${periodo === p.chave ? "bg-ink text-bg" : "border border-line bg-panel text-ink"}`}
            >
              {p.rotulo}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_1.45fr_1.1fr]">
        {/* 4 cartões */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { l: "Receita lançada", v: reais(rec), d: delta("entradas"), escuro: true },
            { l: "Despesas", v: reais(desp), d: delta("saidas") === null ? null : -delta("saidas")!, escuro: false },
            { l: "Resultado", v: reais(res), d: delta("saldo"), escuro: false },
            { l: "Margem", v: `${margemPer}%`, d: null, escuro: false },
          ].map((c) => (
            <div key={c.l} className={`flex min-h-[7.5rem] flex-col justify-between rounded-[22px] p-4 ${c.escuro ? "bg-ink text-bg" : "border border-line bg-panel"}`}>
              <div className="text-xs opacity-70">{c.l}</div>
              <div className="mt-3 text-xl font-medium tracking-tight xl:text-2xl">{c.v}</div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <Selo pct={c.d} />
                <span className="ml-auto text-[0.65rem] opacity-55">{per.texto}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Barras empilhadas */}
        <div className="dash-cartao flex flex-col">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-medium tracking-tight">Receita e a receber</h3>
              <p className="text-xs text-muted">Recebido versus em aberto, por mês</p>
            </div>
            <Seta href="/app/financeiro" />
          </div>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <div className="flex items-end gap-3">
              <div className="text-3xl font-light tracking-tight">{curto(totalSem)}</div>
              <div className="pb-1 text-xs leading-tight text-muted">lançado nos<br />últimos 6 meses</div>
            </div>
            <div className="flex gap-1.5 text-[0.7rem]">
              <span className="flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1"><span className="h-2 w-2 rounded-sm bg-ink" />Recebido</span>
              <span className="flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1"><span className="h-2 w-2 rounded-sm bg-accent" />A receber</span>
            </div>
          </div>
          <div className="mt-4 flex min-h-[11rem] flex-1 justify-between gap-2 border-b border-dashed border-line">
            {fx.map((f) => {
              const aberto = Math.max(0, f.entradas - f.recebido);
              return (
                <div key={f.rotulo} className="flex h-full flex-1 flex-col items-center justify-end gap-0.5" title={`${reais(f.recebido)} recebido · ${reais(aberto)} a receber`}>
                  {aberto > 0 && <div className="w-6 rounded-lg bg-accent" style={{ height: `${(aberto / maxMes) * 100}%`, minHeight: 6 }} />}
                  {f.recebido > 0 && <div className="w-6 rounded-lg bg-ink" style={{ height: `${(f.recebido / maxMes) * 100}%`, minHeight: 6 }} />}
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between gap-2">
            {fx.map((f) => (
              <span key={f.rotulo} className={`flex-1 text-center text-[0.7rem] capitalize ${f.atual ? "font-semibold text-ink" : "text-muted"}`}>{f.rotulo}</span>
            ))}
          </div>
        </div>

        {/* Rosca */}
        <div className="dash-cartao">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-medium tracking-tight">Receita por categoria</h3>
              <p className="text-xs text-muted">De onde vem o dinheiro · este mês</p>
            </div>
            <span className="whitespace-nowrap rounded-full bg-accent px-2.5 py-1 text-[0.7rem] font-medium text-white">{curto(totalCat)}</span>
          </div>
          <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row">
            <Rosca fatias={fin.receitaCat} />
            <div className="flex w-full flex-1 flex-col gap-3">
              {totalCat === 0 && <p className="text-sm text-muted">Sem receitas lançadas neste mês.</p>}
              {fin.receitaCat.slice(0, 5).map((f) => (
                <div key={f.nome}>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="flex min-w-0 items-center gap-2"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: f.cor }} /><span className="truncate">{f.nome}</span></span>
                    <span className="whitespace-nowrap font-medium">{curto(f.total)}</span>
                  </div>
                  <div className="ml-4 mt-1.5 h-1 rounded-full bg-panel-2">
                    <div className="h-full rounded-full" style={{ width: `${(f.total / totalCat) * 100}%`, background: f.cor }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
