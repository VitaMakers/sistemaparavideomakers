import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MARCA } from "@/lib/marca";
import { urlMidia } from "@/lib/midia";
import FormAvaliar from "@/components/avaliacoes/FormAvaliar";

async function abrir(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("site_abrir", { p_slug: slug });
  const e = (data as { estudio?: Record<string, unknown> } | null)?.estudio;
  if (!e || typeof e.nome !== "string") return null;
  return { nome: e.nome, slug: typeof e.slug === "string" ? e.slug : slug, logo: typeof e.logo === "string" ? e.logo : null };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const e = await abrir(slug);
  return { title: e ? `Avalie ${e.nome}` : "Página não encontrada", robots: { index: false } };
}

export default async function Avaliar({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const e = await abrir(slug);
  if (!e) notFound();
  const logo = urlMidia(e.logo);

  return (
    <main className="flex min-h-[100dvh] flex-col items-center bg-bg px-5 pb-10 pt-12 text-ink md:pt-20">
      <div className="flex w-full max-w-[460px] flex-col gap-7">
        <header className="flex flex-col items-center gap-4 text-center">
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" className="h-20 w-20 rounded-full border border-line object-cover" />
          )}
          <div className="olho">{e.nome}</div>
          <h1 className="font-head text-4xl leading-[1.05]">
            Como foi a sua <span className="fat">experiência?</span>
          </h1>
          <p className="text-[15px] text-muted">Sua opinião ajuda outras pessoas a conhecer o trabalho.</p>
        </header>
        <FormAvaliar slug={e.slug} estudio={e.nome} />
      </div>
      <footer className="mt-auto pt-12 text-xs text-faint">Feito com {MARCA}</footer>
    </main>
  );
}
