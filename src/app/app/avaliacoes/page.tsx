import { estudioAtual } from "@/lib/estudio";
import PageHeader from "@/components/PageHeader";
import LinkPublico from "@/components/cartao/LinkPublico";
import PainelAvaliacoes, { type Avaliacao } from "@/components/avaliacoes/PainelAvaliacoes";
import { Estrelas } from "@/components/avaliacoes/Estrelas";

export const metadata = { title: "Avaliações" };

export default async function Avaliacoes() {
  const { supabase, estudio } = await estudioAtual();
  const { data, error } = await supabase
    .from("reviews")
    .select("id, nome, nota, texto, aprovado, gallery_id, criado_em")
    .order("criado_em", { ascending: false });
  const avaliacoes = (data ?? []) as Avaliacao[];

  const total = avaliacoes.length;
  const media = total ? avaliacoes.reduce((n, r) => n + r.nota, 0) / total : 0;
  const dist = [5, 4, 3, 2, 1].map((nota) => {
    const qtd = avaliacoes.filter((r) => r.nota === nota).length;
    return { nota, qtd, pct: total ? (qtd / total) * 100 : 0 };
  });

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <PageHeader eyebrow="O que os clientes dizem" titulo="Suas avaliações" />

      {error && (
        <p className="mt-6 text-sm text-[#b3261e]" role="alert">
          Não foi possível carregar as avaliações. Atualize a página.
        </p>
      )}

      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        {total > 0 && (
          <section className="quadro flex flex-wrap items-center gap-8">
            <div className="flex flex-col items-start gap-2">
              <div className="font-head text-6xl leading-none">{media.toFixed(1).replace(".", ",")}</div>
              <Estrelas nota={Math.round(media)} />
              <div className="text-sm text-muted">
                {total === 1 ? "1 avaliação recebida" : `${total} avaliações recebidas`}
              </div>
            </div>
            <div className="flex min-w-0 flex-1 basis-56 flex-col gap-2.5">
              {dist.map((d) => (
                <div key={d.nota} className="flex items-center gap-3 text-sm">
                  <span className="w-[4.5rem] text-muted">{d.nota === 1 ? "1 estrela" : `${d.nota} estrelas`}</span>
                  <div className="h-2 flex-1 rounded-full bg-panel-2">
                    <div className="h-2 rounded-full bg-accent" style={{ width: `${d.pct}%` }} />
                  </div>
                  <span className="w-8 text-right text-muted">{d.qtd}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className={`quadro flex flex-col gap-4 ${total > 0 ? "" : "lg:col-span-2"}`}>
          <div>
            <h2 className="font-head text-2xl">Pedir uma avaliação</h2>
            <p className="mt-1 text-sm text-muted">
              Mande este link para o cliente. O que ele escrever chega aqui e só aparece no site depois que você aprovar.
            </p>
          </div>
          <LinkPublico
            caminho={`/avaliar/${estudio.slug}`}
            textoWhats={`Oi! Pode contar como foi a sua experiência com ${estudio.nome}? Leva um minuto:`}
            nomeArquivo={`avaliar-${estudio.slug}`}
          />
        </section>
      </div>

      <div className="mt-8">
        <PainelAvaliacoes estudioId={estudio.id} avaliacoes={avaliacoes} />
      </div>
    </div>
  );
}
