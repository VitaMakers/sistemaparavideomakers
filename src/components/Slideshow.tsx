"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { urlMidia } from "@/lib/midia";
import type { ItemGaleria } from "./GalleryClient";

const DURACAO = 5000; // tempo de cada foto, em ms

// Apresentação em tela cheia das fotos da galeria: transição suave com leve
// aproximação (efeito "Ken Burns"), avanço automático e música opcional.
export default function Slideshow({
  itens,
  indiceInicial = 0,
  aoFechar,
  musica,
}: {
  itens: ItemGaleria[];
  indiceInicial?: number;
  aoFechar: () => void;
  musica?: string | null;
}) {
  // Só fotos: vídeo não entra na apresentação automática.
  const fotos = itens.filter((i) => i.tipo === "image");
  const [indice, setIndice] = useState(() => {
    const base = itens[indiceInicial];
    const i = base ? fotos.findIndex((f) => f.id === base.id) : 0;
    return i < 0 ? 0 : i;
  });
  const [tocando, setTocando] = useState(true);
  const [mudo, setMudo] = useState(false);
  const [controles, setControles] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const escondeRef = useRef<number | null>(null);

  const total = fotos.length;
  const ir = useCallback(
    (d: number) => setIndice((n) => (n + d + total) % total),
    [total],
  );

  // Avanço automático enquanto estiver tocando.
  useEffect(() => {
    if (!tocando || total <= 1) return;
    const t = window.setTimeout(() => ir(1), DURACAO);
    return () => window.clearTimeout(t);
  }, [indice, tocando, ir, total]);

  // Teclado: Esc fecha, espaço pausa, setas navegam.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") aoFechar();
      else if (e.key === " ") {
        e.preventDefault();
        setTocando((v) => !v);
      } else if (e.key === "ArrowRight") ir(1);
      else if (e.key === "ArrowLeft") ir(-1);
    };
    window.addEventListener("keydown", tecla);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", tecla);
      document.body.style.overflow = antes;
    };
  }, [aoFechar, ir]);

  // Música: segue o estado de tocar/pausar e o mudo.
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.muted = mudo;
    if (tocando) a.play().catch(() => {});
    else a.pause();
  }, [tocando, mudo]);

  // Esconde os controles depois de um tempo parado.
  const acordar = useCallback(() => {
    setControles(true);
    if (escondeRef.current) window.clearTimeout(escondeRef.current);
    escondeRef.current = window.setTimeout(() => setControles(false), 2800);
  }, []);
  useEffect(() => {
    acordar();
    return () => {
      if (escondeRef.current) window.clearTimeout(escondeRef.current);
    };
  }, [acordar]);

  if (total === 0) return null;
  const atual = fotos[indice];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Apresentação"
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-black"
      onMouseMove={acordar}
      onClick={acordar}
    >
      <style>{`
        @keyframes tona-kenburns { from { transform: scale(1); } to { transform: scale(1.07); } }
        @keyframes tona-surge { from { opacity: 0; } to { opacity: 1; } }
        @keyframes tona-barra { from { width: 0%; } to { width: 100%; } }
      `}</style>

      {/* Foto atual: surge suave + leve aproximação */}
      <div key={atual.id} className="absolute inset-0 flex items-center justify-center" style={{ animation: "tona-surge 900ms ease" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={urlMidia(atual.ver)}
          alt={atual.nome}
          draggable={false}
          className="max-h-full max-w-full select-none object-contain"
          style={{ animation: `tona-kenburns ${DURACAO + 900}ms ease-out forwards` }}
        />
      </div>

      {/* Música opcional (direitos por conta do estúdio) */}
      {musica && <audio ref={audioRef} src={musica} loop autoPlay />}

      {/* Barra de progresso do slide */}
      {tocando && total > 1 && (
        <div className="absolute inset-x-0 top-0 h-1 bg-white/10">
          <div
            key={indice}
            className="h-full bg-white/70"
            style={{ animation: `tona-barra ${DURACAO}ms linear forwards` }}
          />
        </div>
      )}

      {/* Controles */}
      <div
        className={`absolute inset-0 transition-opacity duration-300 ${controles ? "opacity-100" : "opacity-0"}`}
      >
        {/* Topo: contador + fechar */}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 bg-gradient-to-b from-black/50 to-transparent px-4 py-4 text-white">
          <span className="text-sm text-white/70 tabular-nums">
            {indice + 1} / {total}
          </span>
          <div className="flex items-center gap-2">
            {musica && (
              <button
                type="button"
                onClick={() => setMudo((v) => !v)}
                aria-label={mudo ? "Ligar música" : "Desligar música"}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-lg hover:bg-white/20"
              >
                {mudo ? "🔇" : "🔊"}
              </button>
            )}
            <button
              type="button"
              onClick={aoFechar}
              aria-label="Fechar apresentação"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-lg hover:bg-white/20"
            >
              ×
            </button>
          </div>
        </div>

        {/* Navegação lateral */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => ir(-1)}
              aria-label="Foto anterior"
              className="absolute left-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => ir(1)}
              aria-label="Próxima foto"
              className="absolute right-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20"
            >
              ›
            </button>
          </>
        )}

        {/* Base: play/pause */}
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-center bg-gradient-to-t from-black/50 to-transparent px-4 py-5">
          <button
            type="button"
            onClick={() => setTocando((v) => !v)}
            aria-label={tocando ? "Pausar" : "Reproduzir"}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-lg text-black hover:bg-white"
          >
            {tocando ? "⏸" : "▶"}
          </button>
        </div>
      </div>
    </div>
  );
}
