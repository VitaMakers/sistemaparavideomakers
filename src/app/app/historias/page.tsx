import Link from "next/link";
import { estudioAtual } from "@/lib/estudio";
import { urlMidia } from "@/lib/midia";
import PageHeader from "@/components/PageHeader";
import NovaHistoria from "@/components/historias/NovaHistoria";
import { lerTelas } from "@/components/historias/tipos";

export const metadata = { title: "Histórias" };

type Linha = {
  id: string;
  titulo: string;
  slug: string;
  capa_chave: string | null;
  slides: unknown;
  publicada: boolean;
  visualizacoes: number;
};

export default async function Historias() {
  const { supabase, estudio } = await estudioAtual();
  const { data, error } = await supabase
    .from("historias")
    .select("id, titulo, slug, capa_chave, slides, publicada, visualizacoes")
    .order("criado_em", { ascending: false });
  const historias = (data ?? []) as Linha[];

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <PageHeader
        eyebrow="Fotos e vídeos em tela cheia"
        titulo="Suas histórias"
        acao={historias.length > 0 ? <NovaHistoria estudioId={estudio.id} /> : undefined}
      />

      {error && (
        <p className="mt-6 text-sm text-[#b3261e]" role="alert">
          Não foi possível carregar as histórias. Atualize a página.
        </p>
      )}

      {historias.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-5 rounded-2xl border border-dashed border-line px-6 py-14 text-center">
          <div>
            <div className="font-head text-2xl">Nenhuma história ainda</div>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              Uma história é uma sequência de fotos e vídeos na vertical, que o cliente assiste no celular como nos
              stories. Serve para entregar a cobertura de um evento ou para divulgar o seu trabalho.
            </p>
          </div>
          <NovaHistoria estudioId={estudio.id} abertoDeInicio />
        </div>
      ) : (
        <ul className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {historias.map((h) => {
            const telas = lerTelas(h.slides);
            const capa = telas.find((t) => t.chave === h.capa_chave) ?? telas[0];
            return (
              <li key={h.id}>
                <Link href={`/app/historias/${h.id}`} className="group flex flex-col gap-3">
                  <div className="relative aspect-[9/16] overflow-hidden rounded-2xl border border-line bg-panel-2">
                    {capa &&
                      (capa.tipo === "video" ? (
                        <video src={`${urlMidia(capa.chave)}#t=0.1`} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={urlMidia(capa.chave)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                      ))}
                    <span className={`etiqueta absolute left-3 top-3 ${h.publicada ? "ok" : ""}`}>
                      {h.publicada ? "Publicada" : "Rascunho"}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[15px] font-medium">{h.titulo}</div>
                    <div className="mt-0.5 text-sm text-muted">
                      {telas.length === 1 ? "1 tela" : `${telas.length} telas`} ·{" "}
                      {h.visualizacoes === 1 ? "1 visualização" : `${h.visualizacoes} visualizações`}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
