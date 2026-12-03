import Link from "next/link";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const tipoLabel: Record<string, string> = { foto: "Foto", video: "Vídeo", story: "Story" };
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const urlPublica = (c: string) => `${SUPABASE_URL}/storage/v1/object/public/media/${c}`;

type Galeria = {
  slug: string | null;
  publicada: boolean | null;
};

type Projeto = {
  id: string;
  titulo: string;
  tipo: "foto" | "video" | "story";
  cliente_nome: string | null;
  criado_em: string;
  galleries: Galeria[] | null;
  assets: { count: number }[] | null;
  capa: { chave_original: string; tipo: string }[] | null;
};

async function criarGaleria() {
  "use server";
  const supabase = await createClient();
  const { data: tenants } = await supabase.from("tenant_members").select("tenant_id").limit(1);
  const tenantId = tenants?.[0]?.tenant_id;
  if (!tenantId) return;
  await supabase.from("projects").insert({
    tenant_id: tenantId,
    titulo: "Nova galeria",
    tipo: "foto",
  });
  revalidatePath("/app");
}

export default async function Galerias() {
  const supabase = await createClient();
  const { data: projetos } = await supabase
    .from("projects")
    .select("id, titulo, tipo, cliente_nome, criado_em, galleries(slug, publicada), assets!project_id(count), capa:assets!project_id(chave_original, tipo)")
    .eq("capa.tipo", "image")
    .order("ordem", { referencedTable: "capa", ascending: true })
    .limit(1, { referencedTable: "capa" })
    .eq("arquivado", false)
    .order("criado_em", { ascending: false });

  const lista = (projetos ?? []) as Projeto[];
  const total = lista.length;
  const publicadas = lista.filter((p) => p.galleries?.some((g) => g.publicada)).length;
  const arquivos = lista.reduce((n, p) => n + (p.assets?.[0]?.count ?? 0), 0);

  const stats = [
    { rotulo: "Galerias", valor: String(total) },
    { rotulo: "No ar", valor: String(publicadas) },
    { rotulo: "Arquivos", valor: arquivos.toLocaleString("pt-BR") },
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-10 md:px-10 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <div className="olho">Seu estúdio</div>
          <h1 className="mt-3 font-head text-4xl leading-none md:text-[3.4rem]">
            Suas <span className="fat">galerias.</span>
          </h1>
        </div>
        <form action={criarGaleria}>
          <button className="pilula">
            Nova galeria<i>+</i>
          </button>
        </form>
      </div>

      <div className="mt-10 grid grid-cols-3 gap-x-6 border-t border-line">
        {stats.map((s) => (
          <div key={s.rotulo} className="pt-6">
            <div className="fat text-4xl leading-none md:text-5xl">{s.valor}</div>
            <div className="mt-2 text-sm text-muted">{s.rotulo}</div>
          </div>
        ))}
      </div>

      {total === 0 ? (
        <div className="mt-12 rounded-2xl bg-panel-2 px-6 py-20 text-center">
          <div className="font-head text-3xl md:text-4xl">
            Nenhuma galeria <span className="fat">ainda.</span>
          </div>
          <p className="mx-auto mt-4 max-w-sm text-muted">
            Crie a primeira galeria para subir fotos e vídeos e enviar o link para o cliente.
          </p>
          <form action={criarGaleria} className="mt-7">
            <button className="pilula">
              Nova galeria<i>+</i>
            </button>
          </form>
        </div>
      ) : (
        <div className="mt-12 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((p) => {
            const qtd = p.assets?.[0]?.count ?? 0;
            const noAr = p.galleries?.some((g) => g.publicada);
            const capa = p.capa?.[0]?.chave_original;
            return (
              <Link key={p.id} href={`/app/projeto/${p.id}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-panel-2">
                  {capa ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={urlPublica(capa)}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-sm text-faint">
                      Sem fotos ainda
                    </span>
                  )}
                  <span className="absolute left-4 top-4 rounded-full bg-bg/90 px-3 py-1 text-[0.72rem] text-ink">
                    {tipoLabel[p.tipo]}
                  </span>
                  <span
                    className={`absolute right-4 top-4 rounded-full px-3 py-1 text-[0.72rem] ${
                      noAr ? "bg-ink text-bg" : "bg-bg/90 text-ink"
                    }`}
                  >
                    {noAr ? "No ar" : "Rascunho"}
                  </span>
                </div>
                <div className="mt-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-head text-[1.35rem] leading-snug">{p.titulo}</h3>
                    <div className="mt-1 text-sm text-muted">
                      {p.cliente_nome ?? "Sem cliente"} · {qtd} {qtd === 1 ? "arquivo" : "arquivos"} ·{" "}
                      {new Date(p.criado_em).toLocaleDateString("pt-BR")}
                    </div>
                  </div>
                  <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full ring-1 ring-line transition group-hover:bg-ink group-hover:text-bg">
                    ↗
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
