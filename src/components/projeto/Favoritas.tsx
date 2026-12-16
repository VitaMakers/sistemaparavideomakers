"use client";

import { useState } from "react";
import { dataHora, linkWhats } from "@/lib/formato";
import type { Escolha, Visitante } from "./tipos";

type Grupo = { chave: string; pessoa: Visitante | null; escolhas: Escolha[] };

// Nome sem a extensão: assim a busca também acha o arquivo original da câmera.
const semExtensao = (nome: string) => nome.replace(/\.[^.]+$/, "");

export default function Favoritas({
  titulo,
  tipoGaleria,
  visitantes,
  escolhas,
}: {
  titulo: string;
  tipoGaleria: string;
  visitantes: Visitante[];
  escolhas: Escolha[];
}) {
  const [copiado, setCopiado] = useState<string | null>(null);
  const [falha, setFalha] = useState<string | null>(null);

  const porVisitante = new Map<string, Escolha[]>();
  for (const e of escolhas) {
    const k = e.visitante ?? "";
    porVisitante.set(k, [...(porVisitante.get(k) ?? []), e]);
  }

  const grupos: Grupo[] = [];
  for (const v of visitantes) {
    const k = v.visitante ?? "";
    const es = porVisitante.get(k) ?? [];
    porVisitante.delete(k);
    // Quem só se identificou e não escolheu nada nem enviou não entra na lista.
    if (es.length || v.enviada_em) grupos.push({ chave: `v-${k}`, pessoa: v, escolhas: es });
  }
  for (const [k, es] of porVisitante) grupos.push({ chave: `s-${k}`, pessoa: null, escolhas: es });

  async function copiar(g: Grupo) {
    const nomes = g.escolhas.map((e) => semExtensao(e.nome_arquivo)).join(", ");
    try {
      await navigator.clipboard.writeText(nomes);
      setCopiado(g.chave);
      setFalha(null);
      setTimeout(() => setCopiado(null), 2000);
    } catch {
      setFalha("Não foi possível copiar. Tente de novo.");
    }
  }

  return (
    <section className="mt-14">
      <h2 className="font-head text-3xl">
        Favoritas dos <span className="fat">clientes.</span>
      </h2>

      {grupos.length === 0 ? (
        <p className="mt-3 max-w-xl text-sm text-muted">
          Ninguém marcou favoritas ainda. Quando o cliente escolher fotos na galeria, elas aparecem
          aqui.
          {tipoGaleria !== "selecao"
            ? " Para pedir uma escolha com limite de fotos, mude o tipo da galeria para seleção de favoritas nos ajustes abaixo."
            : ""}
        </p>
      ) : (
        <div className="mt-5 grid gap-5">
          {falha && (
            <p className="text-sm text-red-700" role="alert">
              {falha}
            </p>
          )}
          {grupos.map((g) => {
            const p = g.pessoa;
            const n = g.escolhas.length;
            return (
              <div key={g.chave} className="quadro">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="font-head text-xl">{p?.nome || "Visitante sem nome"}</div>
                    <div className="mt-1 break-words text-sm text-muted">
                      {[p?.email, p?.whatsapp].filter(Boolean).join(" · ") ||
                        "Não deixou contato"}
                    </div>
                    {p?.infos && (
                      <div className="mt-1 whitespace-pre-line break-words text-sm text-muted">
                        {p.infos}
                      </div>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="etiqueta">
                        {n} {n === 1 ? "foto escolhida" : "fotos escolhidas"}
                      </span>
                      {p?.enviada_em ? (
                        <span className="etiqueta ok">Enviou em {dataHora(p.enviada_em)}</span>
                      ) : (
                        <span className="etiqueta alerta">Ainda escolhendo</span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {n > 0 && (
                      <button type="button" className="botao" onClick={() => copiar(g)}>
                        {copiado === g.chave ? "Nomes copiados" : "Copiar nomes dos arquivos"}
                      </button>
                    )}
                    {p?.whatsapp && (
                      <a
                        className="botao claro"
                        target="_blank"
                        rel="noreferrer"
                        href={linkWhats(
                          p.whatsapp,
                          `Olá${p.nome ? `, ${p.nome}` : ""}! Vi as fotos que você escolheu na galeria "${titulo}".`,
                        )}
                      >
                        Chamar no WhatsApp
                      </a>
                    )}
                  </div>
                </div>

                {n > 0 && (
                  <>
                    <p className="mt-4 text-xs text-muted">
                      Os nomes são copiados separados por vírgula e sem a terminação do arquivo,
                      prontos para colar na busca do Lightroom.
                    </p>
                    <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                      {g.escolhas.map((e) => (
                        <li key={e.id} className="min-w-0">
                          <div className="aspect-square overflow-hidden rounded-xl bg-panel-2">
                            {e.video ? (
                              <video
                                src={e.mini}
                                muted
                                playsInline
                                preload="metadata"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={e.mini}
                                alt={e.nome_arquivo}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            )}
                          </div>
                          <div className="mt-1.5 truncate text-xs text-muted" title={e.nome_arquivo}>
                            {e.nome_arquivo}
                          </div>
                          {e.comentario && (
                            <div className="mt-1 break-words rounded-lg bg-panel-2 px-2 py-1.5 text-xs">
                              {e.comentario}
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
