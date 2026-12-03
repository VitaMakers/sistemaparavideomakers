import Link from "next/link";
import { notFound } from "next/navigation";
import UploadArea from "@/components/UploadArea";
import { createClient } from "@/lib/supabase/server";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

function urlPublica(chave: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/media/${chave}`;
}

type Asset = {
  id: string;
  nome_arquivo: string;
  tipo: "image" | "video";
  chave_original: string;
};

export default async function ProjectDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: projeto } = await supabase
    .from("projects")
    .select("id, titulo, tipo, cliente_nome, criado_em, tenant_id")
    .eq("id", id)
    .single();

  if (!projeto) notFound();

  const { data: assets } = await supabase
    .from("assets")
    .select("id, nome_arquivo, tipo, chave_original")
    .eq("project_id", id)
    .order("ordem");

  const lista = (assets ?? []) as Asset[];

  return (
    <div className="mx-auto max-w-6xl px-5 py-7 md:px-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/app" className="text-sm text-muted transition hover:text-ink">
            ← Galerias
          </Link>
          <h1 className="mt-2 font-head text-3xl font-medium tracking-tight">{projeto.titulo}</h1>
          <div className="mt-1 text-sm text-muted">
            {projeto.cliente_nome ?? "Sem cliente"} · {lista.length} itens ·{" "}
            {new Date(projeto.criado_em).toLocaleDateString("pt-BR")}
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/g/${projeto.id}`}
            className="rounded-full border border-line bg-panel px-4 py-2.5 text-sm font-medium transition hover:border-ink"
          >
            Ver galeria
          </Link>
          <button className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90">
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
          <div
            key={o.k}
            className="flex items-center justify-between rounded-xl border border-line bg-panel px-4 py-3"
          >
            <span className="text-sm text-muted">{o.k}</span>
            <span className="text-sm font-medium">{o.v}</span>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <UploadArea projectId={projeto.id} tenantId={projeto.tenant_id} />
      </div>

      <h2 className="mt-8 font-head text-xl">Mídias</h2>
      {lista.length === 0 ? (
        <p className="mt-2 text-sm text-muted">
          Nenhuma mídia ainda. Arraste fotos e vídeos na área acima para subir.
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
          {lista.map((a) => {
            const src = urlPublica(a.chave_original);
            return (
              <div
                key={a.id}
                className="group relative aspect-square overflow-hidden rounded-lg bg-panel-2"
              >
                {a.tipo === "video" ? (
                  <>
                    <video
                      src={src}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white">
                        ▶
                      </span>
                    </span>
                  </>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={src}
                    alt={a.nome_arquivo}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                )}
                <span className="absolute bottom-1 left-1 max-w-[90%] truncate rounded bg-black/40 px-1 py-0.5 text-[0.5rem] text-white/90">
                  {a.nome_arquivo}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
