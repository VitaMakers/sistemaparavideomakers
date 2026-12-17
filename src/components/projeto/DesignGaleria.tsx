"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { garantirGaleria } from "./galeria";
import { urlMidia } from "@/lib/midia";
import { dataCurta } from "@/lib/formato";
import {
  miniatura,
  FONTES_GALERIA,
  FONTES_ORDEM,
  type Estilo,
  type Galeria,
  type Midia,
} from "./tipos";
import PreviaGaleria from "./PreviaGaleria";

/* ---------- Peças de UI ---------- */

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-sm font-medium">{titulo}</div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function Cartao({
  selecionado,
  aoClicar,
  rotulo,
  children,
}: {
  selecionado: boolean;
  aoClicar: () => void;
  rotulo: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selecionado}
      onClick={aoClicar}
      className="group text-left"
    >
      <div
        className={`relative aspect-[4/3] overflow-hidden rounded-xl border-2 bg-panel-2 transition ${
          selecionado ? "border-ink" : "border-line group-hover:border-faint"
        }`}
      >
        {children}
        <span
          className={`absolute bottom-2 right-2 flex h-5 w-5 items-center justify-center rounded-full border text-[10px] ${
            selecionado ? "border-ink bg-ink text-bg" : "border-line bg-bg text-transparent"
          }`}
          aria-hidden="true"
        >
          ✓
        </span>
      </div>
      <div className={`mt-2 text-center text-sm ${selecionado ? "text-ink" : "text-muted"}`}>
        {rotulo}
      </div>
    </button>
  );
}

/* ---------- Mini-maquetes ---------- */

function MockDesktop({ tipo }: { tipo: "cheia" | "lado" | "simples" }) {
  const T = <span className="rounded-sm bg-current px-2 py-0.5 text-[6px] leading-none opacity-80" />;
  if (tipo === "cheia") {
    return (
      <div className="flex h-full w-full items-end bg-stone-400/70 p-2">
        <div className="text-white">{T}</div>
      </div>
    );
  }
  if (tipo === "lado") {
    return (
      <div className="grid h-full w-full grid-cols-2">
        <div className="flex items-center justify-center bg-bg text-ink/70">{T}</div>
        <div className="bg-stone-400/70" />
      </div>
    );
  }
  return (
    <div className="flex h-full w-full items-center justify-center bg-bg text-ink/70">{T}</div>
  );
}

