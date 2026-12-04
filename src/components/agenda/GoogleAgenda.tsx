"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const MENSAGENS: Record<string, { texto: string; erro?: boolean }> = {
  conectado: { texto: "Google Agenda conectado. Seus compromissos já aparecem aqui e no Dashboard." },
  negado: { texto: "Você cancelou a conexão com o Google.", erro: true },
  falhou: { texto: "Não foi possível conectar ao Google. Tente de novo.", erro: true },
  estado_invalido: { texto: "A conexão expirou. Tente conectar de novo.", erro: true },
  sem_config: { texto: "A integração com o Google ainda não está configurada.", erro: true },
  sem_estudio: { texto: "Não encontramos seu estúdio. Entre de novo.", erro: true },
};

function desde(iso: string | null): string {
  if (!iso) return "ainda não sincronizado";
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "agora mesmo";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  return `há ${Math.floor(s / 86400)} d`;
}

export default function GoogleAgenda({
  configurado,
  conectado,
  email,
  ultimaSync,
  stale,
  mensagem,
}: {
  configurado: boolean;
  conectado: boolean;
  email: string | null;
  ultimaSync: string | null;
  stale: boolean;
  mensagem?: string;
}) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState<null | "sync" | "off">(null);
  const [aviso, setAviso] = useState<{ texto: string; erro?: boolean } | null>(mensagem ? MENSAGENS[mensagem] ?? null : null);
  const autoFeito = useRef(false);

  async function sincronizar(silencioso = false) {
    if (!silencioso) setOcupado("sync");
    try {
      const r = await fetch("/api/google/sync", { method: "POST" });
      const j = await r.json();
      if (!silencioso) {
        setAviso(r.ok ? { texto: `Agenda sincronizada: ${j.total ?? 0} compromissos do Google.` } : { texto: "Não foi possível sincronizar agora.", erro: true });
      }
      if (r.ok) router.refresh();
    } catch {
      if (!silencioso) setAviso({ texto: "Não foi possível sincronizar agora.", erro: true });
    } finally {
      if (!silencioso) setOcupado(null);
    }
  }

  // Sincroniza sozinho ao abrir, se a última foi há mais de 10 min.
  useEffect(() => {
    if (conectado && stale && !autoFeito.current) {
      autoFeito.current = true;
      sincronizar(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conectado, stale]);

  async function desconectar() {
    if (!window.confirm("Desconectar o Google Agenda? Os compromissos puxados do Google saem daqui (os seus, criados na Tona, ficam).")) return;
    setOcupado("off");
    try {
      await fetch("/api/google/disconnect", { method: "POST" });
      setAviso({ texto: "Google Agenda desconectado." });
      router.refresh();
    } finally {
      setOcupado(null);
    }
  }

  if (!configurado) {
    return aviso ? <Faixa aviso={aviso} /> : null;
  }

  return (
    <div className="dash mb-6">
      {aviso && <Faixa aviso={aviso} aoFechar={() => setAviso(null)} />}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-line bg-panel px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-panel-2 text-lg" aria-hidden>📅</span>
          <div className="min-w-0">
            <div className="text-sm font-medium">Google Agenda</div>
            {conectado ? (
              <div className="truncate text-xs text-muted">{email ?? "conectado"} · sincronizado {desde(ultimaSync)}</div>
            ) : (
              <div className="text-xs text-muted">Puxe seus compromissos do Google para o Dashboard e a Agenda.</div>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {conectado ? (
            <>
              <button type="button" className="rounded-full border border-line bg-bg px-4 py-2 text-xs hover:border-ink disabled:opacity-50" disabled={ocupado !== null} onClick={() => sincronizar(false)}>
                {ocupado === "sync" ? "Sincronizando…" : "Sincronizar agora"}
              </button>
              <button type="button" className="rounded-full px-4 py-2 text-xs text-[#a0453a] hover:underline disabled:opacity-50" disabled={ocupado !== null} onClick={desconectar}>
                {ocupado === "off" ? "Desconectando…" : "Desconectar"}
              </button>
            </>
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/api/google/connect" className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-xs text-bg">
                Conectar Google Agenda
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Faixa({ aviso, aoFechar }: { aviso: { texto: string; erro?: boolean }; aoFechar?: () => void }) {
  return (
    <div className={`mb-3 flex items-start justify-between gap-3 rounded-2xl px-4 py-3 text-sm ${aviso.erro ? "bg-[#f6e3df] text-[#a0453a]" : "bg-[#e3efe7] text-[#2f6a4f]"}`} role={aviso.erro ? "alert" : "status"}>
      <span>{aviso.texto}</span>
      {aoFechar && <button type="button" onClick={aoFechar} aria-label="Fechar" className="shrink-0 opacity-70 hover:opacity-100">×</button>}
    </div>
  );
}
