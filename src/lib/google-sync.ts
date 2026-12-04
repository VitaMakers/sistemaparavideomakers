import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { corDoCalendario, inicioFim, listarCoresEvento, listarEventos, renovarToken, type EventoGoogle } from "./google";

export type ContaGoogle = {
  tenant_id: string;
  email: string | null;
  access_token: string | null;
  refresh_token: string | null;
  token_expira: string | null;
  calendar_id: string;
  ultima_sync: string | null;
};

// Minutos antes de considerar a sincronização "velha" e refazer sozinha.
export const SYNC_STALE_MIN = 10;

export function syncVelha(conta: Pick<ContaGoogle, "ultima_sync">): boolean {
  if (!conta.ultima_sync) return true;
  return Date.now() - new Date(conta.ultima_sync).getTime() > SYNC_STALE_MIN * 60000;
}

// Garante um access_token válido, renovando e salvando quando necessário.
export async function tokenValido(supabase: SupabaseClient, conta: ContaGoogle): Promise<string> {
  const margem = 60000; // renova 1 min antes de expirar
  const valido = conta.access_token && conta.token_expira && new Date(conta.token_expira).getTime() - margem > Date.now();
  if (valido) return conta.access_token!;
  if (!conta.refresh_token) throw new Error("sem refresh_token: reconecte a conta");
  const t = await renovarToken(conta.refresh_token);
  const expira = new Date(Date.now() + t.expires_in * 1000).toISOString();
  await supabase
    .from("google_contas")
    .update({ access_token: t.access_token, token_expira: expira, atualizado_em: new Date().toISOString() })
    .eq("tenant_id", conta.tenant_id);
  return t.access_token;
}

// Puxa os eventos do Google para a tabela `eventos` (origem='google').
// Janela: de 60 dias atrás a 240 dias à frente. Devolve quantos foram gravados.
export async function sincronizar(supabase: SupabaseClient, conta: ContaGoogle): Promise<number> {
  const access = await tokenValido(supabase, conta);
  const agora = Date.now();
  const timeMin = new Date(agora - 60 * 86400000).toISOString();
  const timeMax = new Date(agora + 240 * 86400000).toISOString();
  const [eventos, cores, corPadrao] = await Promise.all([
    listarEventos(access, conta.calendar_id, timeMin, timeMax),
    listarCoresEvento(access),
    corDoCalendario(access, conta.calendar_id),
  ]);

  const paraGravar: Record<string, unknown>[] = [];
  const cancelados: string[] = [];
  for (const e of eventos as EventoGoogle[]) {
    if (e.status === "cancelled") {
      cancelados.push(e.id);
      continue;
    }
    // Evento que nasceu na Tona (empurrado por nós): não reimporta como "google".
    if (e.extendedProperties?.private?.tonaId) continue;
    const { inicio, fim } = inicioFim(e);
    if (!inicio) continue;
    paraGravar.push({
      tenant_id: conta.tenant_id,
      google_id: e.id,
      origem: "google",
      titulo: (e.summary ?? "(sem título)").slice(0, 200),
      inicio,
      fim,
      local: e.location ?? null,
      notas: e.description ?? null,
      html_link: e.htmlLink ?? null,
      cor: e.colorId ? cores[e.colorId] ?? corPadrao : corPadrao,
      status: "marcado",
    });
  }

  if (paraGravar.length) {
    // upsert pela chave (tenant_id, google_id); mantém o status se já existir? Não:
    // o Google é a fonte, então regravamos. Quem marca "feito" é a tela local.
    await supabase.from("eventos").upsert(paraGravar, { onConflict: "tenant_id,google_id", ignoreDuplicates: false });
  }
  if (cancelados.length) {
    await supabase.from("eventos").delete().eq("tenant_id", conta.tenant_id).in("google_id", cancelados);
  }

  await supabase
    .from("google_contas")
    .update({ ultima_sync: new Date().toISOString() })
    .eq("tenant_id", conta.tenant_id);

  return paraGravar.length;
}
