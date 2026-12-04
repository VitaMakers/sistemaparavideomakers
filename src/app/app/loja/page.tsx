import { estudioAtual } from "@/lib/estudio";
import PainelLoja, { type PedidoLoja, type ProdutoLoja } from "@/components/loja/PainelLoja";

export const dynamic = "force-dynamic";

export default async function Loja() {
  const { supabase, estudio } = await estudioAtual();

  const [{ data: produtos }, { data: pedidos }] = await Promise.all([
    supabase
      .from("products")
      .select("id, nome, descricao, preco_centavos, tipo, ativo, imagem_chave, ordem")
      .order("ordem", { ascending: true })
      .order("criado_em", { ascending: true }),
    supabase
      .from("orders")
      .select(
        "id, token, status, total_centavos, cliente_nome, cliente_email, cliente_whatsapp, observacao, gallery_id, criado_em, pago_em, order_items(id, descricao, preco_centavos, quantidade)",
      )
      .order("criado_em", { ascending: false })
      .limit(1000),
  ]);

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <PainelLoja
        estudio={{ id: estudio.id, slug: estudio.slug, nome: estudio.nome, temPix: !!estudio.pix_chave?.trim() }}
        produtos={(produtos ?? []) as ProdutoLoja[]}
        pedidos={(pedidos ?? []) as unknown as PedidoLoja[]}
      />
    </div>
  );
}
