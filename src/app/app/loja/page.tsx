import { createClient } from "@/lib/supabase/server";
import PageHeader from "@/components/PageHeader";

const brl = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const statusChip: Record<string, string> = {
  pago: "bg-accent text-white",
  pendente: "bg-warm/15 text-warm",
  cancelado: "bg-line text-muted",
  reembolsado: "bg-line text-muted",
};

type Pedido = {
  id: string;
  cliente_email: string | null;
  status: string;
  total_centavos: number;
  metodo_pagamento: string | null;
  criado_em: string;
};

type Produto = {
  id: string;
  nome: string;
  preco_centavos: number;
  tipo: string;
  ativo: boolean;
};

export default async function Loja() {
  const supabase = await createClient();
  const [{ data: pedidosData }, { data: produtosData }] = await Promise.all([
    supabase
      .from("orders")
      .select("id, cliente_email, status, total_centavos, metodo_pagamento, criado_em")
      .order("criado_em", { ascending: false })
      .limit(20),
    supabase.from("products").select("id, nome, preco_centavos, tipo, ativo").order("criado_em", {
      ascending: false,
    }),
  ]);

  const pedidos = (pedidosData ?? []) as Pedido[];
  const produtos = (produtosData ?? []) as Produto[];
  const recebido = pedidos.filter((p) => p.status === "pago").reduce((n, p) => n + p.total_centavos, 0);
  const abertos = pedidos.filter((p) => p.status === "pendente").length;

  const stats = [
    { rotulo: "Recebido no Pix", valor: brl(recebido) },
    { rotulo: "Carrinhos abertos", valor: String(abertos) },
    { rotulo: "Produtos ativos", valor: String(produtos.filter((p) => p.ativo).length) },
  ];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-10 md:px-8">
      <PageHeader
        eyebrow="Vendas e Pix"
        titulo="Loja"
        acao={
          <span className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-white">
            + Novo produto
          </span>
        }
      />

      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.rotulo} className="bg-panel px-6 py-5">
            <div className="font-head text-3xl md:text-4xl">{s.valor}</div>
            <div className="mt-1 text-xs uppercase tracking-[0.08em] text-muted">{s.rotulo}</div>
          </div>
        ))}
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="font-head text-2xl">Pedidos</h2>
        {pedidos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-panel-2 px-6 py-12 text-center text-sm text-muted">
            Nenhum pedido ainda. Quando um cliente comprar fotos extras, o pedido aparece aqui com o
            status do Pix.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-line bg-panel">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs uppercase tracking-[0.08em] text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Cliente</th>
                  <th className="px-5 py-3 font-medium">Data</th>
                  <th className="px-5 py-3 font-medium">Pagamento</th>
                  <th className="px-5 py-3 font-medium">Total</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {pedidos.map((p) => (
                  <tr key={p.id} className="border-b border-line last:border-0">
                    <td className="px-5 py-3">{p.cliente_email ?? "—"}</td>
                    <td className="px-5 py-3 text-muted">
                      {new Date(p.criado_em).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="px-5 py-3 capitalize text-muted">{p.metodo_pagamento ?? "—"}</td>
                    <td className="px-5 py-3">{brl(p.total_centavos)}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                          statusChip[p.status] ?? "bg-line text-muted"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-head text-2xl">Produtos</h2>
        {produtos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-panel-2 px-6 py-12 text-center text-sm text-muted">
            Cadastre fotos extras, pacotes ou impressões para vender dentro das galerias.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {produtos.map((p) => (
              <div key={p.id} className="flex flex-col gap-2 rounded-2xl border border-line bg-panel p-5">
                <div className="font-head text-xl">{p.nome}</div>
                <div className="text-sm text-muted capitalize">{p.tipo.replace("_", " ")}</div>
                <div className="mt-1 font-head text-2xl">{brl(p.preco_centavos)}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
