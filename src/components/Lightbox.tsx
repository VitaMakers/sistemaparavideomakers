"use client";

import { useEffect } from "react";
import type { MockAsset } from "@/lib/mock";

export default function Lightbox({
  asset,
  selected,
  onToggle,
  onClose,
}: {
  asset: MockAsset | null;
  selected: boolean;
  onToggle: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!asset) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-panel md:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mídia */}
        <div
          className="relative aspect-square w-full md:aspect-auto md:w-[60%]"
          style={{ background: asset.grad }}
        >
          <span className="absolute bottom-3 left-3 rounded bg-black/40 px-2 py-0.5 text-xs font-medium text-white/90">
            {asset.codigo}
          </span>
          {/* marca d'água de exemplo */}
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-2xl font-semibold tracking-widest text-white/20">
            TONA
          </span>
        </div>

        {/* Painel lateral */}
        <div className="flex w-full flex-col gap-4 p-5 md:w-[40%]">
          <div className="flex items-center justify-between">
            <div className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-accent">
              Foto {asset.codigo}
            </div>
            <button
              onClick={onClose}
              className="text-muted transition hover:text-ink"
              aria-label="Fechar"
            >
              ✕
            </button>
          </div>

          <button
            onClick={onToggle}
            className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
              selected
                ? "border-accent bg-accent-soft text-accent"
                : "border-line bg-panel text-ink hover:border-accent"
            }`}
          >
            {selected ? "♥ Selecionada" : "♡ Favoritar"}
          </button>

          <div>
            <label className="text-xs text-muted">Comentário para o fotógrafo</label>
            <textarea
              rows={3}
              placeholder="Ex: amei essa, dá pra clarear um pouco?"
              className="mt-1.5 w-full resize-none rounded-xl border border-line bg-panel-2 p-3 text-sm outline-none focus:border-accent"
            />
          </div>

          <div className="mt-auto rounded-xl border border-line bg-panel-2 p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-muted">Comprar em alta</span>
              <span className="font-head text-xl font-semibold">R$ 29</span>
            </div>
            <button className="mt-3 w-full rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90">
              Comprar no Pix
            </button>
            <p className="mt-2 text-center text-[0.7rem] text-faint">
              Sem marca d&apos;água, direto no seu e-mail
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
