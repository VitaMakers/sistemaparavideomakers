"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { grupoAtivo, subAtivo } from "@/components/painel/navegacao";

// Segunda linha de navegação: as sub-abas do grupo aberto. Não aparece em
// grupos que não têm sub-abas (Agenda, Ajustes).
export default function SubNav() {
  const pathname = usePathname();
  const g = grupoAtivo(pathname);
  if (!g || g.subs.length < 2) return null;

  // Sub-aba ativa: a de endereço mais específico que casa com o caminho.
  const ativoHref = g.subs
    .filter((s) => subAtivo(pathname, s.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div className="border-b border-line bg-bg/95 backdrop-blur">
      <nav
        aria-label={`Seções de ${g.label}`}
        className="mx-auto flex max-w-[1280px] gap-6 overflow-x-auto px-5 no-scrollbar md:gap-7 md:px-10"
      >
        {g.subs.map((s) => {
          const on = s.href === ativoHref;
          return (
            <Link
              key={s.href}
              href={s.href}
              aria-current={on ? "page" : undefined}
              className={`whitespace-nowrap border-b-2 py-2.5 text-[0.9rem] transition ${
                on ? "border-ink font-medium text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {s.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
