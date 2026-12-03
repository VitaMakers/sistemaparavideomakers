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
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <Link href="/app" className="border-b border-ink pb-0.5 text-sm text-ink">
            Voltar para galerias
          </Link>
          <h1 className="mt-6 font-head text-4xl leading-none md:text-[3.2rem]">{projeto.titulo}</h1>
          <div className="mt-3 text-muted">
            {projeto.cliente_nome ?? "Sem cliente"} · {lista.length} itens ·{" "}
            {new Date(projeto.criado_em).toLocaleDateString("pt-BR")}
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/g/${projeto.id}`} className="pilula clara">
            Ver galeria<i>↗</i>
          </Link>
          <button className="pilula">
            Publicar<i>↗</i>
          </button>
        </div>
      </div>

      <div className="mt-9 grid gap-x-6 border-t border-line sm:grid-cols-3">
        {[
          { k: "Senha", v: "Definir" },
          { k: "Download", v: "Liberado" },
          { k: "Marca d'água", v: "Ativada" },
        ].map((o) => (
          <div
            key={o.k}
            className="flex flex-col gap-1 border-b border-line py-4 sm:border-b-0"
          >
            <span className="text-sm text-muted">{o.k}</span>
            <span className="text-lg font-medium">{o.v}</span>
          </div>
        ))}
      </div>

      <div className="mt-8">
        <UploadArea projectId={projeto.id} tenantId={projeto.tenant_id} />
      </div>

      <h2 className="mt-12 font-head text-3xl">
        Fotos e <span className="fat">vídeos.</span>
      </h2>
      {lista.length === 0 ? (
        <p className="mt-2 text-sm text-muted">
          Nenhuma mídia ainda. Arraste fotos e vídeos na área acima para subir.
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {lista.map((a) => {
            const src = urlPublica(a.chave_original);
            return (
              <div
                key={a.id}
                className="group relative aspect-square overflow-hidden rounded-xl bg-panel-2"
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
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
