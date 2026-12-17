"use client";

import { FONTES_GALERIA, type Estilo } from "./tipos";
import { dataCurta } from "@/lib/formato";

// Prévia ao vivo da galeria do cliente dentro do editor de design.
// É uma representação visual (não a galeria real), que reage aos ajustes:
// desktop + um celular flutuante mostrando a capa no mobile.
export default function PreviaGaleria({
  estilo,
  capaUrl,
  capaVideoUrl = null,
  capaVideoPoster = null,
  titulo,
  cliente,
  estudio,
  thumbs,
}: {
  estilo: Estilo;
  capaUrl: string | null;
  capaVideoUrl?: string | null;
  capaVideoPoster?: string | null;
  titulo: string;
  cliente: string | null;
  estudio: string;
  thumbs: string[];
}) {
  const ehVideo = estilo.capa_tipo === "video" && !!capaVideoUrl;
  const temCapa = ehVideo || !!capaUrl;
  const escuro = estilo.fundo === "escuro";
  const capa = estilo.capa ?? "cheia";
  const capaCel = estilo.capa_cel ?? (capa === "lado" ? "classica" : capa === "simples" ? "simples" : "cheia");
  const layoutPc =
    estilo.grade === "linhas" || estilo.grade === "grade" || estilo.grade === "cinema"
      ? estilo.grade
      : "colunas";
  const gradeCols = estilo.grade_cols;
  const densCel =
    estilo.grade_cel === "grande" ? "grande" : estilo.grade_cel === "contato" ? "contato" : "pequeno";
  const tituloPos = estilo.titulo_pos === "lateral" ? "lateral" : "centro";
  const capaTopo = estilo.capa_topo ?? (estilo.mostrar_nome_capa === false ? "nada" : "estudio");
  const topoEhData = capaTopo === "data";
  const topoTexto =
    capaTopo === "data" ? dataCurta(estilo.data_ensaio) || null : capaTopo === "estudio" ? estudio || null : null;
  const tam = estilo.titulo_tam ?? "medio";
  const esp = estilo.espacamento ?? "medio";
  const fonte = FONTES_GALERIA[estilo.fonte ?? "universal"];

  const fundo = escuro ? "#141311" : "#ffffff";
  const tinta = escuro ? "#f4f1ec" : "#1a1a1a";
  const suave = escuro ? "rgba(244,241,236,0.6)" : "rgba(26,26,26,0.55)";

  const tamTitulo = tam === "pequeno" ? 16 : tam === "grande" ? 30 : 22;
  const gap = esp === "pequeno" ? 3 : esp === "grande" ? 10 : 6;
  const fotos = thumbs.slice(0, 8);
  const aspectos = ["3 / 4", "4 / 3", "1 / 1", "4 / 3", "1 / 1", "3 / 4", "4 / 3", "1 / 1"];

  function Titulo({ sobreFoto, escala = 1 }: { sobreFoto: boolean; escala?: number }) {
    return (
      <div style={{ lineHeight: 1.05, fontFamily: fonte.css }}>
        <div
          style={{
            fontSize: tamTitulo * escala,
            color: sobreFoto ? "#fff" : tinta,
            fontWeight: 500,
            // Mesmo tracking do .font-head usado na galeria real.
            letterSpacing: "-0.045em",
            // A capa real é grande; fixa o tamanho óptico da Fraunces para a
            // prévia (pequena) mostrar a mesma forma das letras do site no ar.
            fontVariationSettings: '"opsz" 144',
          }}
        >
          {titulo || "Título da galeria"}
        </div>
        {cliente && (
          <div
            style={{
              marginTop: 5,
              fontSize: 10 * escala,
              color: sobreFoto ? "rgba(255,255,255,0.85)" : suave,
            }}
          >
            {cliente}
          </div>
        )}
      </div>
    );
  }

  function Olho({ sobreFoto, escala = 1 }: { sobreFoto: boolean; escala?: number }) {
    if (!topoTexto) return null;
    return (
      <div
        style={{
          fontFamily: fonte.css,
          fontSize: (topoEhData ? 9 : 8) * escala,
          letterSpacing: topoEhData ? "0.02em" : "0.18em",
          textTransform: topoEhData ? "none" : "uppercase",
          color: sobreFoto ? "rgba(255,255,255,0.85)" : suave,
        }}
      >
        {topoTexto}
      </div>
    );
  }

  // Mídia da capa: vídeo (roda sozinho) ou foto, sempre object-cover (se ajusta ao formato).
  function MidiaCapa({ className }: { className: string }) {
    if (ehVideo) {
      return (
        <video
          src={capaVideoUrl ?? undefined}
          poster={capaVideoPoster ?? undefined}
          autoPlay
          loop
          muted
          playsInline
          className={className}
        />
      );
    }
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={capaUrl ?? ""} alt="" className={className} />;
  }

  // Capa do celular (dentro do frame do telefone)
  function CapaCelular() {
    if (capaCel === "cheia" && temCapa) {
      return (
        <div className="relative h-full w-full overflow-hidden">
          <MidiaCapa className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.6), rgba(0,0,0,0.05))" }} />
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1.5 p-3">
            <Olho sobreFoto escala={0.85} />
            <Titulo sobreFoto escala={0.85} />
          </div>
        </div>
      );
    }
    if (capaCel === "classica" && temCapa) {
      return (
        <div className="flex h-full w-full flex-col" style={{ background: fundo }}>
          <MidiaCapa className="h-1/2 w-full object-cover" />
          <div className="flex flex-1 flex-col items-center justify-center gap-1.5 p-2 text-center">
            <Olho sobreFoto={false} escala={0.85} />
            <Titulo sobreFoto={false} escala={0.85} />
          </div>
        </div>
      );
    }
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 p-3 text-center" style={{ background: fundo }}>
        <Olho sobreFoto={false} escala={0.85} />
        <Titulo sobreFoto={false} escala={0.85} />
      </div>
    );
  }

  return (
    <div className="relative">
      {fonte.link && (
        // eslint-disable-next-line @next/next/no-page-custom-font
        <link rel="stylesheet" href={fonte.link} precedence="high" />
      )}

      {/* Janela do desktop */}
      <div
        className="overflow-hidden rounded-2xl border border-line shadow-sm"
        style={{ background: fundo }}
        aria-label="Prévia da galeria no computador"
      >
        <div className="flex items-center gap-1.5 border-b border-line/60 px-3 py-2">
          <span className="h-2.5 w-2.5 rounded-full bg-line" />
          <span className="h-2.5 w-2.5 rounded-full bg-line" />
          <span className="h-2.5 w-2.5 rounded-full bg-line" />
          <span className="ml-2 text-[10px] text-faint">Prévia do cliente</span>
        </div>

        <div style={{ color: tinta }}>
          {/* Capa (desktop) */}
          {capa === "cheia" && temCapa ? (
            <div className="relative h-56 w-full overflow-hidden">
              <MidiaCapa className="absolute inset-0 h-full w-full object-cover" />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    tituloPos === "centro"
                      ? "rgba(0,0,0,0.35)"
                      : "linear-gradient(to top, rgba(0,0,0,0.7), rgba(0,0,0,0.05) 40%, rgba(0,0,0,0.2))",
                }}
              />
              {/* Mesmo alinhamento da galeria real */}
              {tituloPos === "centro" ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
                  <Olho sobreFoto />
                  <Titulo sobreFoto />
                </div>
              ) : (
                <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-4">
                  <Olho sobreFoto />
                  <Titulo sobreFoto />
                </div>
              )}
            </div>
          ) : capa === "lado" && temCapa ? (
            <div className="grid grid-cols-2">
              <div className="flex flex-col justify-center gap-2 p-4">
                <Olho sobreFoto={false} />
                <Titulo sobreFoto={false} />
              </div>
              <MidiaCapa className="h-44 w-full object-cover" />
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 px-4 pb-3 pt-8 text-center">
              <Olho sobreFoto={false} />
              <Titulo sobreFoto={false} />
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

          {/* Grade — espelha a galeria real: colunas = masonry, linhas = fileiras de altura igual */}
          <div className="px-3 pb-4">
            {fotos.length ? (
              layoutPc === "linhas" ? (
                <div className="flex flex-wrap" style={{ gap }}>
                  {fotos.map((t, i) => {
                    const ar = aspectos[i % aspectos.length];
                    const [w, h] = ar.split(" / ").map(Number);
                    return (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={i}
                        src={t}
                        alt=""
                        className="rounded-md object-cover"
                        style={{ height: 70, flexGrow: w / h, flexBasis: (w / h) * 70, width: 0 }}
                      />
                    );
                  })}
                  <span aria-hidden style={{ flexGrow: 10, flexBasis: 0 }} />
                </div>
              ) : layoutPc === "cinema" ? (
                <div className="mx-auto flex flex-col" style={{ gap, maxWidth: 260 }}>
                  {fotos.slice(0, 3).map((t, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={i}
                      src={t}
                      alt=""
                      className="w-full rounded-md object-cover"
                      style={{ aspectRatio: i === 0 ? "16 / 10" : aspectos[i % aspectos.length] }}
                    />
                  ))}
                </div>
              ) : layoutPc === "grade" ? (
                <div
                  className="grid"
                  style={{ gridTemplateColumns: `repeat(${gradeCols ?? 3}, 1fr)`, gap }}
                >
                  {fotos.map((t, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={i}
                      src={t}
                      alt=""
                      className="w-full rounded-md object-cover"
                      style={{ aspectRatio: "1 / 1" }}
                    />
                  ))}
                </div>
              ) : (
                <div style={{ columnCount: gradeCols ?? 3, columnGap: gap }}>
                  {fotos.map((t, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={i}
                      src={t}
                      alt=""
                      className="w-full rounded-md object-cover"
                      style={{ marginBottom: gap, aspectRatio: aspectos[i % aspectos.length] }}
                    />
                  ))}
                </div>
              )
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

      {/* Celular flutuante */}
      <div className="pointer-events-none absolute -right-2 top-8 w-[30%] max-w-[150px] sm:-right-4">
        <div className="rounded-[1.4rem] border-[3px] border-[#1b1a18] bg-[#1b1a18] p-[2px] shadow-xl">
          <div className="aspect-[9/18] overflow-hidden rounded-[1.1rem]" style={{ background: fundo }}>
            <CapaCelular />
            {/* Grade no celular — reflete o Layout para celular (1 / 2 / 3 colunas) */}
            {fotos.length > 0 && (
              <div
                style={{
                  columnCount: densCel === "grande" ? 1 : densCel === "contato" ? 3 : 2,
                  columnGap: 3,
                  padding: 4,
                }}
              >
                {fotos.slice(0, densCel === "grande" ? 3 : densCel === "contato" ? 9 : 6).map((t, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={i}
                    src={t}
                    alt=""
                    className="w-full rounded object-cover"
                    style={{ marginBottom: 3, aspectRatio: aspectos[i % aspectos.length] }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
