"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MARCA } from "@/lib/marca";

const nav = [
  { href: "/app", label: "Galerias" },
  { href: "/app/site", label: "Site" },
  { href: "/app/historias", label: "Histórias" },
  { href: "/app/loja", label: "Loja" },
  { href: "/app/agenda", label: "Agenda" },
  { href: "/app/avaliacoes", label: "Avaliações" },
  { href: "/app/analises", label: "Análises" },
  { href: "/app/cartao", label: "Cartão" },
  { href: "/app/ajustes", label: "Ajustes" },
];

function ativo(pathname: string, href: string) {
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(href + "/");
}

export default function Topbar({
  estudio,
  inicial,
  slug,
  usadoGb,
  capGb,
  sair,
}: {
  estudio: string;
  inicial: string;
  slug: string | null;
  usadoGb: number;
  capGb: number;
  sair: () => void;
}) {
  const pathname = usePathname();
  const pct = capGb > 0 ? Math.min(100, Math.round((usadoGb / capGb) * 100)) : 0;

  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-b border-line bg-bg/95 px-5 py-4 backdrop-blur md:px-10">
      <Link href="/app" className="fat text-[1.7rem] leading-none">
        {MARCA}
      </Link>

      <nav aria-label="Seções do sistema" className="order-3 -mx-5 flex w-full gap-6 overflow-x-auto px-5 no-scrollbar md:order-none md:mx-0 md:w-auto md:flex-wrap md:gap-x-7 md:overflow-visible md:px-0">
        {nav.map((n) => {
          const on = ativo(pathname, n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={on ? "page" : undefined}
              className={`whitespace-nowrap border-b-2 py-2 text-[0.95rem] transition ${
                on ? "border-ink font-medium text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {n.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center gap-4">
        <div className="hidden w-[150px] flex-col gap-1.5 lg:flex">
          <div className="flex justify-between text-[0.72rem] text-muted">
            <span>Armazenamento</span>
            <span>
              {usadoGb} de {capGb} GB
            </span>
          </div>
          <div className="h-[3px] rounded-full bg-line">
            <div className="h-[3px] rounded-full bg-ink" style={{ width: `${pct}%` }} />
          </div>
        </div>
        {slug && (
          <a href={`/${slug}`} target="_blank" rel="noreferrer" className="pilula hidden sm:inline-flex">
            Ver meu site<i>↗</i>
          </a>
        )}
        <form action={sair}>
          <button
            type="submit"
            aria-label={`Conta de ${estudio} — sair`}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-panel-2 text-base font-medium text-ink ring-1 ring-line"
            title="Sair"
          >
            {inicial}
          </button>
        </form>
      </div>
    </header>
  );
}
