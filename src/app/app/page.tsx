import Link from "next/link";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const tipoLabel: Record<string, string> = { foto: "Foto", video: "Vídeo", story: "Story" };
const capaGrads = [
  "linear-gradient(135deg,#8aa0b6,#c3d1dd)",
  "linear-gradient(135deg,#d6a07e,#eccab0)",
  "linear-gradient(135deg,#8fb3a9,#c6ddd5)",
  "linear-gradient(135deg,#a79bc0,#d3cae2)",
];

type Projeto = {
  id: string;
  titulo: string;
  tipo: "foto" | "video" | "story";
  cliente_nome: string | null;
  criado_em: string;
};

async function criarProjeto() {
  "use server";
  const supabase = await createClient();
  const { data: tenants } = await supabase.from("tenant_members").select("tenant_id").limit(1);
  const tenantId = tenants?.[0]?.tenant_id;
  if (!tenantId) return;
  await supabase.from("projects").insert({
    tenant_id: tenantId,
    titulo: "Novo projeto",
    tipo: "foto",
  });
  revalidatePath("/app");
}

export default async function DashboardHome() {
  const supabase = await createClient();
  const { data: projetos } = await supabase
    .from("projects")
    .select("id, titulo, tipo, cliente_nome, criado_em")
    .order("criado_em", { ascending: false });

  const lista = (projetos ?? []) as Projeto[];

  return (
    <div className="mx-auto max-w-6xl px-5 py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-head text-2xl font-semibold tracking-tight">Projetos</h1>
          <p className="mt-0.5 text-sm text-muted">Cada projeto é um ensaio, evento ou entrega.</p>
        </div>
        <form action={criarProjeto}>
          <button className="rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90">
            + Novo projeto
          </button>
        </form>
      </div>

      {lista.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line bg-panel-2 px-6 py-14 text-center">
          <div className="font-head text-lg font-semibold">Nenhum projeto ainda</div>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            Crie seu primeiro projeto para começar a subir fotos e montar a galeria do cliente.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((p, i) => (
            <Link
              key={p.id}
              href={`/app/projeto/${p.id}`}
              className="group overflow-hidden rounded-2xl border border-line bg-panel transition hover:border-accent"
            >
              <div
                className="relative aspect-[16/10]"
                style={{ background: capaGrads[i % capaGrads.length] }}
              >
                <span className="absolute left-3 top-3 rounded-md bg-black/35 px-2 py-0.5 text-[0.65rem] font-medium text-white">
                  {tipoLabel[p.tipo]}
                </span>
              </div>
              <div className="p-4">
                <h3 className="font-head text-base font-semibold leading-snug">{p.titulo}</h3>
                <div className="mt-1 text-xs text-muted">
                  {p.cliente_nome ?? "Sem cliente"} ·{" "}
                  {new Date(p.criado_em).toLocaleDateString("pt-BR")}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
