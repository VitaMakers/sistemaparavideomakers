import PageHeader, { EmBreve } from "@/components/PageHeader";

export default function Agenda() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-7 px-5 py-10 md:px-8">
      <PageHeader
        eyebrow="Clientes e contratos"
        titulo="Agenda"
        acao={
          <span className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-white">
            + Novo trabalho
          </span>
        }
      />
      <EmBreve texto="Próximos trabalhos, clientes e contratos com assinatura digital e sinal no Pix entram neste módulo." />
      <div className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-panel">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-5 px-6 py-5">
            <div className="h-10 w-10 rounded-lg bg-panel-2" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-4 w-48 rounded bg-line" />
              <div className="h-3 w-64 rounded bg-line" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
