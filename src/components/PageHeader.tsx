export default function PageHeader({
  eyebrow,
  titulo,
  acao,
}: {
  eyebrow: string;
  titulo: string;
  acao?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="text-[0.7rem] uppercase tracking-[0.22em] text-muted">{eyebrow}</div>
        <h1 className="mt-2 font-head text-4xl font-medium leading-none md:text-5xl">{titulo}</h1>
      </div>
      {acao}
    </div>
  );
}

export function EmBreve({ texto }: { texto: string }) {
  return (
    <div className="mt-8 flex items-center gap-3 rounded-2xl border border-dashed border-line bg-panel-2 px-6 py-5 text-sm text-muted">
      <span className="rounded-full bg-warm/15 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-warm">
        Em construção
      </span>
      <span>{texto}</span>
    </div>
  );
}
