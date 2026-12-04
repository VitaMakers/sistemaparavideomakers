import { estudioAtual } from "@/lib/estudio";
import AgendaCliente, { type Evento } from "@/components/painel/AgendaCliente";
import GoogleAgenda from "@/components/agenda/GoogleAgenda";
import { googleConfigurado } from "@/lib/google";
import { syncVelha } from "@/lib/google-sync";

export const metadata = { title: "Agenda" };

export default async function Agenda({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const { supabase, estudio } = await estudioAtual();
  const { google } = await searchParams;

  const [{ data: eventos }, { data: projetos }, { data: conta }] = await Promise.all([
    supabase
      .from("eventos")
      .select("id, titulo, cliente_nome, cliente_whatsapp, inicio, fim, local, notas, valor_centavos, status, project_id, origem, html_link, google_sync_id, cor, dia_inteiro")
      .order("inicio", { ascending: false })
      .limit(1000),
    supabase.from("projects").select("id, titulo").eq("arquivado", false).order("criado_em", { ascending: false }).limit(500),
    supabase.from("google_contas").select("email, ultima_sync").eq("tenant_id", estudio.id).maybeSingle(),
  ]);

  return (
    <div className="dash mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <GoogleAgenda
        configurado={googleConfigurado()}
        conectado={!!conta}
        email={conta?.email ?? null}
        ultimaSync={conta?.ultima_sync ?? null}
        stale={!!conta && syncVelha({ ultima_sync: conta.ultima_sync ?? null })}
        mensagem={google}
      />
      <AgendaCliente
        estudioId={estudio.id}
        estudioNome={estudio.nome}
        eventos={(eventos ?? []) as Evento[]}
        projetos={(projetos ?? []) as { id: string; titulo: string }[]}
      />
    </div>
  );
}
