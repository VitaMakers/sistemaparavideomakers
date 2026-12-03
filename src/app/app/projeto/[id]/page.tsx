import Link from "next/link";
import UploadArea from "@/components/UploadArea";
import { mockProjects, mockGallery } from "@/lib/mock";

export default async function ProjectDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const projeto = mockProjects.find((p) => p.id === id) ?? mockProjects[0];

  return (
    <div className="mx-auto max-w-6xl px-5 py-7">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/app" className="text-sm text-muted transition hover:text-ink">
            ← Projetos
          </Link>
          <h1 className="mt-2 font-head text-2xl font-semibold tracking-tight">
            {projeto.titulo}
          </h1>
          <div className="mt-1 text-sm text-muted">
            {projeto.cliente} · {projeto.qtd} itens · {projeto.data}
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
            {projeto.publicada ? "Publicada ✓" : "Publicar"}
          </button>
        </div>
      </div>

      {/* Ajustes da galeria */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { k: "Senha", v: "••••••", on: true },
          { k: "Download", v: "Liberado", on: true },
          { k: "Marca d'água", v: "Ativada", on: true },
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

      {/* Upload */}
      <div className="mt-6">
        <UploadArea />
      </div>

      {/* Assets */}
      <h2 className="mt-8 font-head text-lg font-semibold">Mídias</h2>
      <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
        {mockGallery.assets.map((a) => (
          <div
            key={a.id}
            className="relative aspect-square overflow-hidden rounded-lg"
            style={{ background: a.grad }}
          >
            {a.tipo === "video" && (
              <span className="absolute left-1 top-1 rounded bg-black/45 px-1 py-0.5 text-[0.5rem] font-medium text-white">
                ▶
              </span>
            )}
            <span className="absolute bottom-1 left-1 rounded bg-black/40 px-1 py-0.5 text-[0.5rem] font-medium text-white/90">
              {a.codigo}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