function MockMobile({ tipo }: { tipo: "cheia" | "classica" | "simples" }) {
  const T = <span className="rounded-sm bg-current px-2 py-0.5 text-[6px] leading-none opacity-80" />;
  const chevron = <span className="mt-1 text-[7px] leading-none opacity-50">⌄</span>;
  if (tipo === "cheia") {
    return (
      <div className="mx-auto flex h-full w-[46%] flex-col items-center justify-center gap-1 bg-stone-400/70 text-white">
        {T}
        {chevron}
      </div>
    );
  }
  if (tipo === "classica") {
    return (
      <div className="mx-auto flex h-full w-[46%] flex-col bg-bg">
        <div className="h-1/2 w-full bg-stone-400/70" />
        <div className="flex flex-1 flex-col items-center justify-center gap-1 text-ink/70">
          {T}
          {chevron}
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto flex h-full w-[46%] flex-col items-center justify-center gap-1 bg-bg text-ink/70">
      {T}
      {chevron}
    </div>
  );
}

// Posição do título sobre a capa horizontal
function MockTituloPos({ tipo }: { tipo: "centro" | "lateral" }) {
  const T = <span className="rounded-sm bg-current px-2 py-0.5 text-[6px] leading-none opacity-90" />;
  return (
    <div
      className={`flex h-full w-full bg-stone-400/70 p-2 text-white ${
        tipo === "centro" ? "items-center justify-center" : "items-end justify-start"
      }`}
    >
      {T}
    </div>
  );
}

const bar = "rounded-[2px] bg-stone-400/60";

// Layout no computador
function MockColunas() {
  return (
    <div className="grid h-full w-full grid-cols-3 gap-1 p-2">
      {[["3/4", "1", "4/3"], ["1", "4/3", "3/4"], ["4/3", "3/4", "1"]].map((col, c) => (
        <div key={c} className="flex flex-col gap-1">
          {col.map((ar, i) => (
            <div key={i} className={bar} style={{ aspectRatio: ar }} />
          ))}
        </div>
      ))}
    </div>
  );
}
function MockLinhas() {
  return (
    <div className="flex h-full w-full flex-col gap-1 p-2">
      {[[2, 1, 1.4], [1.2, 1.8], [1, 1.3, 1.1, 1.5]].map((row, r) => (
        <div key={r} className="flex flex-1 gap-1">
          {row.map((g, i) => (
            <div key={i} className={bar} style={{ flexGrow: g, flexBasis: 0 }} />
          ))}
        </div>
      ))}
    </div>
  );
}
// Grade uniforme (quadrados iguais)
function MockGrade() {
  return (
    <div className="grid h-full w-full grid-cols-3 content-center gap-1 p-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className={`${bar} aspect-square`} />
      ))}
    </div>
  );
}
// Cinema (uma coluna grande)
function MockCinema() {
  return (
    <div className="mx-auto flex h-full w-[62%] flex-col justify-center gap-1 py-2">
      {["16/9", "16/10"].map((ar, i) => (
        <div key={i} className={bar} style={{ aspectRatio: ar }} />
      ))}
    </div>
  );
}
// Quantidade de colunas (2 / 3 / 4)
function MockNumCols({ n }: { n: number }) {
  return (
    <div className="grid h-full w-full content-center gap-1 p-2" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className={bar} style={{ aspectRatio: "1 / 2.4" }} />
      ))}
    </div>
  );
}

// Layout no celular (densidade)
function MockCelDens({ tipo }: { tipo: "pequeno" | "grande" | "contato" }) {
  return (
    <div className="mx-auto flex h-full w-[46%] flex-col gap-1 bg-bg p-1.5">
      {tipo === "grande" ? (
        <div className="flex flex-1 flex-col gap-1">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className={`${bar} flex-1`} />
          ))}
        </div>
      ) : (
        <div className={`grid flex-1 gap-1 ${tipo === "contato" ? "grid-cols-3" : "grid-cols-2"}`}>
          {Array.from({ length: tipo === "contato" ? 9 : 6 }).map((_, i) => (
            <div key={i} className={bar} />
          ))}
        </div>
      )}
    </div>
  );
}

// Exibição das pastas
function MockPastas({ tipo }: { tipo: "individual" | "sequencia" }) {
  if (tipo === "individual") {
    return (
      <div className="flex h-full w-full flex-col gap-2 p-3">
        <div className="flex gap-1.5">
          <div className="h-3 w-10 rounded-full bg-ink/70" />
          <div className="h-3 w-8 rounded-full bg-stone-400/50" />
          <div className="h-3 w-8 rounded-full bg-stone-400/50" />
        </div>
        <div className="grid flex-1 grid-cols-3 gap-1">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={bar} />
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="flex h-full w-full flex-col gap-2 p-3">
      {[0, 1].map((g) => (
        <div key={g} className="flex flex-1 flex-col gap-1">
          <div className="h-2 w-12 rounded-full bg-stone-500/60" />
          <div className="grid flex-1 grid-cols-3 gap-1">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className={bar} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
// Pastas em acordeão (seções que abrem/fecham)
function MockPastasAcordeao() {
  return (
    <div className="flex h-full w-full flex-col gap-1.5 p-3">
      {/* Seção aberta */}
      <div className="flex items-center justify-between">
        <div className="h-2 w-12 rounded-full bg-ink/70" />
        <div className="h-1.5 w-1.5 rotate-180 text-ink/70">⌄</div>
      </div>
      <div className="grid grid-cols-3 gap-1">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className={bar} style={{ aspectRatio: "1" }} />
        ))}
      </div>
      {/* Seções fechadas */}
      {[0, 1].map((g) => (
        <div key={g} className="mt-0.5 flex items-center justify-between">
          <div className="h-2 w-10 rounded-full bg-stone-400/60" />
          <div className="text-[8px] leading-none text-stone-400/80">⌄</div>
        </div>
      ))}
    </div>
  );
}
// Pastas como capas (cada pasta vira um cartão com nome)
function MockPastasCapa() {
  return (
    <div className="grid h-full w-full grid-cols-2 gap-1.5 p-2.5">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="relative overflow-hidden rounded bg-stone-400/70">
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent" />
          <div className="absolute bottom-1 left-1 h-1 w-7 rounded-full bg-white/85" />
        </div>
      ))}
    </div>
  );
}

