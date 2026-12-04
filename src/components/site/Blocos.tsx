/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { urlMidia } from "@/lib/midia";
import { dataCurta, linkWhats, reais } from "@/lib/formato";
import { type Bloco, embedDeVideo, paragrafos, resolverLink } from "./blocos";
import { type SiteDados, type SitePagina, postsDoBlog } from "./dados";
import ContatoForm from "./ContatoForm";

const LARGO = "mx-auto w-full max-w-[1280px] px-5 md:px-10";
const SECAO = "py-10 md:py-16";

export function TituloSecao({ children }: { children: React.ReactNode }) {
  return <h2 className="font-head text-[clamp(30px,4.2vw,62px)] leading-none">{children}</h2>;
}

// Aviso que só o dono do estúdio enxerga (bloco sem conteúdo para mostrar).
function SoDono({ dono, children }: { dono: boolean; children: React.ReactNode }) {
  if (!dono) return null;
  return (
    <div className={LARGO}>
      <p className="my-6 rounded-2xl border border-dashed border-line px-5 py-4 text-sm text-muted">{children} Só você vê este aviso.</p>
    </div>
  );
}

function Botao({ texto, link, dados, branca }: { texto: string; link: string; dados: SiteDados; branca?: boolean }) {
  const alvo = resolverLink(link, dados.estudio);
  if (!alvo || !texto.trim()) return null;
  const classe = `pilula${branca ? " branca" : ""}`;
  const dentro = <>{texto}<i>↗</i></>;
  return alvo.externo ? (
    <a href={alvo.href} target="_blank" rel="noopener noreferrer" className={classe}>{dentro}</a>
  ) : (
    <Link href={alvo.href} className={classe}>{dentro}</Link>
  );
}

