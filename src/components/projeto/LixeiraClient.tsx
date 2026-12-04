"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import { createClient } from "@/lib/supabase/client";
import { dataCurta, tamanho } from "@/lib/formato";
import { apagarMidiasDeVez } from "./apagar";
import { miniatura, type Midia } from "./tipos";

export default function LixeiraClient({
  tenantId,
  midias,
  titulos,
}: {
  tenantId: string;
  midias: Midia[];
  titulos: Record<string, string>;
}) {
  const router = useRouter();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; erro?: boolean } | null>(null);

  useEffect(() => {
    setSel((s) => {
      const ids = new Set(midias.map((m) => m.id));
      const novo = new Set([...s].filter((id) => ids.has(id)));
      return novo.size === s.size ? s : novo;
    });
  }, [midias]);

  const grupos = useMemo(() => {
    const mapa = new Map<string, Midia[]>();
    for (const m of midias) mapa.set(m.project_id, [...(mapa.get(m.project_id) ?? []), m]);
    return [...mapa.entries()];
  }, [midias]);

  const total = midias.reduce((n, m) => n + (m.tamanho_bytes ?? 0), 0);

  function alternar(id: string) {
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function alternarGrupo(itens: Midia[]) {
    setSel((s) => {
      const n = new Set(s);
      const todos = itens.every((m) => n.has(m.id));
      for (const m of itens) {
        if (todos) n.delete(m.id);
        else n.add(m.id);
      }
      return n;
    });
  }

  async function restaurar(itens: Midia[]) {
    if (!itens.length) return;
    setOcupado(true);
    setAviso(null);
    const supabase = createClient();
    let falhou = false;
    for (let i = 0; i < itens.length; i += 100) {
      const { error } = await supabase
        .from("assets")
        .update({ excluido_em: null })
        .in(
          "id",
          itens.slice(i, i + 100).map((m) => m.id),
        );
      if (error) falhou = true;
    }
    setOcupado(false);
    setAviso(
      falhou
        ? { texto: "Não foi possível restaurar tudo. Tente de novo.", erro: true }
        : {
            texto:
              itens.length === 1
                ? "1 item voltou para a galeria."
                : `${itens.length} itens voltaram para as galerias.`,
          },
    );
    router.refresh();
  }

  async function apagar(itens: Midia[], pergunta: string) {
    if (!itens.length || !window.confirm(pergunta)) return;
    setOcupado(true);
    setAviso(null);
    const falha = await apagarMidiasDeVez(createClient(), tenantId, itens);
    setOcupado(false);
    setAviso(
      falha
        ? { texto: "Não foi possível apagar tudo. Tente de novo.", erro: true }
        : { texto: itens.length === 1 ? "1 item apagado de vez." : `${itens.length} itens apagados de vez.` },
    );
    router.refresh();
  }

  const escolhidos = midias.filter((m) => sel.has(m.id));

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <Link href="/app/galerias" className="border-b border-ink pb-0.5 text-sm text-ink">
        Voltar para galerias
      </Link>
      <div className="mt-6">
        <PageHeader
          eyebrow="Galerias"
          titulo="Sua lixeira"
          acao={
            midias.length > 0 ? (
              <button
                type="button"
                className="botao perigo"
                disabled={ocupado}
                onClick={() =>
                  apagar(
                    midias,
                    `Esvaziar a lixeira? ${midias.length === 1 ? "1 item será apagado" : `${midias.length} itens serão apagados`} de vez. Isso não pode ser desfeito.`,
                  )
                }
              >
                Esvaziar lixeira
              </button>
            ) : undefined
          }
        />
      </div>

      {aviso && (
        <p
          className={`mt-5 text-sm ${aviso.erro ? "text-red-700" : "text-muted"}`}
          role={aviso.erro ? "alert" : "status"}
        >
          {aviso.texto}
        </p>
      )}

      {midias.length === 0 ? (
        <div className="mt-10 rounded-2xl bg-panel-2 px-6 py-20 text-center">
          <div className="font-head text-3xl md:text-4xl">
            A lixeira está <span className="fat">vazia.</span>
          </div>
          <p className="mx-auto mt-4 max-w-sm text-muted">
            Fotos e vídeos que você mandar para a lixeira dentro de uma galeria ficam aqui até você
            restaurar ou apagar de vez.
          </p>
          <Link href="/app/galerias" className="pilula mt-7">
            Ver galerias<i>↗</i>
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-6 text-sm text-muted">
            {midias.length === 1 ? "1 item" : `${midias.length} itens`} ocupando {tamanho(total)}. O
            espaço só é liberado quando você apaga de vez.
          </p>

          {grupos.map(([projectId, itens]) => {
            const todos = itens.every((m) => sel.has(m.id));
            return (
              <section key={projectId} className="mt-10">
                <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
                  <div>
                    <h2 className="font-head text-2xl">{titulos[projectId] ?? "Galeria"}</h2>
                    <div className="mt-1 text-sm text-muted">
                      {itens.length === 1 ? "1 item" : `${itens.length} itens`}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    <button
                      type="button"
                      className="border-b border-line pb-0.5 hover:border-ink"
                      onClick={() => alternarGrupo(itens)}
                    >
                      {todos ? "Desmarcar todas" : "Selecionar todas"}
                    </button>
                    <button
                      type="button"
                      className="border-b border-line pb-0.5 hover:border-ink"
                      disabled={ocupado}
                      onClick={() => restaurar(itens)}
                    >
                      Restaurar todas
                    </button>
                    <Link
                      href={`/app/projeto/${projectId}`}
                      className="border-b border-line pb-0.5 hover:border-ink"
                    >
                      Abrir galeria
                    </Link>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                  {itens.map((m) => {
                    const marcado = sel.has(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        aria-pressed={marcado}
                        onClick={() => alternar(m.id)}
                        className="min-w-0 text-left"
                      >
                        <div
                          className={`relative aspect-square overflow-hidden rounded-xl bg-panel-2 ${
                            marcado ? "ring-2 ring-ink ring-offset-2 ring-offset-bg" : ""
                          }`}
                        >
                          {m.tipo === "video" ? (
                            <video
                              src={miniatura(m)}
                              muted
                              playsInline
                              preload="metadata"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={miniatura(m)}
                              alt={m.nome_arquivo}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          )}
                          <span
                            aria-hidden
                            className={`absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border text-xs ${
                              marcado
                                ? "border-ink bg-ink text-bg"
                                : "border-white bg-black/25 text-transparent"
                            }`}
                          >
                            ✓
                          </span>
                        </div>
                        <div className="mt-1.5 truncate text-xs" title={m.nome_arquivo}>
                          {m.nome_arquivo}
                        </div>
                        <div className="text-xs text-muted">
                          Na lixeira desde {dataCurta(m.excluido_em)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </>
      )}

      {sel.size > 0 && (
        <div className="sticky bottom-3 z-20 mt-8 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-panel px-4 py-3 shadow-sm">
          <span className="mr-1 text-sm font-medium">
            {sel.size === 1 ? "1 selecionado" : `${sel.size} selecionados`}
          </span>
          <button type="button" className="botao" disabled={ocupado} onClick={() => restaurar(escolhidos)}>
            Restaurar
          </button>
          <button
            type="button"
            className="botao perigo"
            disabled={ocupado}
            onClick={() =>
              apagar(
                escolhidos,
                `Apagar de vez ${escolhidos.length === 1 ? "este item" : `estes ${escolhidos.length} itens`}? Isso não pode ser desfeito.`,
              )
            }
          >
            Apagar de vez
          </button>
          <button
            type="button"
            className="ml-auto border-b border-line pb-0.5 text-sm hover:border-ink"
            onClick={() => setSel(new Set())}
          >
            Limpar seleção
          </button>
        </div>
      )}
    </div>
  );
}
