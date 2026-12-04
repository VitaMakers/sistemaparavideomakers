import Link from "next/link";
import { estudioAtual } from "@/lib/estudio";
import { reais } from "@/lib/formato";
import PageHeader from "@/components/PageHeader";

export const metadata = { title: "Análises" };
export const dynamic = "force-dynamic";

const PERIODOS = [7, 30, 90];
const FUSO = "America/Sao_Paulo"; // os dias são contados no horário de Brasília
const LIMITE = 10000;
const TIPOS: [string, string][] = [
  ["site", "Site"],
  ["galeria", "Galerias"],
  ["loja", "Loja"],
  ["historia", "Histórias"],
  ["cartao", "Cartão"],
];

const diaEm = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: FUSO }); // AAAA-MM-DD
const rotuloDia = (chave: string) => `${chave.slice(8, 10)}/${chave.slice(5, 7)}`;
const plural = (n: number, um: string, varios: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;

type Visita = { tipo: string; ref: string | null; criado_em: string };

export default async function Analises({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  const { supabase } = await estudioAtual();
  const pedido = Number((await searchParams).dias);
  const dias = PERIODOS.includes(pedido) ? pedido : 30;

  // Lista de dias do período, do mais antigo para hoje.
  const agora = Date.now();
  const chaves = Array.from({ length: dias }, (_, i) => diaEm(new Date(agora - (dias - 1 - i) * 86400000)));
  const desde = new Date(`${chaves[0]}T00:00:00-03:00`).toISOString();

  // Visitas do período, em blocos de 1.000 linhas, até o limite.
  async function lerVisitas() {
    const linhas: Visita[] = [];
    for (let de = 0; de < LIMITE; de += 1000) {
      const { data, error } = await supabase
        .from("visitas")
        .select("tipo, ref, criado_em")
        .gte("criado_em", desde)
        .order("criado_em", { ascending: false })
        .range(de, de + 999);
      if (error || !data) break;
      linhas.push(...(data as Visita[]));
      if (data.length < 1000) break;
    }
    return linhas;
  }

  const [visitas, totalVisitas, galerias, favoritas, avaliacoes, pedidos] = await Promise.all([
    lerVisitas(),
    supabase.from("visitas").select("id", { count: "exact", head: true }).gte("criado_em", desde),
    supabase.from("galleries").select("slug, visualizacoes, project_id, projects(titulo)").limit(2000),
    supabase.from("selections").select("id", { count: "exact", head: true }).gte("criado_em", desde),
    supabase.from("reviews").select("id", { count: "exact", head: true }).gte("criado_em", desde),
    supabase
      .from("orders")
      .select("status, total_centavos, criado_em, pago_em")
      .or(`criado_em.gte.${desde},pago_em.gte.${desde}`)
      .limit(5000),
  ]);

  const total = totalVisitas.count ?? visitas.length;
  const cortado = total > visitas.length;

  const porDia = new Map<string, number>(chaves.map((c) => [c, 0]));
  const porTipo = new Map<string, number>();
  const porGaleria = new Map<string, number>();
  for (const v of visitas) {
    const dia = diaEm(new Date(v.criado_em));
    if (porDia.has(dia)) porDia.set(dia, (porDia.get(dia) ?? 0) + 1);
    porTipo.set(v.tipo, (porTipo.get(v.tipo) ?? 0) + 1);
    if (v.tipo === "galeria" && v.ref) porGaleria.set(v.ref, (porGaleria.get(v.ref) ?? 0) + 1);
  }
  const maior = Math.max(1, ...porDia.values());
  const melhorDia = [...porDia.entries()].sort((a, b) => b[1] - a[1])[0];

  type Gal = { slug: string; visualizacoes: number; project_id: string; projects: { titulo: string } | { titulo: string }[] | null };
  const infoGaleria = new Map(
    ((galerias.data ?? []) as unknown as Gal[]).map((g) => {
      const p = Array.isArray(g.projects) ? g.projects[0] : g.projects;
      return [g.slug, { titulo: p?.titulo ?? null, id: g.project_id, sempre: g.visualizacoes }];
    }),
  );
  const maisVistas = [...porGaleria.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const maiorGaleria = Math.max(1, ...maisVistas.map(([, n]) => n));

  type Pedido = { status: string; total_centavos: number; criado_em: string; pago_em: string | null };
  const listaPedidos = (pedidos.data ?? []) as Pedido[];
  const feitos = listaPedidos.filter((p) => p.criado_em >= desde || new Date(p.criado_em).getTime() >= new Date(desde).getTime());
  const pagos = listaPedidos.filter(
    (p) => p.status === "pago" && new Date(p.pago_em ?? p.criado_em).getTime() >= new Date(desde).getTime(),
  );
  const recebido = pagos.reduce((s, p) => s + (p.total_centavos ?? 0), 0);
  const nPedidos = feitos.filter((p) => new Date(p.criado_em).getTime() >= new Date(desde).getTime()).length;

  const resumo = [
    { rotulo: "Visitas", valor: total.toLocaleString("pt-BR") },
    { rotulo: "Favoritas recebidas", valor: (favoritas.count ?? 0).toLocaleString("pt-BR") },
    { rotulo: "Pedidos", valor: nPedidos.toLocaleString("pt-BR") },
    { rotulo: "Recebido (pedidos pagos)", valor: reais(recebido) },
  ];

  const marcas = dias === 7 ? chaves.map((_, i) => i) : [0, Math.floor((dias - 1) / 2), dias - 1];

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <PageHeader
        eyebrow="Análises"
        titulo="Seus números"
        acao={
          <nav aria-label="Período" className="flex gap-2">
            {PERIODOS.map((p) => (
              <Link
                key={p}
                href={`/app/analises?dias=${p}`}
                aria-current={p === dias ? "page" : undefined}
                className={p === dias ? "botao" : "botao claro"}
              >
                {p} dias
              </Link>
            ))}
          </nav>
        }
      />

      <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-line lg:grid-cols-4">
        {resumo.map((r) => (
          <div key={r.rotulo} className="pt-6">
            <dd className="fat text-3xl leading-none md:text-5xl">{r.valor}</dd>
            <dt className="mt-2 text-sm text-muted">{r.rotulo}</dt>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-muted">
        Últimos {dias} dias, contados no horário de Brasília.
        {(avaliacoes.count ?? 0) > 0 && ` Você também recebeu ${plural(avaliacoes.count ?? 0, "avaliação", "avaliações")} no período.`}
      </p>

      {total === 0 ? (
        <div className="mt-8 rounded-2xl bg-panel-2 px-6 py-16 text-center">
          <div className="font-head text-3xl md:text-4xl">
            Nenhuma visita <span className="fat">ainda.</span>
          </div>
          <p className="mx-auto mt-4 max-w-lg text-muted">
            Os números aparecem aqui quando alguém abrir seu site, suas galerias, sua loja, suas histórias ou seu
            cartão. As visitas que você faz com a sua conta aberta não entram na conta.
          </p>
          <Link href="/app" className="pilula mt-7">
            Ir para as galerias<i>↗</i>
          </Link>
        </div>
      ) : (
        <>
          <section className="quadro mt-8" aria-labelledby="t-dias">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="t-dias" className="font-head text-2xl">
                Visitas por dia
              </h2>
              {melhorDia && melhorDia[1] > 0 && (
                <span className="text-sm text-muted">
                  Dia mais movimentado: {rotuloDia(melhorDia[0])}, com {plural(melhorDia[1], "visita", "visitas")}
                </span>
              )}
            </div>

            <ol className="mt-6 flex h-48 items-end gap-px sm:gap-[3px]" aria-label={`Visitas em cada um dos últimos ${dias} dias`}>
              {chaves.map((c) => {
                const n = porDia.get(c) ?? 0;
                const texto = `${rotuloDia(c)}: ${plural(n, "visita", "visitas")}`;
                return (
                  <li key={c} title={texto} className="group flex h-full min-w-0 flex-1 flex-col justify-end">
                    {dias === 7 && n > 0 && (
                      <span aria-hidden="true" className="mb-1 text-center text-xs tabular-nums text-muted">
                        {n}
                      </span>
                    )}
                    <div
                      className={`w-full rounded-t-[4px] transition-colors group-hover:bg-accent ${n > 0 ? "bg-ink" : "bg-line"}`}
                      style={{ height: n > 0 ? `${Math.max(2, (n / maior) * (dias === 7 ? 88 : 100))}%` : "2px" }}
                    />
                    <span className="sr-only">{texto}</span>
                  </li>
                );
              })}
            </ol>
            <div className="relative mt-2 h-5 border-t border-line text-xs text-muted" aria-hidden="true">
              {dias === 7 ? (
                <div className="flex gap-px pt-1.5 sm:gap-[3px]">
                  {chaves.map((c) => (
                    <span key={c} className="flex-1 text-center tabular-nums">
                      {rotuloDia(c)}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="flex justify-between pt-1.5 tabular-nums">
                  {marcas.map((i) => (
                    <span key={i}>{rotuloDia(chaves[i])}</span>
                  ))}
                </div>
              )}
            </div>
            <p className="mt-4 text-xs text-faint">
              Maior barra: {plural(maior, "visita", "visitas")} em um dia. Passe o dedo ou o mouse sobre uma barra para ver o número.
            </p>
            {cortado && (
              <p className="mt-2 text-xs text-muted">
                Foram muitas visitas no período: o gráfico e as listas abaixo consideram as {visitas.length.toLocaleString("pt-BR")} mais
                recentes. O total acima conta todas.
              </p>
            )}
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="quadro" aria-labelledby="t-tipos">
              <h2 id="t-tipos" className="font-head text-2xl">
                Onde as pessoas entraram
              </h2>
              <ul className="mt-4 divide-y divide-line">
                {TIPOS.map(([tipo, nome]) => {
                  const n = porTipo.get(tipo) ?? 0;
                  const pct = visitas.length > 0 ? Math.round((n / visitas.length) * 100) : 0;
                  return (
                    <li key={tipo} className="py-3">
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium">{nome}</span>
                        <span className="tabular-nums text-muted">
                          {plural(n, "visita", "visitas")} · {pct}%
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 rounded-full bg-panel-2" aria-hidden="true">
                        <div className="h-1.5 rounded-full bg-ink" style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="quadro" aria-labelledby="t-galerias">
              <h2 id="t-galerias" className="font-head text-2xl">
                Galerias mais vistas
              </h2>
              {maisVistas.length === 0 ? (
                <p className="mt-4 text-sm text-muted">Nenhuma galeria foi aberta por clientes neste período.</p>
              ) : (
                <ol className="mt-4 divide-y divide-line">
                  {maisVistas.map(([slug, n]) => {
                    const g = infoGaleria.get(slug);
                    const nome = g?.titulo ?? "Galeria que não existe mais";
                    return (
                      <li key={slug} className="py-3">
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          {g ? (
                            <Link href={`/app/projeto/${g.id}`} className="min-w-0 truncate font-medium hover:underline">
                              {nome}
                            </Link>
                          ) : (
                            <span className="min-w-0 truncate text-muted">{nome}</span>
                          )}
                          <span className="flex-none tabular-nums text-muted">{plural(n, "visita", "visitas")}</span>
                        </div>
                        <div className="mt-2 h-1.5 rounded-full bg-panel-2" aria-hidden="true">
                          <div className="h-1.5 rounded-full bg-ink" style={{ width: `${Math.round((n / maiorGaleria) * 100)}%` }} />
                        </div>
                        {g && g.sempre > 0 && (
                          <div className="mt-1.5 text-xs text-faint">{plural(g.sempre, "visita", "visitas")} desde que foi publicada</div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </div>
        </>
      )}

      <section className="quadro mt-6" aria-labelledby="t-vendas">
        <h2 id="t-vendas" className="font-head text-2xl">
          Vendas e favoritas
        </h2>
        <ul className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
          <li className="flex justify-between gap-3 border-b border-line pb-3">
            <span className="text-muted">Pedidos feitos no período</span>
            <span className="tabular-nums">{nPedidos.toLocaleString("pt-BR")}</span>
          </li>
          <li className="flex justify-between gap-3 border-b border-line pb-3">
            <span className="text-muted">Pedidos confirmados como pagos</span>
            <span className="tabular-nums">{pagos.length.toLocaleString("pt-BR")}</span>
          </li>
          <li className="flex justify-between gap-3 border-b border-line pb-3">
            <span className="text-muted">Valor recebido</span>
            <span className="tabular-nums">{reais(recebido)}</span>
          </li>
          <li className="flex justify-between gap-3 border-b border-line pb-3">
            <span className="text-muted">Fotos marcadas como favoritas por clientes</span>
            <span className="tabular-nums">{(favoritas.count ?? 0).toLocaleString("pt-BR")}</span>
          </li>
        </ul>
        <p className="mt-4 text-xs text-faint">
          O valor recebido soma só os pedidos que você confirmou como pagos na Loja.
        </p>
      </section>
    </div>
  );
}
