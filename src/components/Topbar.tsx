"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MARCA } from "@/lib/marca";
import Sininho from "@/components/painel/Sininho";
import type { Aviso, TipoAviso } from "@/components/painel/avisos";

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

const menuConta = [
  { href: "/app/ajustes", label: "Ajustes" },
  { href: "/app/lixeira", label: "Lixeira" },
  { href: "/app/ajuda", label: "Ajuda" },
];

function ativo(pathname: string, href: string) {
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(href + "/");
}

export default function Topbar({
  estudio,
  inicial,
  email,
  slug,
  usado,
  avisos,
  naoLidas,
  tiposAviso,
  sair,
}: {
  estudio: string;
  inicial: string;
  email: string;
  slug: string | null;
  usado: string | null;
  avisos: Aviso[];
  naoLidas: number;
  tiposAviso: TipoAviso[];
  sair: () => void;
}) {
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);

  useEffect(() => setMenu(false), [pathname]);

  useEffect(() => {
    if (!menu) return;
    const fora = (e: MouseEvent) => {
      if (caixa.current && !caixa.current.contains(e.target as Node)) setMenu(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", tecla);
    };
  }, [menu]);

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

      <div className="flex items-center gap-3">
        {slug && (
          <a href={`/${slug}`} target="_blank" rel="noreferrer" className="pilula hidden sm:inline-flex">
            Ver meu site<i>↗</i>
          </a>
        )}

        <Sininho iniciais={avisos} naoLidasIniciais={naoLidas} tipos={tiposAviso} />

        <div ref={caixa} className="relative">
          <button
            type="button"
            onClick={() => setMenu(!menu)}
            aria-haspopup="true"
            aria-expanded={menu}
            aria-label={`Conta de ${estudio}`}
            title="Conta"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-panel-2 text-base font-medium text-ink ring-1 ring-line"
          >
            {inicial}
          </button>

          {menu && (
            <div className="absolute right-0 top-[3.4rem] z-40 w-64 overflow-hidden rounded-2xl border border-line bg-panel shadow-lg">
              <div className="border-b border-line px-5 py-4">
                <div className="truncate text-sm font-medium text-ink">{estudio}</div>
                {email && <div className="mt-0.5 truncate text-xs text-muted">{email}</div>}
                {usado && <div className="mt-2 text-xs text-faint">{usado} usados em arquivos</div>}
              </div>
              <div className="py-1.5">
                {slug && (
                  <a
                    href={`/${slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="block px-5 py-2.5 text-sm text-ink hover:bg-panel-2 sm:hidden"
                  >
                    Ver meu site
                  </a>
                )}
                {menuConta.map((m) => (
                  <Link
                    key={m.href}
                    href={m.href}
                    onClick={() => setMenu(false)}
                    className="block px-5 py-2.5 text-sm text-ink hover:bg-panel-2"
                  >
                    {m.label}
                  </Link>
                ))}
              </div>
              <form action={sair} className="border-t border-line py-1.5">
                <button type="submit" className="block w-full px-5 py-2.5 text-left text-sm text-ink hover:bg-panel-2">
                  Sair
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
