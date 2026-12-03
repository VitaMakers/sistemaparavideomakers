import Link from "next/link";
import { mockProjects } from "@/lib/mock";

const tipoLabel: Record<string, string> = { foto: "Foto", video: "Vídeo", story: "Story" };

export default function DashboardHome() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-head text-2xl font-semibold tracking-tight">Projetos</h1>
          <p className="mt-0.5 text-sm text-muted">Cada projeto é um ensaio, evento ou entrega.</p>
        </div>
        <button className="rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90">
          + Novo projeto
        </button>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {mockProjects.map((p) => (
          <Link
            key={p.id}
            href={`/app/projeto/${p.id}`}
            className="group overflow-hidden rounded-2xl border border-line bg-panel transition hover:border-accent"
          >
            <div className="relative aspect-[16/10]" style={{ background: p.capaGrad }}>
              <span className="absolute left-3 top-3 rounded-md bg-black/35 px-2 py-0.5 text-[0.65rem] font-medium text-white">
                {tipoLabel[p.tipo]}
              </span>
              <span
                className={`absolute right-3 top-3 rounded-md px-2 py-0.5 text-[0.65rem] font-medium ${
                  p.publicada ? "bg-white/90 text-ink" : "bg-black/45 text-white"
                }`}
              >
                {p.publicada ? "Publicada" : "Rascunho"}
              </span>
            </div>
            <div className="p-4">
              <h3 className="font-head text-base font-semibold leading-snug">{p.titulo}</h3>
              <div className="mt-1 text-xs text-muted">
                {p.cliente} · {p.qtd} itens · {p.data}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
