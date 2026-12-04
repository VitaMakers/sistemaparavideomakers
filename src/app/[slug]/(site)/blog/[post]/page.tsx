/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { urlMidia } from "@/lib/midia";
import { dataCurta } from "@/lib/formato";
import { abrirSite, siteOuNada } from "@/components/site/dados";
import { lerBlocos } from "@/components/site/blocos";
import Blocos from "@/components/site/Blocos";
import AvisoRascunho from "@/components/site/AvisoRascunho";

type Props = { params: Promise<{ slug: string; post: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, post } = await params;
  const dados = await abrirSite(slug);
  const p = dados?.paginas.find((x) => x.tipo === "blog" && x.slug === post);
  if (!p) return {};
  const descricao = p.seo_descricao?.trim() || p.resumo?.trim() || undefined;
  return {
    title: p.titulo?.trim() || undefined,
    description: descricao,
    openGraph: { title: p.titulo?.trim() || undefined, description: descricao, images: p.capa ? [urlMidia(p.capa)] : undefined },
  };
}

export default async function Post({ params }: Props) {
  const { slug, post } = await params;
  const dados = await siteOuNada(slug);
  const p = dados.paginas.find((x) => x.tipo === "blog" && x.slug === post);
  if (!p) notFound();

  return (
    <article>
      {!p.publicada && <AvisoRascunho texto="Este post ainda não está publicado." />}
      <header className="mx-auto w-full max-w-[1280px] px-5 pt-8 md:px-10 md:pt-14">
        <div className="mx-auto max-w-[760px]">
          <Link href={`/${dados.estudio.slug}/blog`} className="text-sm text-muted hover:text-ink">← Blog</Link>
          <h1 className="mt-5 font-head text-[clamp(36px,5.4vw,80px)] leading-[0.98]">{p.titulo?.trim() || "Sem título"}</h1>
          <p className="mt-5 text-sm text-muted">{dataCurta(p.criado_em)}</p>
          {p.resumo?.trim() && <p className="mt-6 text-[1.2rem] leading-relaxed text-muted">{p.resumo}</p>}
        </div>
        {p.capa && <img src={urlMidia(p.capa)} alt="" className="mt-10 max-h-[80vh] w-full rounded-[24px] object-cover" />}
      </header>
      <Blocos blocos={lerBlocos(p.blocos)} dados={dados} />
    </article>
  );
}