export function GradeGalerias({ dados }: { dados: SiteDados }) {
  return (
    <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
      {dados.galerias.map((g) => (
        <Link key={g.slug} href={`/g/${g.slug}`} className="group block">
          <span className="cartao-foto aspect-[4/5]">
            {g.capa && <img src={urlMidia(g.capa)} alt={g.titulo} loading="lazy" />}
          </span>
          <span className="mt-4 flex items-baseline justify-between gap-3">
            <span className="font-head text-xl">{g.titulo}</span>
            <span className="text-sm text-muted">{g.total} {g.total === 1 ? "item" : "itens"}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

export function GradeFotos({ dados, limite = 12 }: { dados: SiteDados; limite?: number }) {
  return (
    <div className="columns-2 gap-3 md:columns-3 md:gap-4">
      {dados.fotos.slice(0, limite).map((f, i) => (
        <Link key={`${f.ver}-${i}`} href={`/g/${f.galeria}`} className="mb-3 block overflow-hidden rounded-[24px] bg-panel-2 md:mb-4">
          <img
            src={urlMidia(f.mini || f.ver)}
            alt=""
            loading="lazy"
            width={f.w ?? undefined}
            height={f.h ?? undefined}
            className="h-auto w-full"
          />
        </Link>
      ))}
    </div>
  );
}

export function ListaDepoimentos({ dados, limite = 6 }: { dados: SiteDados; limite?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {dados.avaliacoes.slice(0, limite).map((a, i) => (
        <figure key={i} className="quadro flex flex-col justify-between gap-6">
          <blockquote className="whitespace-pre-line text-[1.05rem] leading-relaxed">{a.texto?.trim() || `Nota ${a.nota} de 5`}</blockquote>
          <figcaption className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium">{a.nome?.trim() || "Cliente"}</span>
            <span className="text-muted">Nota {a.nota} de 5</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export function ListaPosts({ slug, posts }: { slug: string; posts: SitePagina[] }) {
  return (
    <div className="grid gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((p) => (
        <Link key={p.slug} href={`/${slug}/blog/${p.slug}`} className="block">
          {p.capa && (
            <span className="cartao-foto mb-4 aspect-[4/3]">
              <img src={urlMidia(p.capa)} alt="" loading="lazy" />
            </span>
          )}
          <span className="block text-sm text-muted">{dataCurta(p.criado_em)}</span>
          <span className="mt-1 block font-head text-2xl leading-tight">{p.titulo || "Sem título"}</span>
          {p.resumo && <span className="mt-2 block text-[0.95rem] leading-relaxed text-muted">{p.resumo}</span>}
        </Link>
      ))}
    </div>
  );
}

export function SecaoContato({ dados, titulo, texto }: { dados: SiteDados; titulo: string; texto: string }) {
  const e = dados.estudio;
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_1.1fr] md:gap-16">
      <div>
        <TituloSecao>{titulo || "Contato"}</TituloSecao>
        {texto.trim() && <p className="mt-5 max-w-md whitespace-pre-line text-[1.05rem] leading-relaxed text-muted">{texto}</p>}
        <div className="mt-7 flex flex-col items-start gap-4">
          {e.whatsapp && (
            <a
              href={linkWhats(e.whatsapp, `Olá! Vi o site de ${e.nome} e quero conversar.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="pilula"
            >
              Chamar no WhatsApp<i>↗</i>
            </a>
          )}
          {e.email && <a href={`mailto:${e.email}`} className="sub text-[0.95rem]">{e.email}</a>}
          {e.cidade && <span className="text-sm text-muted">{e.cidade}</span>}
        </div>
      </div>
      <div className="quadro">
        <ContatoForm estudio={e.slug} />
      </div>
    </div>
  );
}

function Um({ b, dados, primeiro }: { b: Bloco; dados: SiteDados; primeiro: boolean }) {
  const e = dados.estudio;
  switch (b.tipo) {
    case "capa": {
      const H = primeiro ? "h1" : "h2";
      if (!b.titulo.trim() && !b.subtitulo.trim() && !b.imagem) {
        return <SoDono dono={dados.dono}>A capa está vazia. Escreva um título no editor.</SoDono>;
      }
      if (b.imagem) {
        return (
          <section className="px-2 py-2 md:px-3">
            <div className="relative flex min-h-[72vh] items-end overflow-hidden rounded-[24px] bg-panel-2">
              <img src={urlMidia(b.imagem)} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/10" />
              <div className="relative w-full p-6 text-white md:p-14">
                <H className="fat max-w-[14ch] text-[clamp(44px,9vw,150px)] leading-[0.9]">{b.titulo}</H>
                {b.subtitulo.trim() && <p className="mt-5 max-w-xl whitespace-pre-line text-[clamp(16px,1.4vw,21px)] leading-relaxed opacity-95">{b.subtitulo}</p>}
                <div className="mt-7"><Botao texto={b.botao_texto} link={b.botao_link} dados={dados} branca /></div>
              </div>
            </div>
          </section>
        );
      }
      return (
        <section className={`${LARGO} py-14 md:py-24`}>
          <H className="fat text-[clamp(48px,10vw,170px)] leading-[0.88]">{b.titulo}</H>
          {b.subtitulo.trim() && <p className="mt-7 max-w-2xl whitespace-pre-line text-[clamp(17px,1.5vw,23px)] leading-relaxed text-muted">{b.subtitulo}</p>}
          <div className="mt-8"><Botao texto={b.botao_texto} link={b.botao_link} dados={dados} /></div>
        </section>
      );
    }
    case "texto": {
      const ps = paragrafos(b.texto);
      if (!b.titulo.trim() && !ps.length) return null;
      return (
        <section className={`${LARGO} ${SECAO}`}>
          <div className="mx-auto max-w-[760px]">
            {b.titulo.trim() && <TituloSecao>{b.titulo}</TituloSecao>}
            <div className={`flex flex-col gap-5 text-[1.1rem] leading-[1.75] ${b.titulo.trim() ? "mt-7" : ""}`}>
              {ps.map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
            </div>
          </div>
        </section>
      );
    }
    case "imagem":
      if (!b.imagem) return null;
      return (
        <section className={`${LARGO} ${SECAO}`}>
          <figure>
            <img src={urlMidia(b.imagem)} alt={b.legenda} loading="lazy" className="w-full rounded-[24px]" />
            {b.legenda.trim() && <figcaption className="mt-4 text-sm text-muted">{b.legenda}</figcaption>}
          </figure>
        </section>
      );
    case "fotos":
      if (!b.imagens.length) return null;
      return (
        <section className={`${LARGO} ${SECAO}`}>
          <div className="columns-2 gap-3 md:columns-3 md:gap-4">
            {b.imagens.map((c) => (
              <img key={c} src={urlMidia(c)} alt="" loading="lazy" className="mb-3 w-full rounded-[24px] md:mb-4" />
            ))}
          </div>
        </section>
      );
    case "portfolio":
      if (!dados.galerias.length) {
        return <SoDono dono={dados.dono}>O portfólio aparece aqui quando você publicar uma galeria sem senha marcada para aparecer no portfólio.</SoDono>;
      }
      return (
        <section className={`${LARGO} ${SECAO}`}>
          {b.titulo.trim() && <div className="mb-8 md:mb-12"><TituloSecao>{b.titulo}</TituloSecao></div>}
          <GradeGalerias dados={dados} />
        </section>
      );
    case "video": {
      const src = embedDeVideo(b.url);
      if (!src) return <SoDono dono={dados.dono}>O vídeo não aparece porque o link não é do YouTube nem do Vimeo.</SoDono>;
      return (
        <section className={`${LARGO} ${SECAO}`}>
          <div className="aspect-video overflow-hidden rounded-[24px] bg-panel-2">
            <iframe
              src={src}
              title="Vídeo"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="h-full w-full border-0"
            />
          </div>
        </section>
      );
    }
    case "botao":
      return (
        <section className={`${LARGO} py-6 md:py-8`}>
          <Botao texto={b.texto} link={b.link} dados={dados} />
        </section>
      );
    case "depoimentos":
      if (!dados.avaliacoes.length) {
        return <SoDono dono={dados.dono}>Os depoimentos aparecem aqui depois que você aprovar avaliações de clientes.</SoDono>;
      }
      return (
        <section className={`${LARGO} ${SECAO}`}>
          {b.titulo.trim() && <div className="mb-8 md:mb-12"><TituloSecao>{b.titulo}</TituloSecao></div>}
          <ListaDepoimentos dados={dados} />
        </section>
      );
    case "contato":
      return (
        <section className={`${LARGO} ${SECAO}`}>
          <SecaoContato dados={dados} titulo={b.titulo} texto={b.texto} />
        </section>
      );
    case "blog": {
      const posts = postsDoBlog(dados).slice(0, 3);
      if (!posts.length) return <SoDono dono={dados.dono}>Os posts aparecem aqui depois que você publicar o primeiro no blog.</SoDono>;
      return (
        <section className={`${LARGO} ${SECAO}`}>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-12">
            <TituloSecao>{b.titulo || "Blog"}</TituloSecao>
            <Link href={`/${e.slug}/blog`} className="sub text-[0.95rem]">Ver todos os posts</Link>
          </div>
          <ListaPosts slug={e.slug} posts={posts} />
        </section>
      );
    }
    case "loja": {
      const itens = dados.produtos.slice(0, 6);
      if (!itens.length) return <SoDono dono={dados.dono}>Os produtos aparecem aqui depois que você cadastrar o primeiro na loja.</SoDono>;
      return (
        <section className={`${LARGO} ${SECAO}`}>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-12">
            <TituloSecao>{b.titulo || "Loja"}</TituloSecao>
            <Link href={`/${e.slug}/loja`} className="sub text-[0.95rem]">Ver a loja</Link>
          </div>
          <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {itens.map((p) => (
              <Link key={p.id} href={`/${e.slug}/loja`} className="block">
                <span className="cartao-foto aspect-square">
                  {p.imagem && <img src={urlMidia(p.imagem)} alt={p.nome} loading="lazy" />}
                </span>
                <span className="mt-4 flex items-baseline justify-between gap-3">
                  <span className="font-head text-xl">{p.nome}</span>
                  <span className="text-[0.95rem]">{reais(p.preco)}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      );
    }
    case "divisor":
      return <div className={LARGO}><hr className="my-6 border-line md:my-10" /></div>;
    case "espaco":
      return <div aria-hidden className={b.tamanho === "p" ? "h-8" : b.tamanho === "g" ? "h-32 md:h-48" : "h-16 md:h-24"} />;
  }
}

export default function Blocos({ blocos, dados }: { blocos: Bloco[]; dados: SiteDados }) {
  return (
    <>
      {blocos.map((b, i) => <Um key={b.id} b={b} dados={dados} primeiro={i === 0} />)}
    </>
  );
}
