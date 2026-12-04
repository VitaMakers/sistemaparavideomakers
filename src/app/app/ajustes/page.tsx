import Link from "next/link";
import { estudioAtual } from "@/lib/estudio";
import PageHeader from "@/components/PageHeader";
import AjustesCliente from "@/components/painel/AjustesCliente";

export const metadata = { title: "Ajustes" };

export default async function Ajustes() {
  const { supabase, user, estudio } = await estudioAtual();
  const { count } = await supabase
    .from("mensagens")
    .select("id", { count: "exact", head: true })
    .eq("lida", false);
  const novas = count ?? 0;

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <PageHeader
        eyebrow={estudio.nome}
        titulo="Seus ajustes"
        acao={
          <Link href="/app/ajustes/mensagens" className="pilula clara">
            Mensagens do site{novas > 0 ? ` (${novas} ${novas === 1 ? "nova" : "novas"})` : ""}
            <i>↗</i>
          </Link>
        }
      />
      <AjustesCliente estudio={estudio} email={user.email ?? ""} />
    </div>
  );
}
