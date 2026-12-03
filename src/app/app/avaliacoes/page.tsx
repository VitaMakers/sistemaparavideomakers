import { createClient } from "@/lib/supabase/server";
import PageHeader from "@/components/PageHeader";

type Review = {
  id: string;
  nota: number;
  texto: string | null;
  criado_em: string;
};

function Estrelas({ nota, classe = "text-warm" }: { nota: number; classe?: string }) {
  return (
    <span className={`inline-flex gap-0.5 ${classe}`} aria-label={`${nota} de 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} width="15" height="15" viewBox="0 0 24 24" fill={i < nota ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <path d="M12 2l2.9 6.3 6.9.7-5.1 4.6 1.4 6.8L12 17.8 5.9 20.4l1.4-6.8L2.2 9l6.9-.7z" />
        </svg>
      ))}
    </span>
  );
}

export default async function Avaliacoes() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("id, nota, texto, criado_em")
    .order("criado_em", { ascending: false });
  const reviews = (data ?? []) as Review[];

  const total = reviews.length;
  const media = total ? reviews.reduce((n, r) => n + r.nota, 0) / total : 0;
  const dist = [5, 4, 3, 2, 1].map((nota) => {
    const qtd = reviews.filter((r) => r.nota === nota).length;
    return { nota, qtd, pct: total ? Math.round((qtd / total) * 100) : 0 };
  });

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-10 md:px-8">
      <PageHeader
        eyebrow="O que os clientes dizem"
        titulo="Avaliações"
        acao={
          <span className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-white">
            Pedir avaliação no WhatsApp
          </span>
        }
      />

      {total === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-panel-2 px-6 py-16 text-center">
          <div className="font-head text-2xl">Ainda sem avaliações</div>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Depois de entregar uma galeria, o cliente pode avaliar o estúdio. As avaliações aparecem
            aqui e você escolhe quais publicar no site.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-5">
            <div className="flex min-w-0 flex-1 basis-72 flex-col items-center justify-center gap-2 rounded-2xl bg-ink p-8 text-center text-[#f5f3ee]">
              <div className="font-head text-6xl leading-none">
                {media.toFixed(1).replace(".", ",")}
              </div>
              <Estrelas nota={Math.round(media)} classe="text-[#e7c98a]" />
              <div className="text-sm text-white/70">com base em {total} avaliações</div>
            </div>
            <div className="flex min-w-0 flex-[2] basis-96 flex-col justify-center gap-3 rounded-2xl border border-line bg-panel p-7">
              {dist.map((d) => (
                <div key={d.nota} className="flex items-center gap-3.5 text-sm">
                  <span className="w-14 text-muted">{d.nota} estrelas</span>
                  <div className="h-2 flex-1 rounded-full bg-panel-2">
                    <div className="h-2 rounded-full bg-accent" style={{ width: `${d.pct}%` }} />
                  </div>
                  <span className="w-10 text-right text-muted">{d.qtd}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {reviews.map((r) => (
              <div key={r.id} className="flex flex-col gap-3.5 rounded-2xl border border-line bg-panel p-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted">
                    {new Date(r.criado_em).toLocaleDateString("pt-BR")}
                  </span>
                  <Estrelas nota={r.nota} />
                </div>
                {r.texto && <p className="text-sm leading-relaxed text-muted">{r.texto}</p>}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
