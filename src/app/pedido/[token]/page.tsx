import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { createClient } from "@/lib/supabase/server";
import { pixCopiaECola } from "@/lib/pix";
import { urlMidia } from "@/lib/midia";
import PedidoCliente, { type PedidoPublico } from "@/components/loja/PedidoCliente";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Seu pedido",
  robots: { index: false, follow: false },
};

export default async function PaginaPedido({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("pedido_ver", { p_token: token });
  const pedido = (data ?? null) as PedidoPublico | null;
  if (!pedido) notFound();

  const est = pedido.estudio;
  let pix = "";
  let qr = "";
  if (pedido.status === "pendente" && est.pix_chave?.trim() && pedido.total > 0) {
    pix = pixCopiaECola({
      chave: est.pix_chave,
      nome: est.pix_nome ?? est.nome,
      cidade: est.pix_cidade ?? "",
      centavos: pedido.total,
      codigo: pedido.codigo,
    });
    try {
      qr = await QRCode.toDataURL(pix, { margin: 1, width: 320 });
    } catch {
      qr = "";
    }
  }

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-4">
          <Link href={`/${est.slug}`} className="flex min-w-0 items-center gap-3">
            {est.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={urlMidia(est.logo)} alt="" className="h-9 w-9 flex-none rounded-full object-cover" />
            )}
            <span className="truncate font-head text-xl">{est.nome}</span>
          </Link>
          <span className="whitespace-nowrap text-sm text-muted">Pedido {pedido.codigo}</span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-8 md:py-12">
        <PedidoCliente pedido={pedido} pix={pix} qr={qr} />
      </main>
    </div>
  );
}
