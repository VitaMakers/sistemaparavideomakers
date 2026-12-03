import Link from "next/link";

const nav = [
  { href: "/app", label: "Projetos", icon: "▦" },
  { href: "/app/loja", label: "Loja", icon: "✱" },
  { href: "/app/site", label: "Meu site", icon: "◳" },
  { href: "/app/config", label: "Configurações", icon: "⚙" },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-bg">
      {/* Sidebar */}
      <aside className="hidden w-60 flex-none flex-col border-r border-line bg-panel px-3 py-5 md:flex">
        <div className="flex items-center gap-2.5 px-2">
          <span className="relative block h-7 w-7 rounded-full bg-accent">
            <span className="absolute inset-[8px] rounded-full bg-panel" />
          </span>
          <span className="font-head text-lg font-semibold">Luma</span>
        </div>
        <nav className="mt-7 flex flex-col gap-1">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted transition hover:bg-panel-2 hover:text-ink"
            >
              <span className="w-4 text-center text-faint">{n.icon}</span>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto rounded-xl border border-line bg-panel-2 p-3 text-xs text-muted">
          <div className="font-semibold text-ink">Estúdio Luz</div>
          <div className="mt-0.5">Plano Pro · 1 TB</div>
        </div>
      </aside>

      {/* Conteúdo */}
      <div className="flex-1">
        {/* top bar mobile */}
        <div className="flex items-center gap-2.5 border-b border-line bg-panel px-4 py-3 md:hidden">
          <span className="relative block h-6 w-6 rounded-full bg-accent">
            <span className="absolute inset-[7px] rounded-full bg-panel" />
          </span>
          <span className="font-head text-base font-semibold">Luma</span>
        </div>
        {children}
      </div>
    </div>
  );
}
