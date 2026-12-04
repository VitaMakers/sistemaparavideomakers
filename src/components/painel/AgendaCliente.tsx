"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { linkWhats, paraCentavos, reais } from "@/lib/formato";
import PageHeader from "@/components/PageHeader";

export type Evento = {
  id: string;
  titulo: string;
  cliente_nome: string | null;
  cliente_whatsapp: string | null;
  inicio: string;
  fim: string | null;
  local: string | null;
  notas: string | null;
  valor_centavos: number | null;
  status: string;
  project_id: string | null;
  origem?: string;
  html_link?: string | null;
  google_sync_id?: string | null;
  cor?: string | null;
  dia_inteiro?: boolean | null;
};

type Projeto = { id: string; titulo: string };

type Ficha = {
  id: string | null;
  titulo: string;
  data: string;
  hora: string;
  horaFim: string;
  cliente_nome: string;
  cliente_whatsapp: string;
  local: string;
  notas: string;
  valor: string;
  status: string;
  project_id: string;
};

const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const STATUS: Record<string, string> = { marcado: "Marcado", feito: "Feito", cancelado: "Cancelado" };

const dois = (n: number) => String(n).padStart(2, "0");
const chaveDia = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
const horaDe = (d: Date) => `${dois(d.getHours())}:${dois(d.getMinutes())}`;
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const inicioSemana = (d: Date) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - x.getDay()); // volta para domingo
  return x;
};
const somaDias = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const horaZero = (d: Date) => d.getHours() === 0 && d.getMinutes() === 0;

// Evento de dia inteiro: pelo marcador do banco ou, para dados antigos, quando
// início e fim caem exatamente à meia-noite (como o Google grava esses eventos).
function diaInteiroDe(e: { inicio: string; fim: string | null; dia_inteiro?: boolean | null }) {
  if (e.dia_inteiro) return true;
  if (!e.fim) return false;
  const i = new Date(e.inicio);
  const f = new Date(e.fim);
  return !Number.isNaN(f.getTime()) && horaZero(i) && horaZero(f);
}

// Todos os dias (YYYY-MM-DD) que o evento ocupa. No Google o fim de um evento de
// dia inteiro é "exclusivo" (meia-noite do dia seguinte), então o dia do fim à
// meia-noite não conta.
function diasCobertos(e: { inicio: string; fim: string | null; dia_inteiro?: boolean | null }): string[] {
  const ini = new Date(e.inicio);
  const primeiroKey = chaveDia(ini);
  if (!e.fim) return [primeiroKey];
  const fim = new Date(e.fim);
  if (Number.isNaN(fim.getTime())) return [primeiroKey];
  const primeiro = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate());
  let ultimo = new Date(fim.getFullYear(), fim.getMonth(), fim.getDate());
  if (horaZero(fim) && fim.getTime() > ini.getTime()) ultimo = somaDias(ultimo, -1);
  if (ultimo.getTime() <= primeiro.getTime()) return [primeiroKey];
  const keys: string[] = [];
  for (let d = primeiro, i = 0; d.getTime() <= ultimo.getTime() && i < 370; d = somaDias(d, 1), i++) {
    keys.push(chaveDia(d));
  }
  return keys;
}

function diaPorExtenso(d: Date) {
  return maiuscula(d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }));
}

function quando(e: Evento) {
  const i = new Date(e.inicio);
  if (diaInteiroDe(e)) {
    const dias = diasCobertos(e);
    if (dias.length > 1) {
      const f = new Date(dias[dias.length - 1] + "T12:00:00");
      return `De ${diaPorExtenso(i)} a ${diaPorExtenso(f)}`;
    }
    return `${diaPorExtenso(i)} · dia inteiro`;
  }
  const base = `${diaPorExtenso(i)}, às ${horaDe(i)}`;
  return e.fim ? `${base} até ${horaDe(new Date(e.fim))}` : base;
}

function fichaNova(dia?: string): Ficha {
  return {
    id: null,
    titulo: "",
    data: dia ?? chaveDia(new Date()),
    hora: "09:00",
    horaFim: "",
    cliente_nome: "",
    cliente_whatsapp: "",
    local: "",
    notas: "",
    valor: "",
    status: "marcado",
    project_id: "",
  };
}

