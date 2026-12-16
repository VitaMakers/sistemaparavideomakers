"use client";

import type { Estilo } from "./tipos";

// Prévia ao vivo da galeria do cliente dentro do editor de design.
// É uma representação visual (não a galeria real), que reage aos ajustes.
export default function PreviaGaleria({
  estilo,
  capaUrl,
  titulo,
  cliente,
  estudio,
  thumbs,
}: {
  estilo: Estilo;
  capaUrl: string | null;
  titulo: string;
  cliente: string | null;
  estudio: string;
  thumbs: string[];
}) {
  const escuro = estilo.fundo === "escuro";
  const capa = estilo.capa ?? "cheia";
  const grade = estilo.grade ?? "mosaico";
  const tam = estilo.titulo_tam ?? "medio";
  const esp = estilo.espacamento ?? "medio";

  const fundo = escuro ? "#141311" : "#ffffff";
  const tinta = escuro ? "#f4f1ec" : "#1a1a1a";
  const suave = escuro ? "rgba(244,241,236,0.6)" : "rgba(26,26,26,0.55)";

  const tamTitulo = tam === "pequeno" ? 18 : tam === "grande" ? 34 : 25;
  const gap = esp === "pequeno" ? 3 : esp === "grande" ? 10 : 6;
  const colunas = grade === "compacta" ? 4 : grade === "quadrada" ? 3 : 3;
  const fotos = thumbs.slice(0, colunas * 2);

  const Titulo = (
    <div style={{ lineHeight: 1 }}>
      <div
        style={{
          fontFamily: "var(--font-head, Georgia, serif)",
          fontSize: tamTitulo,
          color: capa === "cheia" && capaUrl ? "#fff" : tinta,
          fontWeight: 500,
        }}
      >
        {titulo || "Título da galeria"}
      </div>
      {cliente && (
        <div
          style={{
            marginTop: 6,
            fontSize: 11,
            color: capa === "cheia" && capaUrl ? "rgba(255,255,255,0.85)" : suave,
          }}
        >
          {cliente}
        </div>
      )}
    </div>
  );

  const Olho = (
    <div
      style={{
        fontSize: 9,
        letterSpacing: "0.18em",
        textTransform: "uppercase",
        color: capa === "cheia" && capaUrl ? "rgba(255,255,255,0.8)" : suave,
      }}
    >
      {estudio}
    </div>
  );

  return (
    <div
      className="overflow-hidden rounded-2xl border border-line shadow-sm"
      style={{ background: fundo }}
      aria-label="Prévia da galeria"
    >
      {/* Barra de janela */}
      <div className="flex items-center gap-1.5 border-b border-line/60 px-3 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="h-2.5 w-2.5 rounded-full bg-line" />
        <span className="ml-2 text-[10px] text-faint">Prévia do cliente</span>
      </div>

      <div style={{ color: tinta }}>
        {/* Capa */}
        {capa === "cheia" && capaUrl ? (
          <div className="relative h-44 w-full overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={capaUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div
              className="absolute inset-0"
              style={{ background: "linear-gradient(to top, rgba(0,0,0,0.65), rgba(0,0,0,0.05))" }}
            />
            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-4">
              {Olho}
              {Titulo}
            </div>
          </div>
        ) : capa === "lado" && capaUrl ? (
          <div className="grid grid-cols-2">
            <div className="flex flex-col justify-center gap-2 p-4">
              {Olho}
              {Titulo}
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={capaUrl} alt="" className="h-40 w-full object-cover" />
          </div>
        ) : capa === "classica" && capaUrl ? (
          <div className="flex flex-col items-center gap-2 px-4 pb-2 pt-5 text-center">
            {Olho}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={capaUrl} alt="" className="max-h-32 w-auto max-w-[80%] rounded-lg object-contain" />
            <div className="mt-1">{Titulo}</div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 pb-3 pt-7 text-center">
            {Olho}
            {Titulo}
          </div>
        )}

        {/* Barra de ações falsa */}
        <div className="flex items-center justify-center gap-3 px-4 py-3">
          {["Favoritos", "Compartilhar", "Baixar"].map((a) => (
            <span
              key={a}
              className="rounded-full px-2.5 py-1 text-[9px]"
              style={{ border: `1px solid ${suave}`, color: suave }}
            >
              {a}
            </span>
          ))}
        </div>

        {/* Grade */}
        <div className="px-3 pb-4">
          {fotos.length ? (
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${colunas}, 1fr)`, gap }}>
              {fotos.map((t, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={t}
                  alt=""
                  className="w-full rounded-md object-cover"
                  style={{ aspectRatio: grade === "quadrada" ? "1 / 1" : i % 3 === 0 ? "3 / 4" : "4 / 3" }}
                />
              ))}
            </div>
          ) : (
            <div
              className="rounded-lg py-8 text-center text-[11px]"
              style={{ color: suave, border: `1px dashed ${suave}` }}
            >
              As fotos enviadas aparecem aqui.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
