import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { abrirSite, siteOuNada } from "@/components/site/dados";
import { lerBlocos } from "@/components/site/blocos";
import Blocos from "@/components/site/Blocos";
import AvisoRascunho from "@/components/site/AvisoRascunho";

type Props = { params: Promise<{ slug: string; pagina: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, pagina } = await params;
  const dados = await abrirSite(slug);
  const p = dados?.paginas.find((x) => x.tipo === "pagina" && x.slug === pagina);
  if (!p) return {};
  return { title: p.titulo?.trim() || undefined, description: p.seo_descricao?.trim() || undefined };
}

export default async function Pagina({ params }: Props) {
  const { slug, pagina } = await params;
  const dados = await siteOuNada(slug);
  if (pagina === "home") redirect(`/${dados.estudio.slug}`);
  const p = dados.paginas.find((x) => x.tipo === "pagina" && x.slug === pagina);
  if (!p) notFound();
  const blocos = lerBlocos(p.blocos);
  const temTitulo = blocos[0]?.tipo === "capa";

  return (
    <>
      {!p.publicada && <AvisoRascunho texto="Esta página ainda não está publicada." />}
      {!temTitulo && (
        <div className="mx-auto w-full max-w-[1280px] px-5 pb-2 pt-8 md:px-10 md:pt-14">
          <h1 className="font-head text-[clamp(40px,6.5vw,104px)] leading-[0.95]">{p.titulo?.trim() || "Sem título"}</h1>
        </div>
      )}
      <Blocos blocos={blocos} dados={dados} />
    </>
  );
}
