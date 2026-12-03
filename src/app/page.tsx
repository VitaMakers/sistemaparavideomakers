import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-bg">
      <div className="mx-auto max-w-5xl px-5">
        {/* Topo */}
        <nav className="flex items-center gap-2.5 pt-7">
          <span className="relative block h-7 w-7 rounded-full bg-accent">
            <span className="absolute inset-[8px] rounded-full bg-bg" />
          </span>
          <span className="font-head text-xl font-semibold tracking-tight">Luma</span>
          <div className="flex-1" />
          <Link
            href="/g/marina-e-teo"
            className="rounded-lg border border-line bg-panel px-3 py-1.5 text-sm text-muted transition hover:text-ink"
          >
            Ver galeria demo
          </Link>
        </nav>

        {/* Hero */}
        <section className="pb-10 pt-20 sm:pt-28">
          <div className="text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-accent">
            Foto · Vídeo · Story 9:16
          </div>
          <h1 className="mt-4 max-w-3xl font-head text-4xl font-normal leading-[1.08] tracking-tight sm:text-6xl">
            A luz que <span className="italic text-accent">entrega</span> o seu trabalho.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            Galerias de cliente, site e venda de fotos e vídeos — num lugar só. Feito para
            fotógrafos, videomakers e storymakers no Brasil, com Pix e WhatsApp.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/g/marina-e-teo"
              className="rounded-xl bg-accent px-5 py-3 text-sm font-medium text-white transition hover:opacity-90"
            >
              Ver uma galeria de exemplo
            </Link>
            <span className="rounded-xl border border-line bg-panel px-5 py-3 text-sm text-muted">
              Em construção — v0.1
            </span>
          </div>
        </section>

        {/* Três módulos */}
        <section className="grid gap-4 pb-24 sm:grid-cols-3">
          {[
            {
              t: "Galerias de cliente",
              d: "Upload em massa, link com senha, seleção, comentários e download. Marca d'água automática.",
            },
            {
              t: "Loja & Pix",
              d: "Venda de fotos e vídeos digitais. Ao pagar no Pix, o original cai sem marca d'água.",
            },
            {
              t: "Site & portfólio",
              d: "Seu portfólio com domínio próprio, para o cliente te achar e contratar.",
            },
          ].map((c) => (
            <div key={c.t} className="rounded-2xl border border-line bg-panel p-5">
              <h3 className="font-head text-lg font-semibold">{c.t}</h3>
              <p className="mt-2 text-sm text-muted">{c.d}</p>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
