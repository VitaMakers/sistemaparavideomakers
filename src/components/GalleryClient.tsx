"use client";

import { useState } from "react";
import type { MockAsset, MockGallery } from "@/lib/mock";
import Lightbox from "./Lightbox";

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>
      <path
        d="M12 21s-7-4.5-9.5-8.5C.5 9 2 5.5 5.5 5.5c2 0 3.2 1.2 3.5 2 .3-.8 1.5-2 3.5-2C16 5.5 17.5 9 15.5 12.5 13 16.5 12 21 12 21z"
        fill={filled ? "var(--accent)" : "rgba(255,255,255,.25)"}
        stroke="#fff"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export default function GalleryClient({ gallery }: { gallery: MockGallery }) {
  const [selected, setSelected] = useState<Set<string>>(new Set(["a1", "a3", "a6"]));
  const [open, setOpen] = useState<MockAsset | null>(null);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="min-h-screen bg-bg">
      {/* Barra superior */}
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-panel-2/90 px-4 py-3 backdrop-blur">
        <span className="relative block h-5 w-5 flex-none rounded-full bg-accent">
          <span className="absolute inset-[6px] rounded-full bg-panel" />
        </span>
        <span className="font-head text-base font-semibold">Tona</span>
        <div className="flex-1" />
        <span className="rounded-lg border border-line bg-panel px-2.5 py-1.5 text-xs text-muted">
          {selected.size} selecionadas
        </span>
        <button className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white transition hover:opacity-90">
          Baixar
        </button>
      </header>

      {/* Cabeçalho da galeria */}
      <div className="mx-auto max-w-5xl px-4 pb-1 pt-7">
        <div className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-accent">
          Entrega · {gallery.data}
        </div>
        <h1 className="mt-1.5 font-head text-3xl font-normal tracking-tight sm:text-4xl">
          {gallery.titulo}
        </h1>
        <div className="mt-1.5 text-sm text-faint">
          {gallery.totalFotos} fotos · {gallery.totalVideos} vídeos · por {gallery.estudio}
        </div>
      </div>

      {/* Grade (contact sheet) */}
      <div className="mx-auto grid max-w-5xl grid-cols-2 gap-2.5 px-4 py-6 sm:grid-cols-3 md:grid-cols-4">
        {gallery.assets.map((a) => {
          const isSel = selected.has(a.id);
          return (
            <div
              key={a.id}
              onClick={() => setOpen(a)}
              className={`group relative aspect-square cursor-pointer overflow-hidden rounded-lg transition ${
                isSel ? "ring-2 ring-accent" : "ring-0"
              }`}
              style={{ background: a.grad }}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggle(a.id);
                }}
                className="absolute right-1.5 top-1.5 drop-shadow"
                aria-label={`Favoritar foto ${a.codigo}`}
                aria-pressed={isSel}
              >
                <Heart filled={isSel} />
              </button>
              {a.tipo === "video" && (
                <span className="absolute left-1.5 top-1.5 rounded bg-black/45 px-1 py-0.5 text-[0.55rem] font-medium text-white">
                  ▶ vídeo
                </span>
              )}
              <span className="absolute bottom-1.5 left-1.5 rounded bg-black/40 px-1.5 py-0.5 text-[0.55rem] font-medium text-white/90">
                {a.codigo}
              </span>
            </div>
          );
        })}
      </div>

      <footer className="mx-auto max-w-5xl px-4 pb-10 pt-2 text-center text-xs text-faint">
        Protegido por senha · imagens de exemplo
      </footer>

      <Lightbox
        asset={open}
        selected={open ? selected.has(open.id) : false}
        onToggle={() => open && toggle(open.id)}
        onClose={() => setOpen(null)}
      />
    </div>
  );
}
