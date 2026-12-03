import Link from "next/link";
import { notFound } from "next/navigation";
import UploadArea from "@/components/UploadArea";
import { createClient } from "@/lib/supabase/server";

export default async function ProjectDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: projeto } = await supabase
    .from("projects")
    .select("id, titulo, tipo, cliente_nome, criado_em")
    .eq("id", id)
    .single();

  if (!projeto) notFound();

  const { data: assets } = await supabase
    .from("assets")
    .select("id, nome_arquivo, tipo")
    .eq("project_id", id)
    .order("ordem");

  const lista = assets ?? [];

  return (
    <div className="mx-auto max-w-6xl px-5 py-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/app" className="text-sm text-muted transition hover:text-ink">
            ← Projetos
          </Link>
          <h1 className="mt-2 font-head text-2xl font-semibold tracking-tight">{projeto.titulo}</h1>
          <div className="mt-1 text-sm text-muted">
            {projeto.cliente_nome ?? "Sem cliente"} · {lista.length} itens ·{" "}
            {new Date(projeto.criado_em).toLocaleDateString("pt-BR")}
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/g/${projeto.id}`}
            className="rounded-xl border border-line bg-panel px-4 py-2.5 text-sm font-medium transition hover:border-accent"
          >
            Ver galeria
          </Link>
          <button className="rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90">
            Publicar
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { k: "Senha", v: "Definir" },
          { k: "Download", v: "Liberado" },
          { k: "Marca d'água", v: "Ativada" },
        ].map((o) => (
          <div key={o.k} className="flex items-center justify-between rounded-xl border border-line bg-panel px-4 py-3">
            <span className="text-sm text-muted">{o.k}</span>
            <span className="text-sm font-medium">{o.v}</span>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <UploadArea />
      </div>

      <h2 className="mt-8 font-head text-lg font-semibold">Mídias</h2>
      {lista.length === 0 ? (
        <p className="mt-2 text-sm text-muted">
          Nenhuma mídia ainda. O upload real (para o armazenamento) é o próximo passo.
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
          {lista.map((a) => (
            <div key={a.id} className="relative aspect-square overflow-hidden rounded-lg bg-panel-2">
              <span className="absolute bottom-1 left-1 truncate rounded bg-black/40 px-1 py-0.5 text-[0.5rem] text-white/90">
                {a.nome_arquivo}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
