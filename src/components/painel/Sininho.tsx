"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { TIPOS_AVISO, haQuanto, type Aviso, type TipoAviso } from "./avisos";

export default function Sininho({
  iniciais,
  naoLidasIniciais,
  tipos,
}: {
  iniciais: Aviso[];
  naoLidasIniciais: number;
  tipos: TipoAviso[];
}) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [avisos, setAvisos] = useState(iniciais);
  const [naoLidas, setNaoLidas] = useState(naoLidasIniciais);
  const caixa = useRef<HTMLDivElement>(null);
  const chaveTipos = tipos.join(",");

  // O servidor mandou dados novos (troca de página, router.refresh()).
  useEffect(() => {
    setAvisos(iniciais);
    setNaoLidas(naoLidasIniciais);
  }, [iniciais, naoLidasIniciais]);

  const recarregar = useCallback(async () => {
    const ligados = chaveTipos ? chaveTipos.split(",") : [];
    if (ligados.length === 0) {
      setAvisos([]);
      setNaoLidas(0);
      return;
    }
    const supabase = createClient();
    let lista = supabase
      .from("atividades")
      .select("id, tipo, texto, link, lida, criado_em")
      .order("criado_em", { ascending: false })
      .limit(20);
    let conta = supabase.from("atividades").select("id", { count: "exact", head: true }).eq("lida", false);
    if (ligados.length < TIPOS_AVISO.length) {
      lista = lista.in("tipo", ligados);
      conta = conta.in("tipo", ligados);
    }
    const [a, c] = await Promise.all([lista, conta]);
    if (a.error) return;
    setAvisos((a.data ?? []) as Aviso[]);
    setNaoLidas(c.count ?? 0);
  }, [chaveTipos]);

  // Atualiza quando a pessoa volta para a janela.
  useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState === "visible") recarregar();
    };
    window.addEventListener("focus", aoVoltar);
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      window.removeEventListener("focus", aoVoltar);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [recarregar]);

  // Fecha ao clicar fora ou apertar Esc.
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAberto(false);
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", tecla);
    };
  }, [aberto]);

  async function abrirAviso(a: Aviso) {
    setAberto(false);
    if (!a.lida) {
      setAvisos((l) => l.map((x) => (x.id === a.id ? { ...x, lida: true } : x)));
      setNaoLidas((n) => Math.max(0, n - 1));
      await createClient().from("atividades").update({ lida: true }).eq("id", a.id);
    }
    if (a.link && a.link.startsWith("/")) router.push(a.link);
    router.refresh();
  }

  async function marcarTodas() {
    setAvisos((l) => l.map((x) => ({ ...x, lida: true })));
    setNaoLidas(0);
    await createClient().from("atividades").update({ lida: true }).eq("lida", false);
    router.refresh();
  }

  return (
    <div ref={caixa} className="relative">
      <button
        type="button"
        onClick={() => {
          if (!aberto) recarregar();
          setAberto(!aberto);
        }}
        aria-haspopup="true"
        aria-expanded={aberto}
        aria-label={naoLidas > 0 ? `Avisos: ${naoLidas} não ${naoLidas === 1 ? "lido" : "lidos"}` : "Avisos"}
        title="Avisos"
        className="relative flex h-11 w-11 items-center justify-center rounded-full text-ink ring-1 ring-line transition hover:bg-panel-2"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" />
          <path d="M10 20a2.2 2.2 0 0 0 4 0" />
        </svg>
        {naoLidas > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[0.68rem] font-semibold leading-none text-white">
            {naoLidas > 99 ? "99+" : naoLidas}
          </span>
        )}
      </button>

      {aberto && (
        <div className="fixed inset-x-3 top-[4.5rem] z-40 overflow-hidden rounded-2xl border border-line bg-panel shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-[3.4rem] sm:w-[380px]">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <span className="font-head text-lg">Avisos</span>
            {naoLidas > 0 && (
              <button type="button" onClick={marcarTodas} className="text-sm text-accent hover:underline">
                Marcar todas como lidas
              </button>
            )}
          </div>
          {avisos.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">
              {tipos.length === 0
                ? "Os avisos estão desligados. Você pode ligar de novo em Ajustes."
                : "Nenhum aviso por enquanto. Favoritas, pedidos, avaliações e mensagens aparecem aqui."}
            </p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
              {avisos.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => abrirAviso(a)}
                    className="flex w-full items-start gap-3 px-5 py-3.5 text-left transition hover:bg-panel-2"
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-[7px] h-2 w-2 flex-none rounded-full ${a.lida ? "bg-transparent" : "bg-accent"}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm leading-snug ${a.lida ? "text-muted" : "font-medium text-ink"}`}>
                        {a.texto}
                        {!a.lida && <span className="sr-only"> (não lido)</span>}
                      </span>
                      <span className="mt-1 block text-xs text-faint">{haQuanto(a.criado_em)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
