"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { garantirGaleria } from "./galeria";
import { miniatura, type Estilo, type Galeria, type Midia } from "./tipos";
import PreviaGaleria from "./PreviaGaleria";

function Opcoes<T extends string>({
  rotulo,
  valor,
  opcoes,
  aoMudar,
}: {
  rotulo: string;
  valor: T;
  opcoes: { v: T; t: string }[];
  aoMudar: (v: T) => void;
}) {
  return (
    <div>
      <div className="rotulo">{rotulo}</div>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={rotulo}>
        {opcoes.map((o) => (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={valor === o.v}
            onClick={() => aoMudar(o.v)}
            className={`rounded-full px-4 py-2 text-sm transition ${
              valor === o.v ? "bg-ink text-bg" : "bg-panel-2 text-ink hover:bg-line"
            }`}
          >
            {o.t}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function DesignGaleria({
  tenantId,
  projectId,
  galeria,
  capa,
  estudio,
  titulo,
  cliente,
  thumbs,
}: {
  tenantId: string;
  projectId: string;
  galeria: Galeria | null;
  capa: Midia | null;
  estudio: string;
  titulo: string;
  cliente: string | null;
  thumbs: string[];
}) {
  const router = useRouter();
  const [estilo, setEstilo] = useState<Estilo>(() => galeria?.estilo ?? {});
  const [capaId, setCapaId] = useState<string | null>(galeria?.capa_asset_id ?? null);
  const [estado, setEstado] = useState<{ texto: string; erro?: boolean } | null>(null);

  const capaUrl = capa ? miniatura(capa) : thumbs[0] ?? null;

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
    <section className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-head text-3xl">
          Design e <span className="fat">capa.</span>
        </h2>
        <span
          className={`text-sm ${estado?.erro ? "text-red-700" : "text-muted"}`}
          role="status"
          aria-live="polite"
        >
          {estado?.texto ?? "Cada mudança é salva na hora."}
        </span>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_minmax(320px,440px)]">
        {/* Controles */}
        <div className="grid content-start gap-6">
          <div className="quadro">
            <div className="olho">Capa</div>
            <div className="mt-4 grid gap-5 sm:grid-cols-[150px_1fr]">
              <div>
                <div className="aspect-[4/3] overflow-hidden rounded-xl bg-panel-2">
                  {capaUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={capaUrl} alt="Capa da galeria" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full items-center justify-center px-3 text-center text-sm text-faint">
                      Usando a primeira foto
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs text-muted">
                  Para trocar, selecione uma foto na grade acima e toque em “Usar como capa”.
                </p>
                {capaId && (
                  <button
                    type="button"
                    className="mt-1 border-b border-line pb-0.5 text-xs hover:border-ink"
                    onClick={tirarCapa}
                  >
                    Voltar a usar a primeira foto
                  </button>
                )}
              </div>
              <div className="grid content-start gap-5">
                <Opcoes
                  rotulo="Estilo da capa"
                  valor={estilo.capa ?? "cheia"}
                  aoMudar={(capa) => mudar({ capa })}
                  opcoes={[
                    { v: "cheia", t: "Tela cheia" },
                    { v: "lado", t: "Foto ao lado" },
                    { v: "classica", t: "Clássica" },
                    { v: "simples", t: "Só o título" },
                  ]}
                />
                <Opcoes
                  rotulo="Tamanho do título"
                  valor={estilo.titulo_tam ?? "medio"}
                  aoMudar={(titulo_tam) => mudar({ titulo_tam })}
                  opcoes={[
                    { v: "pequeno", t: "Pequeno" },
                    { v: "medio", t: "Médio" },
                    { v: "grande", t: "Grande" },
                  ]}
                />
              </div>
            </div>
          </div>

          <div className="quadro grid gap-5">
            <div className="olho">Aparência</div>
            <Opcoes
              rotulo="Esquema de cores"
              valor={estilo.fundo ?? "claro"}
              aoMudar={(fundo) => mudar({ fundo })}
              opcoes={[
                { v: "claro", t: "Claro" },
                { v: "escuro", t: "Escuro" },
              ]}
            />
            <Opcoes
              rotulo="Layout das fotos"
              valor={estilo.grade ?? "mosaico"}
              aoMudar={(grade) => mudar({ grade })}
              opcoes={[
                { v: "mosaico", t: "Mosaico" },
                { v: "quadrada", t: "Quadrada" },
                { v: "compacta", t: "Compacta" },
              ]}
            />
            <Opcoes
              rotulo="Espaçamento entre as fotos"
              valor={estilo.espacamento ?? "medio"}
              aoMudar={(espacamento) => mudar({ espacamento })}
              opcoes={[
                { v: "pequeno", t: "Pequeno" },
                { v: "medio", t: "Médio" },
                { v: "grande", t: "Grande" },
              ]}
            />
          </div>
        </div>

        {/* Prévia ao vivo */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <PreviaGaleria
            estilo={estilo}
            capaUrl={capaUrl}
            titulo={titulo}
            cliente={cliente}
            estudio={estudio}
            thumbs={thumbs}
          />
          <p className="mt-2 text-center text-xs text-faint">
            Prévia aproximada. Use “Ver galeria” para abrir do jeito que o cliente vê.
          </p>
        </div>
      </div>
    </section>
  );
}
