"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type ItemMenu = { href: string; nome: string };

export default function Menu({ inicio, nome, logo, itens }: { inicio: string; nome: string; logo: string | null; itens: ItemMenu[] }) {
  const caminho = usePathname();
  const [aberto, setAberto] = useState(false);

  // trocar de página fecha a gaveta
  useEffect(() => setAberto(false), [caminho]);

  const ativo = (href: string) => (href === inicio ? caminho === inicio : caminho === href || caminho.startsWith(`${href}/`));

  return (
    <header className="relative z-20">
      <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-6 px-5 py-5 md:px-10 md:py-7">
        <Link href={inicio} className="min-w-0" aria-label={`${nome}, página inicial`}>
          {logo ? (
            <img src={logo} alt={nome} className="h-10 w-auto max-w-[200px] object-contain md:h-12" />
          ) : (
            <span className="fat block truncate text-[1.7rem] leading-none md:text-[2.1rem]">{nome}</span>
          )}
        </Link>

        <nav aria-label="Menu do site" className="hidden flex-wrap items-center justify-end gap-x-8 gap-y-2 md:flex">
          {itens.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              aria-current={ativo(i.href) ? "page" : undefined}
              className={`border-b-[1.5px] pb-0.5 text-[0.98rem] transition ${ativo(i.href) ? "border-ink" : "border-transparent text-muted hover:text-ink"}`}
            >
              {i.nome}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          className="botao claro md:hidden"
          aria-expanded={aberto}
          aria-controls="menu-gaveta"
          onClick={() => setAberto((v) => !v)}
        >
          {aberto ? "Fechar" : "Menu"}
        </button>
      </div>

      {aberto && (
        <nav id="menu-gaveta" aria-label="Menu do site" className="absolute inset-x-0 top-full border-y border-line bg-bg px-5 pb-4 md:hidden">
          {itens.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              aria-current={ativo(i.href) ? "page" : undefined}
              className="block border-b border-line py-4 font-head text-2xl last:border-b-0"
            >
              {i.nome}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
