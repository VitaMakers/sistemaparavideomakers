import Link from "next/link";
import { estudioAtual } from "@/lib/estudio";
import PageHeader from "@/components/PageHeader";
import MensagensCliente, { type Mensagem } from "@/components/painel/MensagensCliente";

export const metadata = { title: "Mensagens" };

export default async function Mensagens() {
  const { supabase, estudio } = await estudioAtual();
  const { data } = await supabase
    .from("mensagens")
    .select("id, nome, email, whatsapp, texto, lida, criado_em")
    .order("criado_em", { ascending: false })
    .limit(300);

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <PageHeader
        eyebrow="Ajustes"
        titulo="Mensagens do site"
        acao={
          <Link href="/app/ajustes" className="botao claro">
            Voltar para Ajustes
          </Link>
        }
      />
      <MensagensCliente mensagens={(data ?? []) as Mensagem[]} estudioNome={estudio.nome} />
    </div>
  );
}
