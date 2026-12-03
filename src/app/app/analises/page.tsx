import PageHeader, { EmBreve } from "@/components/PageHeader";

export default function Analises() {
  const kpis = ["Visitas", "Galerias vistas", "Fotos baixadas", "Recebido no Pix"];
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-7 px-5 py-10 md:px-8">
      <PageHeader eyebrow="Seu site e suas galerias" titulo="Análises" />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-accent px-6 py-4 text-[#f5f3ee]">
        <span className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-warm">
          Plano com domínio
        </span>
        <span className="text-sm text-white/80">
          As Análises fazem parte do plano com domínio próprio.
        </span>
      </div>

      <EmBreve texto="Visitas, origem do tráfego, downloads e Pix recebido vão aparecer aqui quando o rastreamento estiver ligado." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k} className="flex flex-col gap-2 rounded-2xl border border-line bg-panel p-6">
            <span className="text-xs uppercase tracking-[0.06em] text-muted">{k}</span>
            <span className="font-head text-4xl text-faint">—</span>
          </div>
        ))}
      </div>
      <div className="h-64 rounded-2xl border border-line bg-panel" />
    </div>
  );
}