/* ---------- Editor ---------- */

export default function DesignGaleria({
  tenantId,
  projectId,
  galeria,
  capa,
  estudio,
  titulo,
  cliente,
  thumbs,
  videos = [],
}: {
  tenantId: string;
  projectId: string;
  galeria: Galeria | null;
  capa: Midia | null;
  estudio: string;
  titulo: string;
  cliente: string | null;
  thumbs: string[];
  videos?: Midia[];
}) {
  const router = useRouter();
  const [estilo, setEstilo] = useState<Estilo>(() => galeria?.estilo ?? {});
  const [capaId, setCapaId] = useState<string | null>(galeria?.capa_asset_id ?? null);
  const [estado, setEstado] = useState<{ texto: string; erro?: boolean } | null>(null);

  const capaUrl = capa ? miniatura(capa) : thumbs[0] ?? null;

  // Capa em vídeo: escolhe um vídeo da própria galeria.
  const capaTipo = estilo.capa_tipo === "video" ? "video" : "imagem";
  const capaVideoId = estilo.capa_video_id ?? null;
  const videoSel = videos.find((v) => v.id === capaVideoId) ?? videos[0] ?? null;
  const capaVideoUrl = videoSel ? urlMidia(videoSel.chave_preview ?? videoSel.chave_original) : null;
  const capaVideoPoster = videoSel ? miniatura(videoSel) : null;

  const capaPc = estilo.capa === "lado" ? "lado" : estilo.capa === "simples" ? "simples" : "cheia";
  const capaCel = estilo.capa_cel ?? (capaPc === "lado" ? "classica" : capaPc === "simples" ? "simples" : "cheia");
  const fundo = estilo.fundo ?? "claro";
  const fonte = estilo.fonte ?? "universal";
  const tam = estilo.titulo_tam ?? "medio";
  const tituloPos = estilo.titulo_pos ?? "centro";
  const capaTopoSel = estilo.capa_topo ?? (estilo.mostrar_nome_capa === false ? "nada" : "estudio");
  const grade = estilo.grade ?? "colunas";
  // Nº de colunas (vale p/ Colunas e Grade). Padrão combina com a galeria publicada.
  const gradeCols = estilo.grade_cols ?? (grade === "grade" ? 3 : 4);
  const gradeCel = estilo.grade_cel ?? "pequeno";
  const pastasExib = estilo.exibir_pastas ?? "individual";
  const esp = estilo.espacamento ?? "medio";

  async function mudar(patch: Estilo) {
    const antes = estilo;
    const novo = { ...estilo, ...patch };
    setEstilo(novo);
    setEstado({ texto: "Salvando…" });
    const supabase = createClient();
    const g = await garantirGaleria(supabase, tenantId, projectId);
    const { error } = g
      ? await supabase.from("galleries").update({ estilo: novo }).eq("id", g.id)
      : { error: new Error("sem galeria") };
    if (error) {
      setEstilo(antes);
      setEstado({ texto: "Não foi possível salvar. Tente de novo.", erro: true });
      return;
    }
    setEstado({ texto: "Alterações salvas." });
    router.refresh();
  }

  async function tirarCapa() {
    setCapaId(null);
    setEstado({ texto: "Salvando…" });
    const supabase = createClient();
    const g = await garantirGaleria(supabase, tenantId, projectId);
    if (g) await supabase.from("galleries").update({ capa_asset_id: null }).eq("id", g.id);
    setEstado({ texto: "Alterações salvas." });
    router.refresh();
  }

  return (
    <section>
      {/* Carrega as fontes para as amostras renderizarem no tipo certo */}
      {FONTES_ORDEM.map((k) =>
        FONTES_GALERIA[k].link ? (
          // eslint-disable-next-line @next/next/no-page-custom-font
          <link key={k} rel="stylesheet" href={FONTES_GALERIA[k].link} precedence="high" />
        ) : null,
      )}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-head text-3xl">
            Design e <span className="fat">capa.</span>
          </h2>
          <p className="mt-1 text-sm text-muted">
            Personalize a capa e as configurações de design (cor de fundo, layout e outros elementos).
          </p>
        </div>
        <span
          className={`text-sm ${estado?.erro ? "text-red-700" : "text-muted"}`}
          role="status"
          aria-live="polite"
        >
          {estado?.texto ?? "Cada mudança é salva na hora."}
        </span>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_minmax(340px,480px)]">
        {/* Controles */}
        <div className="grid content-start gap-8">
          {/* Capa da galeria */}
          <Secao titulo="Capa da galeria">
            {/* Escolha do tipo de mídia da capa */}
            <div
              className="mb-4 inline-grid overflow-hidden rounded-full border border-line p-1"
              style={{ gridTemplateColumns: "1fr 1fr" }}
            >
              <button
                type="button"
                onClick={() => mudar({ capa_tipo: "imagem" })}
                className={`rounded-full px-5 py-1.5 text-sm transition ${
                  capaTipo === "imagem" ? "bg-ink text-bg" : "text-muted hover:text-ink"
                }`}
              >
                Imagem
              </button>
              <button
                type="button"
                onClick={() => mudar({ capa_tipo: "video", capa_video_id: capaVideoId ?? videos[0]?.id ?? null })}
                className={`rounded-full px-5 py-1.5 text-sm transition ${
                  capaTipo === "video" ? "bg-ink text-bg" : "text-muted hover:text-ink"
                }`}
              >
                Vídeo
              </button>
            </div>

            {capaTipo === "imagem" ? (
              <div className="flex gap-4">
                <div className="w-[120px] shrink-0">
                  <div className="aspect-[3/4] overflow-hidden rounded-xl bg-panel-2">
                    {capaUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={capaUrl} alt="Capa da galeria" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full items-center justify-center px-3 text-center text-xs text-faint">
                        Sem foto ainda
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-sm text-muted">
                  <p>
                    A capa usa a foto marcada na aba <strong className="text-ink">Galeria</strong>. Para
                    trocar, abra a Galeria, selecione uma foto e toque em “Usar como capa”.
                  </p>
                  {capaId ? (
                    <button
                      type="button"
                      className="mt-2 border-b border-line pb-0.5 text-ink hover:border-ink"
                      onClick={tirarCapa}
                    >
                      Voltar a usar a primeira foto
                    </button>
                  ) : (
                    <p className="mt-2 text-faint">No momento, usando a primeira foto da galeria.</p>
                  )}
                </div>
              </div>
            ) : videos.length > 0 ? (
              <div>
                <p className="mb-3 text-sm text-muted">
                  O vídeo roda sozinho, sem som, e se ajusta ao computador e ao celular.
                </p>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {videos.map((v) => {
                    const sel = (capaVideoId ?? videos[0]?.id) === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => mudar({ capa_tipo: "video", capa_video_id: v.id })}
                        className={`group relative aspect-[3/4] overflow-hidden rounded-xl border-2 bg-panel-2 ${
                          sel ? "border-ink" : "border-transparent hover:border-faint"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={miniatura(v)} alt={v.nome_arquivo} className="h-full w-full object-cover" />
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/55 pl-0.5 text-[11px] text-white">
                            ▶
                          </span>
                        </span>
                        {sel && (
                          <span className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[11px] text-bg">
                            ✓
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">
                Nenhum vídeo nesta galeria ainda. Envie um vídeo na aba{" "}
                <strong className="text-ink">Galeria</strong> para usar como capa.
              </div>
            )}
          </Secao>

          {/* Capa no computador */}
          <Secao titulo="Capa no computador">
            <div className="grid grid-cols-3 gap-3">
              <Cartao selecionado={capaPc === "cheia"} aoClicar={() => mudar({ capa: "cheia" })} rotulo="Horizontal">
                <MockDesktop tipo="cheia" />
              </Cartao>
              <Cartao selecionado={capaPc === "lado"} aoClicar={() => mudar({ capa: "lado" })} rotulo="Vertical">
                <MockDesktop tipo="lado" />
              </Cartao>
              <Cartao selecionado={capaPc === "simples"} aoClicar={() => mudar({ capa: "simples" })} rotulo="Sem foto">
                <MockDesktop tipo="simples" />
              </Cartao>
            </div>
          </Secao>

          {/* Capa no celular */}
          <Secao titulo="Capa no celular">
            <div className="grid grid-cols-3 gap-3">
              <Cartao selecionado={capaCel === "cheia"} aoClicar={() => mudar({ capa_cel: "cheia" })} rotulo="Horizontal">
                <MockMobile tipo="cheia" />
              </Cartao>
              <Cartao selecionado={capaCel === "classica"} aoClicar={() => mudar({ capa_cel: "classica" })} rotulo="Vertical">
                <MockMobile tipo="classica" />
              </Cartao>
              <Cartao selecionado={capaCel === "simples"} aoClicar={() => mudar({ capa_cel: "simples" })} rotulo="Sem foto">
                <MockMobile tipo="simples" />
              </Cartao>
            </div>
          </Secao>

          {/* Esquema de cores */}
          <Secao titulo="Esquema de cores">
            <div className="grid max-w-[320px] grid-cols-2 gap-3">
              <Cartao selecionado={fundo === "escuro"} aoClicar={() => mudar({ fundo: "escuro" })} rotulo="Escuro">
                <div className="flex h-full w-full items-center justify-center p-4">
                  <div className="h-full w-full rounded-lg bg-[#1b1a18]" />
                </div>
              </Cartao>
              <Cartao selecionado={fundo === "claro"} aoClicar={() => mudar({ fundo: "claro" })} rotulo="Claro">
                <div className="flex h-full w-full items-center justify-center p-4">
                  <div className="h-full w-full rounded-lg border border-line bg-white" />
                </div>
              </Cartao>
            </div>
          </Secao>

          {/* Fonte */}
          <Secao titulo="Fonte">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {FONTES_ORDEM.map((k) => {
                const f = FONTES_GALERIA[k];
                return (
                  <Cartao key={k} selecionado={fonte === k} aoClicar={() => mudar({ fonte: k })} rotulo={f.rotulo}>
                    <div
                      className="flex h-full w-full flex-col items-center justify-center bg-bg px-2 text-center leading-tight"
                      style={{ fontFamily: f.css }}
                    >
                      <span className="text-lg text-ink">{f.rotulo}</span>
                      <span className="text-[11px] text-muted">{f.amostra}</span>
                    </div>
                  </Cartao>
                );
              })}
            </div>
          </Secao>

          {/* Título da capa */}
          <Secao titulo="Título da capa">
            <div className="grid max-w-[420px] grid-cols-3 gap-3">
              {([
                ["pequeno", "Pequeno", "text-lg"],
                ["medio", "Médio", "text-2xl"],
                ["grande", "Grande", "text-4xl"],
              ] as const).map(([v, r, cls]) => (
                <Cartao key={v} selecionado={tam === v} aoClicar={() => mudar({ titulo_tam: v })} rotulo={r}>
                  <div className="flex h-full w-full items-center justify-center bg-bg">
                    <span className={`font-head ${cls} text-ink`}>ABC</span>
                  </div>
                </Cartao>
              ))}
            </div>
          </Secao>

          {/* Topo da capa — o que aparece acima do título */}
          <Secao titulo="Acima do título">
            <div className="grid max-w-[460px] grid-cols-3 gap-3">
              {([
                ["estudio", "Nome do estúdio", (estudio || "Estúdio").toUpperCase()],
                ["data", "Data do ensaio", estilo.data_ensaio ? dataCurta(estilo.data_ensaio) || "00/00/0000" : "00/00/0000"],
                ["nada", "Nada", "—"],
              ] as const).map(([v, r, amostra]) => (
                <Cartao key={v} selecionado={capaTopoSel === v} aoClicar={() => mudar({ capa_topo: v })} rotulo={r}>
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-bg px-2 text-center">
                    <span
                      className={`text-ink ${v === "estudio" ? "text-[9px] uppercase tracking-[0.2em]" : v === "data" ? "text-[11px]" : "text-lg text-faint"}`}
                    >
                      {amostra}
                    </span>
                    <span className="font-head text-sm text-ink">Título</span>
                  </div>
                </Cartao>
              ))}
            </div>
            {capaTopoSel === "data" && !estilo.data_ensaio && (
              <p className="mt-2 text-xs text-muted">
                Defina a <strong className="text-ink">Data do ensaio</strong> nas configurações da galeria para ela
                aparecer aqui.
              </p>
            )}
          </Secao>

          {/* Posição do título (capa horizontal) */}
          <Secao titulo="Posição do título">
            <div className="grid max-w-[320px] grid-cols-2 gap-3">
              <Cartao selecionado={tituloPos === "centro"} aoClicar={() => mudar({ titulo_pos: "centro" })} rotulo="Centro">
                <MockTituloPos tipo="centro" />
              </Cartao>
              <Cartao selecionado={tituloPos === "lateral"} aoClicar={() => mudar({ titulo_pos: "lateral" })} rotulo="Lateral">
                <MockTituloPos tipo="lateral" />
              </Cartao>
            </div>
            <p className="mt-2 text-xs text-muted">Vale para a capa horizontal (com foto de fundo).</p>
          </Secao>

          {/* Layout para computador */}
          <Secao titulo="Layout para computador">
            <div className="grid max-w-[460px] grid-cols-2 gap-3 sm:grid-cols-4">
              <Cartao selecionado={grade === "colunas"} aoClicar={() => mudar({ grade: "colunas" })} rotulo="Colunas">
                <MockColunas />
              </Cartao>
              <Cartao selecionado={grade === "linhas"} aoClicar={() => mudar({ grade: "linhas" })} rotulo="Linhas">
                <MockLinhas />
              </Cartao>
              <Cartao selecionado={grade === "grade"} aoClicar={() => mudar({ grade: "grade" })} rotulo="Grade">
                <MockGrade />
              </Cartao>
              <Cartao selecionado={grade === "cinema"} aoClicar={() => mudar({ grade: "cinema" })} rotulo="Cinema">
                <MockCinema />
              </Cartao>
            </div>
          </Secao>

          {/* Quantidade de colunas — só para Colunas e Grade */}
          {(grade === "colunas" || grade === "grade") && (
            <Secao titulo="Quantidade de colunas">
              <div className="grid max-w-[360px] grid-cols-3 gap-3">
                {([2, 3, 4] as const).map((n) => (
                  <Cartao
                    key={n}
                    selecionado={gradeCols === n}
                    aoClicar={() => mudar({ grade_cols: n })}
                    rotulo={`${n} colunas`}
                  >
                    <MockNumCols n={n} />
                  </Cartao>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">No celular, o número de colunas segue o “Layout para celular”.</p>
            </Secao>
          )}

          {/* Layout para celular */}
          <Secao titulo="Layout para celular">
            <div className="grid max-w-[480px] grid-cols-3 gap-3">
              <Cartao selecionado={gradeCel === "grande"} aoClicar={() => mudar({ grade_cel: "grande" })} rotulo="Grande">
                <MockCelDens tipo="grande" />
              </Cartao>
              <Cartao selecionado={gradeCel === "pequeno"} aoClicar={() => mudar({ grade_cel: "pequeno" })} rotulo="Pequeno">
                <MockCelDens tipo="pequeno" />
              </Cartao>
              <Cartao selecionado={gradeCel === "contato"} aoClicar={() => mudar({ grade_cel: "contato" })} rotulo="Contato">
                <MockCelDens tipo="contato" />
              </Cartao>
            </div>
            <p className="mt-2 text-xs text-muted">“Contato” mostra 3 colunas — bom para o cliente varrer muitas fotos rápido.</p>
          </Secao>

          {/* Exibição das pastas */}
          <Secao titulo="Exibição das pastas">
            <div className="grid max-w-[560px] grid-cols-2 gap-3 sm:grid-cols-4">
              <Cartao selecionado={pastasExib === "individual"} aoClicar={() => mudar({ exibir_pastas: "individual" })} rotulo="Individual">
                <MockPastas tipo="individual" />
              </Cartao>
              <Cartao selecionado={pastasExib === "sequencia"} aoClicar={() => mudar({ exibir_pastas: "sequencia" })} rotulo="Em sequência">
                <MockPastas tipo="sequencia" />
              </Cartao>
              <Cartao selecionado={pastasExib === "capa"} aoClicar={() => mudar({ exibir_pastas: "capa" })} rotulo="Capa por pasta">
                <MockPastasCapa />
              </Cartao>
              <Cartao selecionado={pastasExib === "acordeao"} aoClicar={() => mudar({ exibir_pastas: "acordeao" })} rotulo="Acordeão">
                <MockPastasAcordeao />
              </Cartao>
            </div>
            <p className="mt-2 text-xs text-muted">
              “Capa por pasta” mostra cada pasta como um cartão com foto. “Acordeão” empilha as pastas em seções que o cliente abre e fecha.
            </p>
          </Secao>

          {/* Espaçamento */}
          <Secao titulo="Espaçamento entre as fotos">
            <div className="grid max-w-[420px] grid-cols-3 gap-3">
              {([
                ["pequeno", "Pequeno", 1],
                ["medio", "Médio", 3],
                ["grande", "Grande", 6],
              ] as const).map(([v, r, gp]) => (
                <Cartao key={v} selecionado={esp === v} aoClicar={() => mudar({ espacamento: v })} rotulo={r}>
                  <div className="grid h-full w-full grid-cols-3 p-2" style={{ gap: gp }}>
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="rounded-[2px] bg-stone-400/60" style={{ aspectRatio: "4 / 3" }} />
                    ))}
                  </div>
                </Cartao>
              ))}
            </div>
          </Secao>
        </div>

        {/* Prévia ao vivo */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <PreviaGaleria
            estilo={estilo}
            capaUrl={capaUrl}
            capaVideoUrl={capaTipo === "video" ? capaVideoUrl : null}
            capaVideoPoster={capaTipo === "video" ? capaVideoPoster : null}
            titulo={titulo}
            cliente={cliente}
            estudio={estudio}
            thumbs={thumbs}
          />
          <p className="mt-3 text-center text-xs text-faint">
            Prévia aproximada. Use “Prévia” no topo para abrir do jeito que o cliente vê.
          </p>
        </div>
      </div>
    </section>
  );
}
