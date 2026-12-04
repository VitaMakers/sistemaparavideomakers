import { estudioAtual } from "@/lib/estudio";
import AgendaCliente, { type Evento } from "@/components/painel/AgendaCliente";

export const metadata = { title: "Agenda" };

export default async function Agenda() {
  const { supabase, estudio } = await estudioAtual();

  const [{ data: eventos }, { data: projetos }] = await Promise.all([
    supabase
      .from("eventos")
      .select("id, titulo, cliente_nome, cliente_whatsapp, inicio, fim, local, notas, valor_centavos, status, project_id")
      .order("inicio", { ascending: false })
      .limit(1000),
    supabase
      .from("projects")
      .select("id, titulo")
      .eq("arquivado", false)
      .order("criado_em", { ascending: false })
      .limit(500),
  ]);

  return (
    <div className="dash mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <AgendaCliente
        estudioId={estudio.id}
        estudioNome={estudio.nome}
        eventos={(eventos ?? []) as Evento[]}
        projetos={(projetos ?? []) as { id: string; titulo: string }[]}
      />
    </div>
  );
}
