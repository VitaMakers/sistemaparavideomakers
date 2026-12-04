import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MARCA } from "@/lib/marca";
import CartaoVisual, { type AvaliacaoCartao } from "@/components/cartao/CartaoVisual";
import AcoesCartao from "@/components/cartao/AcoesCartao";
import RegistrarVisita from "@/components/cartao/RegistrarVisita";
import { type DadosCartao, lerCartao } from "@/components/cartao/dados";

type Bruto = Record<string, unknown>;
const txt = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);

async function abrir(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("site_abrir", { p_slug: slug });
  const site = data as { estudio?: Bruto; avaliacoes?: Bruto[] } | null;
  const e = site?.estudio;
  if (!e || typeof e.nome !== "string") return null;
  const dados: DadosCartao = {
    nome: e.nome,
    slug: typeof e.slug === "string" ? e.slug : slug,
    logo: txt(e.logo),
    bio: txt(e.bio),
    cidade: txt(e.cidade),
    email: txt(e.email),
    whatsapp: txt(e.whatsapp),
    instagram: txt(e.instagram),
    facebook: txt(e.facebook),
    youtube: txt(e.youtube),
    tiktok: txt(e.tiktok),
    extra: lerCartao(e.cartao),
  };
  const avaliacoes: AvaliacaoCartao[] = (Array.isArray(site?.avaliacoes) ? site.avaliacoes : [])
    .filter((a) => typeof a.nota === "number")
    .map((a) => ({ nome: txt(a.nome), nota: a.nota as number, texto: txt(a.texto) }));
  return { dados, avaliacoes };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const r = await abrir(slug);
  if (!r) return { title: "Cartão não encontrado" };
  const partes = [r.dados.extra.cargo, r.dados.cidade].filter((p) => p && p.trim());
  return {
    title: `${r.dados.nome} — cartão de visita`,
    description: partes.join(" · ") || r.dados.bio?.slice(0, 160) || undefined,
  };
}

export default async function CartaoPublico({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await abrir(slug);
  if (!r) notFound();
  const { dados, avaliacoes } = r;

  return (
    <main className="flex min-h-[100dvh] flex-col items-center bg-bg px-5 pb-10 pt-12 text-ink md:pt-20">
      <RegistrarVisita tipo="cartao" slug={dados.slug} />
      <CartaoVisual
        dados={dados}
        avaliacoes={avaliacoes}
        acoes={
          <AcoesCartao
            nome={dados.nome}
            cargo={dados.extra.cargo}
            telefone={dados.extra.telefone.trim() || dados.whatsapp || ""}
            email={dados.email ?? ""}
            cidade={dados.cidade ?? ""}
            slug={dados.slug}
          />
        }
      />
      <footer className="mt-auto pt-12 text-xs text-faint">Feito com {MARCA}</footer>
    </main>
  );
}