function fichaDe(e: Evento): Ficha {
  const i = new Date(e.inicio);
  return {
    id: e.id,
    titulo: e.titulo,
    data: chaveDia(i),
    hora: horaDe(i),
    horaFim: e.fim ? horaDe(new Date(e.fim)) : "",
    cliente_nome: e.cliente_nome ?? "",
    cliente_whatsapp: e.cliente_whatsapp ?? "",
    local: e.local ?? "",
    notas: e.notas ?? "",
    valor: e.valor_centavos != null ? (e.valor_centavos / 100).toFixed(2).replace(".", ",") : "",
    status: e.status,
    project_id: e.project_id ?? "",
  };
}

function mensagemLembrete(e: Evento, estudio: string) {
  const i = new Date(e.inicio);
  const dia = i.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  const ola = e.cliente_nome ? `Olá, ${e.cliente_nome.trim().split(" ")[0]}!` : "Olá!";
  let t = `${ola} Passando para lembrar do nosso compromisso: ${e.titulo}, ${dia}, às ${horaDe(i)}`;
  if (e.local) t += `, em ${e.local}`;
  return `${t}. Qualquer coisa, é só me chamar por aqui. — ${estudio}`;
}

// Arquivo de calendário (.ics) que abre no Google Agenda, no iPhone, no Outlook etc.
function baixarIcs(e: Evento, estudio: string) {
  const utc = (d: Date) =>
    `${d.getUTCFullYear()}${dois(d.getUTCMonth() + 1)}${dois(d.getUTCDate())}T${dois(d.getUTCHours())}${dois(d.getUTCMinutes())}00Z`;
  const texto = (t: string) => t.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");
  const inicio = new Date(e.inicio);
  const fim = e.fim ? new Date(e.fim) : new Date(inicio.getTime() + 60 * 60 * 1000);
  const descricao = [e.cliente_nome ? `Cliente: ${e.cliente_nome}` : "", e.cliente_whatsapp ? `WhatsApp: ${e.cliente_whatsapp}` : "", e.notas ?? ""]
    .filter(Boolean)
    .join("\n");
  const linhas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${texto(estudio)}//Agenda//PT`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.id}@agenda`,
    `DTSTAMP:${utc(new Date())}`,
    `DTSTART:${utc(inicio)}`,
    `DTEND:${utc(fim)}`,
    `SUMMARY:${texto(e.titulo)}`,
    e.local ? `LOCATION:${texto(e.local)}` : "",
    descricao ? `DESCRIPTION:${texto(descricao)}` : "",
    e.status === "cancelado" ? "STATUS:CANCELLED" : "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);
  const url = URL.createObjectURL(new Blob([linhas.join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${e.titulo.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 50) || "compromisso"}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function Selo({ status }: { status: string }) {
  if (status === "feito") return <span className="etiqueta ok">Feito</span>;
  if (status === "cancelado") return <span className="etiqueta">Cancelado</span>;
  return null;
}

export default function AgendaCliente({
  estudioId,
  estudioNome,
  eventos,
  projetos,
}: {
  estudioId: string;
  estudioNome: string;
  eventos: Evento[];
  projetos: Projeto[];
}) {
  const router = useRouter();
  // Datas dependem do fuso do aparelho: só desenha depois de abrir no navegador.
  const [pronto, setPronto] = useState(false);
  const [mes, setMes] = useState<{ ano: number; mes: number }>({ ano: 2000, mes: 0 });
  const [ficha, setFicha] = useState<Ficha | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [modo, setModo] = useState<"mes" | "semana">("mes");
  const [refSemana, setRefSemana] = useState<Date>(new Date(2000, 0, 1)); // domingo da semana em foco

  useEffect(() => {
    const h = new Date();
    setMes({ ano: h.getFullYear(), mes: h.getMonth() });
    setRefSemana(inicioSemana(h));
    setPronto(true);
  }, []);

  useEffect(() => {
    if (!ficha) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFicha(null);
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [ficha]);

  const emOrdem = useMemo(() => [...eventos].sort((a, b) => a.inicio.localeCompare(b.inicio)), [eventos]);

  const porDia = useMemo(() => {
    const m = new Map<string, Evento[]>();
    if (!pronto) return m;
    for (const e of emOrdem) {
      for (const k of diasCobertos(e)) m.set(k, [...(m.get(k) ?? []), e]);
    }
    return m;
  }, [emOrdem, pronto]);

  const hoje = pronto ? chaveDia(new Date()) : "";
  const tituloMes = maiuscula(new Date(mes.ano, mes.mes, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }));

  // Grade do mês: semanas completas, de domingo a sábado.
  const celulas = useMemo(() => {
    const primeiro = new Date(mes.ano, mes.mes, 1);
    const dias = new Date(mes.ano, mes.mes + 1, 0).getDate();
    const total = Math.ceil((primeiro.getDay() + dias) / 7) * 7;
    return Array.from({ length: total }, (_, i) => {
      const d = new Date(mes.ano, mes.mes, i - primeiro.getDay() + 1);
      return { data: d, chave: chaveDia(d), doMes: d.getMonth() === mes.mes };
    });
  }, [mes]);

  const diasDoMesComEventos = celulas.filter((c) => c.doMes && porDia.has(c.chave));

  // Semana em foco: 7 dias de domingo a sábado.
  const diasSemana = useMemo(
    () => Array.from({ length: 7 }, (_, i) => {
      const d = somaDias(refSemana, i);
      return { data: d, chave: chaveDia(d) };
    }),
    [refSemana],
  );
  const tituloSemana = useMemo(() => {
    const fim = somaDias(refSemana, 6);
    const mesmoMes = refSemana.getMonth() === fim.getMonth();
    const ini = refSemana.toLocaleDateString("pt-BR", { day: "numeric", month: mesmoMes ? undefined : "short" });
    const f = fim.toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" });
    return `${ini} – ${f}`;
  }, [refSemana]);

  const proximos = useMemo(() => {
    if (!pronto) return [];
    const agora = Date.now();
    return emOrdem.filter((e) => e.status === "marcado" && new Date(e.fim ?? e.inicio).getTime() >= agora).slice(0, 8);
  }, [emOrdem, pronto]);

  const pendentes = useMemo(() => {
    if (!pronto) return [];
    const agora = Date.now();
    return emOrdem
      .filter((e) => e.status === "marcado" && new Date(e.fim ?? e.inicio).getTime() < agora)
      .reverse()
      .slice(0, 5);
  }, [emOrdem, pronto]);

  const mudarMes = (delta: number) => {
    const d = new Date(mes.ano, mes.mes + delta, 1);
    setMes({ ano: d.getFullYear(), mes: d.getMonth() });
  };
  const navegar = (delta: number) => {
    if (modo === "mes") mudarMes(delta);
    else setRefSemana((s) => somaDias(s, 7 * delta));
  };
  const irParaHoje = () => {
    const h = new Date();
    setMes({ ano: h.getFullYear(), mes: h.getMonth() });
    setRefSemana(inicioSemana(h));
  };

  // Reflete no Google Agenda (se conectado). Silencioso: não trava a tela.
  async function empurrarGoogle(body: { id?: string; apagar?: string }) {
    try {
      await fetch("/api/google/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch {
      // Sem internet ou Google fora do ar: o compromisso já está salvo na Tona.
    }
  }

  const abrir = (f: Ficha) => {
    setErro("");
    setFicha(f);
  };
  const mudar = (campo: keyof Ficha, valor: string) => setFicha((f) => (f ? { ...f, [campo]: valor } : f));

  async function salvar(ev: React.FormEvent) {
    ev.preventDefault();
    if (!ficha) return;
    const titulo = ficha.titulo.trim();
    if (!titulo) return setErro("Dê um nome para o compromisso.");
    if (!ficha.data || !ficha.hora) return setErro("Escolha o dia e a hora.");
    // O navegador entende "2025-03-10T14:00" como horário daqui; gravamos no formato universal.
    const inicio = new Date(`${ficha.data}T${ficha.hora}`);
    if (Number.isNaN(inicio.getTime())) return setErro("Dia ou hora inválidos.");
    let fim: Date | null = null;
    if (ficha.horaFim) {
      fim = new Date(`${ficha.data}T${ficha.horaFim}`);
      if (Number.isNaN(fim.getTime())) return setErro("Hora de término inválida.");
      if (fim.getTime() <= inicio.getTime()) fim = new Date(fim.getTime() + 24 * 60 * 60 * 1000); // passa da meia-noite
    }
    const dados = {
      titulo,
      inicio: inicio.toISOString(),
      fim: fim ? fim.toISOString() : null,
      cliente_nome: ficha.cliente_nome.trim() || null,
      cliente_whatsapp: ficha.cliente_whatsapp.trim() || null,
      local: ficha.local.trim() || null,
      notas: ficha.notas.trim() || null,
      valor_centavos: ficha.valor.trim() ? paraCentavos(ficha.valor) : null,
      status: ficha.status,
      project_id: ficha.project_id || null,
    };
    setSalvando(true);
    setErro("");
    const supabase = createClient();
    let idEvento: string | null = ficha.id;
    if (ficha.id) {
      const { error } = await supabase.from("eventos").update(dados).eq("id", ficha.id);
      if (error) {
        setSalvando(false);
        return setErro("Não foi possível salvar. Confira sua internet e tente de novo.");
      }
    } else {
      const { data: novo, error } = await supabase
        .from("eventos")
        .insert({ ...dados, tenant_id: estudioId })
        .select("id")
        .single();
      if (error) {
        setSalvando(false);
        return setErro("Não foi possível salvar. Confira sua internet e tente de novo.");
      }
      idEvento = novo?.id ?? null;
    }
    setSalvando(false);
    if (idEvento) empurrarGoogle({ id: idEvento }); // reflete no Google, se conectado
    setMes({ ano: inicio.getFullYear(), mes: inicio.getMonth() });
    setFicha(null);
    router.refresh();
  }

  async function mudarStatus(id: string, status: string) {
    const { error } = await createClient().from("eventos").update({ status }).eq("id", id);
    if (error) return alert("Não foi possível atualizar. Tente de novo.");
    setFicha((f) => (f && f.id === id ? { ...f, status } : f));
    empurrarGoogle({ id }); // cancelar tira do Google; reativar devolve
    router.refresh();
  }

  async function apagar(id: string) {
    if (!confirm("Apagar este compromisso? Não dá para desfazer.")) return;
    const gid = eventos.find((e) => e.id === id)?.google_sync_id ?? null;
    const { error } = await createClient().from("eventos").delete().eq("id", id);
    if (error) return setErro("Não foi possível apagar. Tente de novo.");
    if (gid) empurrarGoogle({ apagar: gid }); // some também do Google
    setFicha(null);
    router.refresh();
  }

  const eventoDaFicha = ficha?.id ? eventos.find((e) => e.id === ficha.id) ?? null : null;
  const ehGoogle = eventoDaFicha?.origem === "google";
  const nomeProjeto = (id: string | null) => projetos.find((p) => p.id === id)?.titulo ?? null;

  // Bloco colorido do evento (grade do mês e da semana), igual ao Google.
  const blocoEvento = (e: Evento) => {
    const temCor = e.status === "marcado" && !!e.cor;
    const diaInteiro = diaInteiroDe(e);
    return (
      <button
        key={e.id}
        type="button"
        onClick={() => abrir(fichaDe(e))}
        title={`${diaInteiro ? "" : horaDe(new Date(e.inicio)) + " "}${e.titulo}${e.status !== "marcado" ? ` (${STATUS[e.status] ?? e.status})` : ""}`}
        style={temCor ? { backgroundColor: e.cor!, color: "#fff" } : undefined}
        className={`block w-full truncate rounded-lg px-2 py-1 text-left text-xs ${
          e.status === "cancelado"
            ? "bg-panel-2 text-faint line-through"
            : e.status === "feito"
              ? "bg-panel-2 text-muted"
              : temCor
                ? ""
                : "bg-accent-soft text-ink"
        }`}
      >
        {!diaInteiro && <span className="tabular-nums">{horaDe(new Date(e.inicio))} </span>}
        {e.titulo}
      </button>
    );
  };

  const linha = (e: Evento, mostrarDia: boolean) => {
    const i = new Date(e.inicio);
    return (
      <li key={e.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
        <button type="button" onClick={() => abrir(fichaDe(e))} className="min-w-0 flex-1 basis-56 text-left">
          <div className={`flex items-center gap-2 font-medium ${e.status === "cancelado" ? "text-muted line-through" : "text-ink"}`}>
            {e.cor && e.status === "marcado" && (
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: e.cor }} aria-hidden />
            )}
            <span className="truncate">{e.titulo}</span>
            {e.origem === "google" && (
              <span className="shrink-0 rounded-full bg-panel-2 px-2 py-0.5 text-[0.65rem] font-normal text-muted">Google</span>
            )}
          </div>
          <div className="mt-0.5 text-sm text-muted">
            {diaInteiroDe(e)
              ? mostrarDia
                ? `${diaPorExtenso(i)} · dia inteiro`
                : "Dia inteiro"
              : mostrarDia
                ? `${diaPorExtenso(i)}, ${horaDe(i)}`
                : horaDe(i)}
            {e.cliente_nome ? ` · ${e.cliente_nome}` : ""}
            {e.local ? ` · ${e.local}` : ""}
          </div>
        </button>
        <div className="flex flex-wrap items-center gap-2">
          <Selo status={e.status} />
          {e.status === "marcado" && (
            <>
              <a href={linkWhats(e.cliente_whatsapp, mensagemLembrete(e, estudioNome))} target="_blank" rel="noreferrer" className="botao claro !px-4 !py-2 !text-[13px]">
                Lembrar cliente
              </a>
              <button type="button" onClick={() => mudarStatus(e.id, "feito")} className="botao claro !px-4 !py-2 !text-[13px]">
                Marcar como feito
              </button>
            </>
          )}
        </div>
      </li>
    );
  };

  return (
    <>
      <PageHeader
        eyebrow="Agenda"
        titulo="Seus compromissos"
        acao={
          <button type="button" className="pilula" onClick={() => abrir(fichaNova())}>
            Novo compromisso<i>+</i>
          </button>
        }
      />

      {!pronto ? (
        <div className="mt-10 rounded-2xl bg-panel-2 px-6 py-20 text-center text-muted">Abrindo a agenda…</div>
      ) : eventos.length === 0 ? (
        <div className="mt-10 rounded-2xl bg-panel-2 px-6 py-16 text-center">
          <div className="font-head text-3xl md:text-4xl">
            Agenda <span className="fat">vazia.</span>
          </div>
          <p className="mx-auto mt-4 max-w-md text-muted">
            Anote ensaios, casamentos, reuniões e entregas. Depois você lembra o cliente pelo WhatsApp e coloca o
            compromisso no calendário do seu celular.
          </p>
          <button type="button" className="pilula mt-7" onClick={() => abrir(fichaNova())}>
            Marcar o primeiro<i>+</i>
          </button>
        </div>
      ) : (
        <div className="mt-10 grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <section className="quadro !p-0" aria-label="Calendário do mês">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 md:px-6">
              <h2 className="font-head text-2xl" aria-live="polite">
                {modo === "mes" ? tituloMes : tituloSemana}
              </h2>
              <div className="flex items-center gap-2">
                <div className="mr-1 flex rounded-full border border-line p-0.5 text-sm">
                  <button
                    type="button"
                    onClick={() => setModo("mes")}
                    className={`rounded-full px-3 py-1.5 ${modo === "mes" ? "bg-ink text-bg" : "text-muted hover:text-ink"}`}
                  >
                    Mês
                  </button>
                  <button
                    type="button"
                    onClick={() => setModo("semana")}
                    className={`rounded-full px-3 py-1.5 ${modo === "semana" ? "bg-ink text-bg" : "text-muted hover:text-ink"}`}
                  >
                    Semana
                  </button>
                </div>
                <button type="button" className="botao claro !px-4" onClick={() => navegar(-1)} aria-label={modo === "mes" ? "Mês anterior" : "Semana anterior"}>
                  ←
                </button>
                <button type="button" className="botao claro" onClick={irParaHoje}>
                  Hoje
                </button>
                <button type="button" className="botao claro !px-4" onClick={() => navegar(1)} aria-label={modo === "mes" ? "Próximo mês" : "Próxima semana"}>
                  →
                </button>
              </div>
            </div>

            {/* Visão por semana: 7 colunas, igual ao Google */}
            {modo === "semana" && (
              <div className="border-t border-line">
                <div className="hidden grid-cols-7 border-b border-line text-center text-xs uppercase tracking-[0.14em] text-muted sm:grid">
                  {diasSemana.map((c) => (
                    <div key={c.chave} className={`py-2.5 ${c.chave === hoje ? "text-ink" : ""}`}>
                      {SEMANA[c.data.getDay()]} {c.data.getDate()}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-7">
                  {diasSemana.map((c, i) => {
                    const doDia = porDia.get(c.chave) ?? [];
                    const ehHoje = c.chave === hoje;
                    return (
                      <div
                        key={c.chave}
                        className={`group relative min-h-[120px] border-line p-2 sm:min-h-[420px] ${i % 7 !== 6 ? "sm:border-r" : ""} border-b`}
                      >
                        <div className="mb-2 flex items-center justify-between sm:hidden">
                          <span className={`text-sm font-medium ${ehHoje ? "text-ink" : "text-muted"}`}>
                            {diaPorExtenso(c.data)}
                          </span>
                          {ehHoje && <span className="etiqueta alerta">Hoje</span>}
                        </div>
                        <div className="hidden sm:mb-1 sm:block">
                          <span
                            className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-sm ${
                              ehHoje ? "bg-ink font-medium text-bg" : "text-faint"
                            }`}
                          >
                            {c.data.getDate()}
                          </span>
                        </div>
                        <div className="flex flex-col gap-1">
                          {doDia.length === 0 ? (
                            <button
                              type="button"
                              onClick={() => abrir(fichaNova(c.chave))}
                              className="rounded-lg py-1 text-left text-xs text-faint opacity-0 transition hover:text-ink focus:opacity-100 group-hover:opacity-100"
                            >
                              + compromisso
                            </button>
                          ) : (
                            doDia.map((e) => blocoEvento(e))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {modo === "mes" && (
            <>
            {/* Telas largas: grade do mês */}
            <div className="hidden border-t border-line md:block">
              <div className="grid grid-cols-7 border-b border-line text-center text-xs uppercase tracking-[0.14em] text-muted">
                {SEMANA.map((d) => (
                  <div key={d} className="py-2.5">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {celulas.map((c, i) => {
                  const doDia = porDia.get(c.chave) ?? [];
                  const ehHoje = c.chave === hoje;
                  return (
                    <div
                      key={c.chave}
                      className={`group relative min-h-[112px] border-line p-1.5 ${i % 7 !== 6 ? "border-r" : ""} ${
                        i < celulas.length - 7 ? "border-b" : ""
                      } ${c.doMes ? "" : "bg-panel-2/50"}`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-sm ${
                            ehHoje ? "bg-ink font-medium text-bg" : c.doMes ? "text-ink" : "text-faint"
                          }`}
                          aria-current={ehHoje ? "date" : undefined}
                        >
                          {c.data.getDate()}
                        </span>
                        <button
                          type="button"
                          onClick={() => abrir(fichaNova(c.chave))}
                          aria-label={`Novo compromisso em ${diaPorExtenso(c.data)}`}
                          title="Novo compromisso neste dia"
                          className="flex h-7 w-7 items-center justify-center rounded-full text-muted opacity-0 transition hover:bg-panel-2 hover:text-ink focus:opacity-100 group-hover:opacity-100"
                        >
                          +
                        </button>
                      </div>
                      <div className="mt-1 flex flex-col gap-1">
                        {doDia.slice(0, 3).map((e) => blocoEvento(e))}
                        {doDia.length > 3 && (
                          <button type="button" onClick={() => abrir(fichaDe(doDia[3]))} className="px-2 text-left text-xs text-muted hover:text-ink">
                            mais {doDia.length - 3}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Celular: lista por dia */}
            <div className="border-t border-line px-5 py-2 md:hidden">
              {diasDoMesComEventos.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted">Nenhum compromisso neste mês.</p>
              ) : (
                diasDoMesComEventos.map((c) => (
                  <div key={c.chave} className="border-b border-line py-3 last:border-b-0">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      {diaPorExtenso(c.data)}
                      {c.chave === hoje && <span className="etiqueta alerta">Hoje</span>}
                    </div>
                    <ul className="divide-y divide-line">{(porDia.get(c.chave) ?? []).map((e) => linha(e, false))}</ul>
                  </div>
                ))
              )}
            </div>
            </>
            )}
          </section>

          <div className="flex flex-col gap-6">
            <section className="quadro">
              <h2 className="font-head text-2xl">Próximos</h2>
              {proximos.length === 0 ? (
                <p className="mt-3 text-sm text-muted">Nada marcado daqui para a frente.</p>
              ) : (
                <ul className="mt-2 divide-y divide-line">{proximos.map((e) => linha(e, true))}</ul>
              )}
            </section>

            {pendentes.length > 0 && (
              <section className="quadro">
                <h2 className="font-head text-2xl">Já passaram</h2>
                <p className="mt-1 text-sm text-muted">Compromissos antigos que ainda estão como marcados.</p>
                <ul className="mt-2 divide-y divide-line">{pendentes.map((e) => linha(e, true))}</ul>
              </section>
            )}
          </div>
        </div>
      )}

      {ficha && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-6"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setFicha(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={ficha.id ? "Compromisso" : "Novo compromisso"}
            className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-panel p-6 sm:max-w-xl sm:rounded-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="flex flex-wrap items-center gap-2 font-head text-2xl">
                  {ficha.id ? "Compromisso" : "Novo compromisso"}
                  {ehGoogle && (
                    <span className="rounded-full bg-panel-2 px-2.5 py-1 text-xs font-normal text-muted">Google Agenda</span>
                  )}
                </h2>
                {eventoDaFicha && <p className="mt-1 text-sm text-muted">{quando(eventoDaFicha)}</p>}
              </div>
              <button type="button" onClick={() => setFicha(null)} className="botao claro !px-4" aria-label="Fechar">
                Fechar
              </button>
            </div>

            {eventoDaFicha && ehGoogle && (
              <div className="mt-5">
                <dl className="grid gap-4 border-b border-line pb-5">
                  {eventoDaFicha.local && (
                    <div>
                      <dt className="rotulo">Local</dt>
                      <dd className="mt-1 whitespace-pre-wrap text-ink">{eventoDaFicha.local}</dd>
                    </div>
                  )}
                  {eventoDaFicha.notas && (
                    <div>
                      <dt className="rotulo">Descrição</dt>
                      <dd className="mt-1 whitespace-pre-wrap text-ink">{eventoDaFicha.notas}</dd>
                    </div>
                  )}
                  {!eventoDaFicha.local && !eventoDaFicha.notas && (
                    <p className="text-sm text-muted">Sem local ou descrição neste compromisso.</p>
                  )}
                </dl>
                <div className="mt-5 flex flex-wrap gap-2">
                  {eventoDaFicha.html_link && (
                    <a href={eventoDaFicha.html_link} target="_blank" rel="noreferrer" className="botao">
                      Abrir no Google Agenda
                    </a>
                  )}
                  <button type="button" className="botao claro" onClick={() => baixarIcs(eventoDaFicha, estudioNome)}>
                    Adicionar ao meu calendário
                  </button>
                </div>
                <p className="mt-4 text-xs text-muted">
                  Este compromisso vem do seu Google Agenda e é atualizado automaticamente. Para alterar ou apagar, edite no
                  Google.
                </p>
              </div>
            )}

            {eventoDaFicha && !ehGoogle && (
              <div className="mt-5 flex flex-wrap gap-2 border-b border-line pb-5">
                <a href={linkWhats(eventoDaFicha.cliente_whatsapp, mensagemLembrete(eventoDaFicha, estudioNome))} target="_blank" rel="noreferrer" className="botao">
                  Lembrar cliente no WhatsApp
                </a>
                <button type="button" className="botao claro" onClick={() => baixarIcs(eventoDaFicha, estudioNome)}>
                  Adicionar ao meu calendário
                </button>
                {eventoDaFicha.status !== "feito" && (
                  <button type="button" className="botao claro" onClick={() => mudarStatus(eventoDaFicha.id, "feito")}>
                    Marcar como feito
                  </button>
                )}
                {eventoDaFicha.status !== "cancelado" && (
                  <button type="button" className="botao claro" onClick={() => mudarStatus(eventoDaFicha.id, "cancelado")}>
                    Cancelar compromisso
                  </button>
                )}
                {eventoDaFicha.status !== "marcado" && (
                  <button type="button" className="botao claro" onClick={() => mudarStatus(eventoDaFicha.id, "marcado")}>
                    Voltar para marcado
                  </button>
                )}
                {eventoDaFicha.project_id && nomeProjeto(eventoDaFicha.project_id) && (
                  <Link href={`/app/projeto/${eventoDaFicha.project_id}`} className="botao claro">
                    Abrir a galeria
                  </Link>
                )}
                {!eventoDaFicha.cliente_whatsapp && (
                  <p className="w-full text-xs text-muted">
                    Sem o WhatsApp do cliente, o lembrete abre para você escolher para quem mandar.
                  </p>
                )}
              </div>
            )}

            {!ehGoogle && (
            <form onSubmit={salvar} className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="rotulo" htmlFor="ev-titulo">O que é</label>
                <input id="ev-titulo" className="campo" value={ficha.titulo} onChange={(e) => mudar("titulo", e.target.value)} placeholder="Ensaio, casamento, reunião…" maxLength={160} required autoFocus={!ficha.id} />
              </div>
              <div className="sm:col-span-2">
                <label className="rotulo" htmlFor="ev-data">Dia</label>
                <input id="ev-data" type="date" className="campo" value={ficha.data} onChange={(e) => mudar("data", e.target.value)} required />
              </div>
              <div>
                <label className="rotulo" htmlFor="ev-hora">Começa às</label>
                <input id="ev-hora" type="time" className="campo" value={ficha.hora} onChange={(e) => mudar("hora", e.target.value)} required />
              </div>
              <div>
                <label className="rotulo" htmlFor="ev-fim">Termina às (opcional)</label>
                <input id="ev-fim" type="time" className="campo" value={ficha.horaFim} onChange={(e) => mudar("horaFim", e.target.value)} />
              </div>
              <div>
                <label className="rotulo" htmlFor="ev-cliente">Cliente</label>
                <input id="ev-cliente" className="campo" value={ficha.cliente_nome} onChange={(e) => mudar("cliente_nome", e.target.value)} maxLength={120} />
              </div>
              <div>
                <label className="rotulo" htmlFor="ev-whats">WhatsApp do cliente</label>
                <input id="ev-whats" type="tel" inputMode="tel" className="campo" value={ficha.cliente_whatsapp} onChange={(e) => mudar("cliente_whatsapp", e.target.value)} placeholder="(11) 91234-5678" maxLength={30} />
              </div>
              <div className="sm:col-span-2">
                <label className="rotulo" htmlFor="ev-local">Local</label>
                <input id="ev-local" className="campo" value={ficha.local} onChange={(e) => mudar("local", e.target.value)} maxLength={200} />
              </div>
              <div>
                <label className="rotulo" htmlFor="ev-valor">Valor combinado (R$)</label>
                <input id="ev-valor" inputMode="decimal" className="campo" value={ficha.valor} onChange={(e) => mudar("valor", e.target.value)} placeholder="0,00" />
              </div>
              <div>
                <label className="rotulo" htmlFor="ev-status">Situação</label>
                <select id="ev-status" className="campo" value={ficha.status} onChange={(e) => mudar("status", e.target.value)}>
                  {Object.entries(STATUS).map(([v, n]) => (
                    <option key={v} value={v}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="rotulo" htmlFor="ev-projeto">Galeria deste trabalho (opcional)</label>
                <select id="ev-projeto" className="campo" value={ficha.project_id} onChange={(e) => mudar("project_id", e.target.value)}>
                  <option value="">Nenhuma</option>
                  {ficha.project_id && !nomeProjeto(ficha.project_id) && <option value={ficha.project_id}>Galeria arquivada</option>}
                  {projetos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.titulo}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="rotulo" htmlFor="ev-notas">Anotações</label>
                <textarea id="ev-notas" className="campo" value={ficha.notas} onChange={(e) => mudar("notas", e.target.value)} maxLength={2000} />
              </div>

              {ficha.valor.trim() && (
                <p className="text-sm text-muted sm:col-span-2">Valor: {reais(paraCentavos(ficha.valor))}</p>
              )}
              {erro && (
                <p role="alert" className="text-sm text-[#b3261e] sm:col-span-2">
                  {erro}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
                <button type="submit" className="botao" disabled={salvando}>
                  {salvando ? "Salvando…" : ficha.id ? "Salvar alterações" : "Salvar compromisso"}
                </button>
                {ficha.id && (
                  <button type="button" className="botao perigo" onClick={() => apagar(ficha.id!)}>
                    Apagar
                  </button>
                )}
              </div>
            </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
