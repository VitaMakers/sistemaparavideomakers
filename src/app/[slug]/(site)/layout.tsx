import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MARCA } from "@/lib/marca";
import { urlMidia } from "@/lib/midia";
import { linkWhats } from "@/lib/formato";
import { abrirSite, linkRede, postsDoBlog } from "@/components/site/dados";
import { SITIO_CSS, estiloDoTema, nomeDaFonte, nomeDoTema, paletaDoTema } from "@/components/site/tema";
import Menu, { type ItemMenu } from "@/components/site/Menu";
import Visita from "@/components/site/Visita";
import Integracoes from "@/components/site/Integracoes";

type Props = { children: React.ReactNode; params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const dados = await abrirSite(slug);
  if (!dados) return {};
  const e = dados.estudio;
  const titulo = e.seo_titulo?.trim() || e.nome;
  const descricao = e.seo_descricao?.trim() || e.bio?.trim() || undefined;
  return {
    title: { default: titulo, template: `%s · ${e.nome}` },
    description: descricao,
    openGraph: { title: titulo, description: descricao, images: e.capa ? [urlMidia(e.capa)] : undefined },
  };
}

export default async function LayoutDoSite({ children, params }: Props) {
  const { slug } = await params;
  const dados = await abrirSite(slug);
  if (!dados) notFound();
  const e = dados.estudio;
  const base = `/${e.slug}`;
  const tema = nomeDoTema(e.tema);

  const itens: ItemMenu[] = [{ href: base, nome: "Início" }];
  for (const p of dados.paginas) {
    if (p.tipo === "pagina" && p.slug !== "home" && p.no_menu && p.publicada) {
      itens.push({ href: `${base}/p/${p.slug}`, nome: p.titulo?.trim() || p.slug });
    }
  }
  if (dados.galerias.length) itens.push({ href: `${base}/portfolio`, nome: "Portfólio" });
  if (postsDoBlog(dados).length) itens.push({ href: `${base}/blog`, nome: "Blog" });
  if (dados.produtos.length) itens.push({ href: `${base}/loja`, nome: "Loja" });
  itens.push({ href: `${base}/contato`, nome: "Contato" });

  const redes = (
    [
      ["Instagram", linkRede("instagram", e.instagram)],
      ["Facebook", linkRede("facebook", e.facebook)],
      ["YouTube", linkRede("youtube", e.youtube)],
      ["TikTok", linkRede("tiktok", e.tiktok)],
    ] as [string, string | null][]
  ).filter((r): r is [string, string] => !!r[1]);

  return (
    <div className="sitio flex min-h-screen flex-col" data-tema={tema} data-fonte={nomeDaFonte(e.fonte)} style={estiloDoTema(e.tema, e.cor)}>
      <style dangerouslySetInnerHTML={{ __html: `${SITIO_CSS}body{background:${paletaDoTema(e.tema).bg}}` }} />

      {dados.dono && (
        <div className="bg-ink px-5 py-2 text-center text-[0.82rem] text-bg">
          Você está vendo seu site como visitante ·{" "}
          <Link href="/app/site" className="underline underline-offset-2">Editar</Link>
        </div>
      )}

      <Menu inicio={base} nome={e.nome} logo={e.logo ? urlMidia(e.logo) : null} itens={itens} />

      <main className="flex-1">{children}</main>

      <footer className="mt-16 border-t border-line md:mt-24">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-8 px-5 py-10 md:px-10 md:py-14">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div>
              <div className="fat text-[clamp(34px,4.6vw,64px)] leading-none">{e.nome}</div>
              {e.cidade && <div className="mt-3 text-[0.95rem] text-muted">{e.cidade}</div>}
            </div>
            <div className="flex flex-wrap gap-x-7 gap-y-3 text-[0.95rem]">
              {redes.map(([nome, href]) => (
                <a key={nome} href={href} target="_blank" rel="noopener noreferrer" className="sub">{nome}</a>
              ))}
              {e.whatsapp && (
                <a href={linkWhats(e.whatsapp, `Olá! Vi o site de ${e.nome} e quero conversar.`)} target="_blank" rel="noopener noreferrer" className="sub">
                  WhatsApp
                </a>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line pt-6 text-[0.85rem] text-muted">
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <span>© {new Date().getFullYear()} {e.nome}</span>
              {e.tem_termos && <Link href={`${base}/termos`} className="hover:text-ink">Termos</Link>}
              {e.tem_privacidade && <Link href={`${base}/privacidade`} className="hover:text-ink">Privacidade</Link>}
            </div>
            <Link href="/" className="text-faint hover:text-ink">Feito com {MARCA}</Link>
          </div>
        </div>
      </footer>

      <Visita slug={e.slug} />
      {!dados.dono && <Integracoes integracoes={e.integracoes} />}
    </div>
  );
}
