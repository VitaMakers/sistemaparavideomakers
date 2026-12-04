/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { urlMidia } from "@/lib/midia";
import { siteOuNada } from "@/components/site/dados";
import { lerBlocos } from "@/components/site/blocos";
import Blocos, { GradeFotos, GradeGalerias, ListaDepoimentos, SecaoContato, TituloSecao } from "@/components/site/Blocos";
import AvisoRascunho from "@/components/site/AvisoRascunho";

const LARGO = "mx-auto w-full max-w-[1280px] px-5 md:px-10";

export default async function Inicio({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const dados = await siteOuNada(slug);
  const e = dados.estudio;
  const home = dados.paginas.find((p) => p.slug === "home" && p.tipo === "pagina");

  if (home) {
    const blocos = lerBlocos(home.blocos);
    return (
      <>
        {!home.publicada && <AvisoRascunho texto="A página inicial ainda não está publicada. Os visitantes veem a versão montada sozinha com os dados do estúdio." />}
        {blocos.length ? (
          <Blocos blocos={blocos} dados={dados} />
        ) : (
          <div className={`${LARGO} py-24 text-center`}>
            <h1 className="fat text-[clamp(44px,9vw,140px)] leading-none">{e.nome}</h1>
          </div>
        )}
      </>
    );
  }

  // Sem página inicial criada: monta uma só com o que o estúdio já tem.
  const nome = e.nome.trim() || "Estúdio";
  const n = Math.max(nome.length, 4);
  const tamanho = `clamp(44px, ${Math.min(26, 125 / n).toFixed(2)}vw, 340px)`;
  const base = `/${e.slug}`;

  return (
    <>
      <section className="overflow-hidden px-4 pb-6 pt-8 text-center md:pt-12">
        <h1 className="fat mx-auto leading-[0.86]" style={{ fontSize: tamanho, overflowWrap: "anywhere" }}>{nome}</h1>
        {e.bio?.trim() && (
          <p className="mx-auto mt-8 max-w-2xl whitespace-pre-line text-[clamp(17px,1.5vw,22px)] leading-relaxed text-muted">{e.bio}</p>
        )}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
          <Link href={`${base}/contato`} className="pilula">Entrar em contato<i>↗</i></Link>
          {dados.galerias.length > 0 && <Link href={`${base}/portfolio`} className="sub text-[0.98rem] font-medium">Ver portfólio</Link>}
        </div>
      </section>

      {e.capa && (
        <section className="px-2 py-6 md:px-3">
          <img src={urlMidia(e.capa)} alt="" className="max-h-[86vh] w-full rounded-[24px] object-cover" />
        </section>
      )}

      {dados.fotos.length > 0 ? (
        <section className={`${LARGO} py-10 md:py-16`}>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-12">
            <TituloSecao>Portfólio</TituloSecao>
            <Link href={`${base}/portfolio`} className="sub text-[0.95rem]">Ver todos os trabalhos</Link>
          </div>
          <GradeFotos dados={dados} />
        </section>
      ) : dados.galerias.length > 0 ? (
        <section className={`${LARGO} py-10 md:py-16`}>
          <div className="mb-8 md:mb-12"><TituloSecao>Portfólio</TituloSecao></div>
          <GradeGalerias dados={dados} />
        </section>
      ) : null}

      {dados.avaliacoes.length > 0 && (
        <section className={`${LARGO} py-10 md:py-16`}>
          <div className="mb-8 md:mb-12"><TituloSecao>Depoimentos</TituloSecao></div>
          <ListaDepoimentos dados={dados} />
        </section>
      )}

      <section className={`${LARGO} py-10 md:py-16`}>
        <SecaoContato dados={dados} titulo="Contato" texto="" />
      </section>
    </>
  );
}
