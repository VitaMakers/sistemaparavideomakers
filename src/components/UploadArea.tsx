"use client";

import { useState } from "react";

export default function UploadArea() {
  const [over, setOver] = useState(false);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        // Upload real virá depois (storage R2 + barra de progresso).
      }}
      className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
        over ? "border-accent bg-accent-soft" : "border-line bg-panel-2"
      }`}
    >
      <div className="font-head text-lg font-semibold">Arraste fotos e vídeos aqui</div>
      <p className="mt-1 max-w-sm text-sm text-muted">
        Upload em massa, direto para o armazenamento. JPG, PNG, MP4 e MOV.
      </p>
      <button className="mt-4 rounded-xl border border-line bg-panel px-4 py-2 text-sm font-medium transition hover:border-accent">
        Escolher arquivos
      </button>
    </div>
  );
}
