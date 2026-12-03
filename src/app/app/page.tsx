import Link from "next/link";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const tipoLabel: Record<string, string> = { foto: "Foto", video: "Vídeo", story: "Story" };
const capaGrads = [
  "linear-gradient(135deg,#2f4a3b,#6f8b79)",
  "linear-gradient(135deg,#8a6f3f,#cbb58a)",
  "linear-gradient(135deg,#4a463f,#9a9183)",
  "linear-gradient(135deg,#55402f,#b08f6f)",
  "linear-gradient(135deg,#38503f,#88a593)",
  "linear-gradient(135deg,#6d5a3a,#c3ad80)",
];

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
    .select("id, titulo, tipo, cliente_nome, criado_em, galleries(slug, publicada), assets!project_id(count)")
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
    <div className="mx-auto max-w-6xl px-5 py-10 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[0.7rem] uppercase tracking-[0.22em] text-muted">Estúdio</div>
          <h1 className="mt-2 font-head text-4xl font-medium leading-none md:text-5xl">Galerias</h1>
        </div>
        <form action={criarGaleria}>
          <button className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-white transition hover:opacity-90">
            + Nova galeria
          </button>
        </form>
      </div>

      <div className="mt-8 grid grid-cols-3 overflow-hidden rounded-2xl border border-line bg-panel">
        {stats.map((s, i) => (
          <div key={s.rotulo} className={`px-5 py-5 md:px-7 ${i > 0 ? "border-l border-line" : ""}`}>
            <div className="font-head text-3xl md:text-4xl">{s.valor}</div>
            <div className="mt-1 text-xs uppercase tracking-[0.08em] text-muted">{s.rotulo}</div>
          </div>
        ))}
      </div>

      {total === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line bg-panel-2 px-6 py-16 text-center">
          <div className="font-head text-2xl">Nenhuma galeria ainda</div>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
            Crie a primeira galeria para subir fotos e vídeos e enviar o link para o cliente.
          </p>
          <form action={criarGaleria} className="mt-5">
            <button className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-white">
              + Nova galeria
            </button>
          </form>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((p, i) => {
            const qtd = p.assets?.[0]?.count ?? 0;
            const noAr = p.galleries?.some((g) => g.publicada);
            return (
              <Link
                key={p.id}
                href={`/app/projeto/${p.id}`}
                className="group overflow-hidden rounded-2xl border border-line bg-panel transition hover:border-ink"
              >
                <div
                  className="relative aspect-[16/10]"
                  style={{ background: capaGrads[i % capaGrads.length] }}
                >
                  <span className="absolute left-3 top-3 rounded-full bg-black/40 px-3 py-1 text-[0.65rem] font-medium text-white">
                    {tipoLabel[p.tipo]}
                  </span>
                  <span
                    className={`absolute right-3 top-3 rounded-full px-3 py-1 text-[0.65rem] font-medium ${
                      noAr ? "bg-accent text-white" : "bg-white/90 text-ink"
                    }`}
                  >
                    {noAr ? "No ar" : "Rascunho"}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="font-head text-xl leading-snug">{p.titulo}</h3>
                  <div className="mt-1.5 text-xs text-muted">
                    {p.cliente_nome ?? "Sem cliente"} · {qtd} arquivos ·{" "}
                    {new Date(p.criado_em).toLocaleDateString("pt-BR")}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
