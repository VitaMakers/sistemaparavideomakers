import PageHeader from "@/components/PageHeader";
import { estudioAtual } from "@/lib/estudio";
import PainelSite, { type Aba } from "@/components/site/editor/PainelSite";
import { COLUNAS_PAGINA, type PaginaDoSite } from "@/components/site/editor/tipos";

const ABAS: Aba[] = ["paginas", "blog", "aparencia", "menu"];

export default async function Site({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const { aba: pedida } = await searchParams;
  const aba = ABAS.includes(pedida as Aba) ? (pedida as Aba) : "paginas";
  const { supabase, estudio } = await estudioAtual();

  const [paginas, galerias, produtos] = await Promise.all([
    supabase.from("site_pages").select(COLUNAS_PAGINA).eq("tenant_id", estudio.id).order("ordem").order("criado_em"),
    supabase.from("galleries").select("id", { count: "exact", head: true })
      .eq("tenant_id", estudio.id).eq("publicada", true).eq("no_portfolio", true).is("senha_hash", null),
    supabase.from("products").select("id", { count: "exact", head: true }).eq("tenant_id", estudio.id).eq("ativo", true),
  ]);

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <PageHeader eyebrow="Site" titulo="Seu site" />
      <PainelSite
        estudio={estudio}
        paginas={(paginas.data ?? []) as PaginaDoSite[]}
        aba={aba}
        galeriasNoPortfolio={galerias.count ?? 0}
        produtosAtivos={produtos.count ?? 0}
      />
    </div>
  );
}
