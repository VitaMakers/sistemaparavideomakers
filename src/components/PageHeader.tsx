export default function PageHeader({
  eyebrow,
  titulo,
  acao,
}: {
  eyebrow: string;
  titulo: string;
  acao?: React.ReactNode;
}) {
  // Última palavra do título em destaque, o resto em letra limpa.
  const corte = titulo.lastIndexOf(" ");
  const antes = corte >= 0 ? titulo.slice(0, corte + 1) : "";
  const destaque = corte >= 0 ? titulo.slice(corte + 1) : titulo;
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="olho">{eyebrow}</div>
        <h1 className="mt-3 font-head text-4xl leading-none md:text-[3.4rem]">
          {antes}
          <span className="fat">{destaque}.</span>
        </h1>
      </div>
      {acao}
    </div>
  );
}

export function EmBreve({ texto }: { texto: string }) {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-panel-2 px-6 py-5 text-sm text-muted">
      <span className="rounded-full bg-accent-soft px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-accent">
        Em construção
      </span>
      <span>{texto}</span>
    </div>
  );
}
