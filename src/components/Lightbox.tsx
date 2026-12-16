"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { urlMidia } from "@/lib/midia";
import type { ItemGaleria } from "./GalleryClient";

// Visualização em tela cheia de uma foto ou vídeo da galeria.
export default function Lightbox({
  itens,
  indice,
  aoMudar,
  aoFechar,
  favoritos,
  aoFavoritar,
  podeBaixar,
  aoBaixar,
  marca,
  marcaLogo,
  rotuloFavorita,
  comentarios,
  aoComentar,
  permitirComentario = true,
}: {
  itens: ItemGaleria[];
  indice: number;
  aoMudar: (i: number) => void;
  aoFechar: () => void;
  favoritos: Set<string>;
  aoFavoritar: (id: string) => void;
  podeBaixar: boolean;
  aoBaixar: (item: ItemGaleria) => void;
  marca: string | null;
  marcaLogo: string | null;
  rotuloFavorita: [string, string];
  comentarios: Record<string, string>;
  aoComentar: (id: string, texto: string) => void;
  permitirComentario?: boolean;
}) {
  const item = itens[indice];
  const toque = useRef<number | null>(null);
  const [nota, setNota] = useState("");

  const ir = useCallback(
    (d: number) => aoMudar((indice + d + itens.length) % itens.length),
    [aoMudar, indice, itens.length],
  );

  useEffect(() => {
    setNota(comentarios[item?.id ?? ""] ?? "");
  }, [item?.id, comentarios]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "TEXTAREA") return;
      if (e.key === "Escape") aoFechar();
      if (e.key === "ArrowRight") ir(1);
      if (e.key === "ArrowLeft") ir(-1);
    };
    window.addEventListener("keydown", tecla);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", tecla);
      document.body.style.overflow = antes;
    };
  }, [aoFechar, ir]);

  if (!item) return null;
  const fav = favoritos.has(item.id);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.nome}
      className="fixed inset-0 z-50 flex flex-col bg-[#0d0c0b] text-white"
      onContextMenu={(e) => {
        if (!podeBaixar) e.preventDefault();
      }}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
        <span className="text-white/60">
          {indice + 1} de {itens.length}
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => aoFavoritar(item.id)}
            aria-pressed={fav}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              fav ? "bg-white text-black" : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            {fav ? rotuloFavorita[1] : rotuloFavorita[0]}
          </button>
          {podeBaixar && (
            <button
              onClick={() => aoBaixar(item)}
              className="rounded-full bg-white/10 px-4 py-2 text-sm font-medium hover:bg-white/20"
            >
              Baixar
            </button>
          )}
          <button
            onClick={aoFechar}
            aria-label="Fechar"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-lg hover:bg-white/20"
          >
            ×
          </button>
        </div>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16"
        onTouchStart={(e) => (toque.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (toque.current === null) return;
          const d = e.changedTouches[0].clientX - toque.current;
          toque.current = null;
          if (Math.abs(d) > 50) ir(d < 0 ? 1 : -1);
        }}
      >
        {item.tipo === "video" ? (
          <video
            key={item.id}
            src={urlMidia(item.ver)}
            controls
            autoPlay
            playsInline
            controlsList={podeBaixar ? undefined : "nodownload"}
            className="max-h-full max-w-full rounded-lg"
          />
        ) : (
          <div className="relative flex max-h-full max-w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={item.id}
              src={urlMidia(item.ver)}
              alt={item.nome}
              draggable={false}
              className="max-h-[calc(100vh-170px)] max-w-full select-none rounded-lg object-contain"
            />
            {(marca || marcaLogo) && (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden p-8"
              >
                {marcaLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={marcaLogo}
                    alt=""
                    draggable={false}
                    className="max-h-[55%] max-w-[70%] -rotate-[18deg] select-none object-contain opacity-35"
                  />
                ) : (
                  <span className="fat -rotate-[18deg] whitespace-nowrap text-[clamp(28px,7vw,90px)] text-white/30 mix-blend-overlay">
                    {marca}
                  </span>
                )}
              </span>
            )}
          </div>
        )}

        {itens.length > 1 && (
          <>
            <button
              onClick={() => ir(-1)}
              aria-label="Anterior"
              className="absolute left-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-xl hover:bg-white/20 sm:flex"
            >
              ‹
            </button>
            <button
              onClick={() => ir(1)}
              aria-label="Próxima"
              className="absolute right-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-xl hover:bg-white/20 sm:flex"
            >
              ›
            </button>
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-white/60">
        <span className="min-w-0 truncate">{item.nome}</span>
        {fav && permitirComentario && (
          <form
            className="flex w-full gap-2 sm:w-auto"
            onSubmit={(e) => {
              e.preventDefault();
              aoComentar(item.id, nota);
            }}
          >
            <input
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              maxLength={500}
              placeholder="Recado sobre esta foto (opcional)"
              className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-2 text-sm text-white outline-none placeholder:text-white/40 sm:w-72"
            />
            <button className="rounded-full bg-white/10 px-4 py-2 text-white hover:bg-white/20">
              {(comentarios[item.id] ?? "") === nota && nota ? "Salvo" : "Salvar"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
