"use client";

import { useState } from "react";

type AbaId = "galeria" | "favoritos" | "config" | "design";

const IconePasta = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </svg>
);
const IconeCoracao = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 1 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z" />
  </svg>
);
const IconeEngrenagem = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);
const IconeImagem = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <path d="M21 15l-5-5L5 21" />
  </svg>
);

export default function ProjetoAbas({
  favoritosCount,
  galeria,
  favoritos,
  config,
  design,
}: {
  favoritosCount: number;
  galeria: React.ReactNode;
  favoritos: React.ReactNode;
  config: React.ReactNode;
  design: React.ReactNode;
}) {
  const [aba, setAba] = useState<AbaId>("galeria");

  const abas: { id: AbaId; rotulo: string; icone: React.ReactNode }[] = [
    { id: "galeria", rotulo: "Galeria", icone: IconePasta },
    { id: "favoritos", rotulo: `Favoritos (${favoritosCount})`, icone: IconeCoracao },
    { id: "config", rotulo: "Configurações", icone: IconeEngrenagem },
    { id: "design", rotulo: "Design e capa", icone: IconeImagem },
  ];

  return (
    <>
      <nav className="mt-6 flex gap-6 overflow-x-auto border-b border-line" role="tablist">
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={aba === a.id}
            onClick={() => setAba(a.id)}
            className={`flex items-center gap-2 whitespace-nowrap border-b-2 pb-3 text-sm transition ${
              aba === a.id
                ? "border-ink font-medium text-ink"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {a.icone}
            {a.rotulo}
          </button>
        ))}
      </nav>

      <div className="mt-6">
        <div hidden={aba !== "galeria"}>{galeria}</div>
        <div hidden={aba !== "favoritos"}>{favoritos}</div>
        <div hidden={aba !== "config"}>{config}</div>
        <div hidden={aba !== "design"}>{design}</div>
      </div>
    </>
  );
}
