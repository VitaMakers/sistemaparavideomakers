import PageHeader, { EmBreve } from "@/components/PageHeader";

export default function Historias() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-7 px-5 py-10 md:px-8">
      <PageHeader
        eyebrow="Blog do estúdio"
        titulo="Histórias"
        acao={
          <span className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-white">
            + Nova história
          </span>
        }
      />
      <EmBreve texto="O blog do estúdio entra aqui — posts com capa, texto e galeria, publicados no seu site." />
      <div className="grid gap-5 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-line bg-panel">
            <div className="aspect-[16/10] bg-panel-2" />
            <div className="flex flex-col gap-2 p-5">
              <div className="h-3 w-24 rounded bg-line" />
              <div className="h-5 w-3/4 rounded bg-line" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
