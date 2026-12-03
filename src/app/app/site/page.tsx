import PageHeader, { EmBreve } from "@/components/PageHeader";

const estilos = [
  { nome: "Clássico", desc: "Serifa, muito ar e fotos grandes." },
  { nome: "Elegante", desc: "Linhas finas e tom sóbrio." },
  { nome: "Expressivo", desc: "Títulos fortes e cor." },
  { nome: "Cinema", desc: "Fundo escuro, feito para vídeo." },
];

const paginas = ["Página inicial", "Sobre mim", "Serviços", "Educação", "Contatos"];

export default function Site() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-7 px-5 py-10 md:px-8">
      <PageHeader
        eyebrow="Seu portfólio público"
        titulo="Site"
        acao={
          <span className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-white">
            Ver meu site ↗
          </span>
        }
      />
      <EmBreve texto="O construtor de páginas por blocos vem aqui. Abaixo, as páginas e os estilos que o site vai oferecer." />

      <div className="flex flex-wrap gap-6">
        <div className="min-w-0 flex-1 basis-72">
          <div className="mb-3 text-[0.7rem] uppercase tracking-[0.22em] text-muted">Páginas e menu</div>
          <div className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-panel">
            {paginas.map((p) => (
              <div key={p} className="flex items-center justify-between px-5 py-4 text-sm">
                <span>{p}</span>
                <span className="text-xs text-muted">no menu</span>
              </div>
            ))}
          </div>
        </div>
        <div className="min-w-0 flex-[1.4] basis-96">
          <div className="mb-3 text-[0.7rem] uppercase tracking-[0.22em] text-muted">Estilos</div>
          <div className="grid gap-4 sm:grid-cols-2">
            {estilos.map((e) => (
              <div key={e.nome} className="overflow-hidden rounded-2xl border border-line bg-panel">
                <div className="aspect-[16/10] bg-panel-2" />
                <div className="flex flex-col gap-1 p-5">
                  <div className="font-head text-xl">{e.nome}</div>
                  <div className="text-sm text-muted">{e.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
