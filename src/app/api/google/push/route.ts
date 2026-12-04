import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { apagarEvento, atualizarEvento, criarEvento, type CompromissoTona } from "@/lib/google";
import { tokenValido, type ContaGoogle } from "@/lib/google-sync";

// Empurra um compromisso da Tona para o Google Agenda.
// body: { id } cria/atualiza o evento no Google; { apagar: <google_sync_id> } remove de lá.
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ erro: "sem_sessao" }, { status: 401 });

  const { data: membro } = await supabase.from("tenant_members").select("tenant_id").limit(1).maybeSingle();
  const tenantId = membro?.tenant_id as string | undefined;
  if (!tenantId) return NextResponse.json({ erro: "sem_estudio" }, { status: 400 });

  const body = (await req.json().catch(() => ({}))) as { id?: string; apagar?: string };

  const { data: conta } = await supabase
    .from("google_contas")
    .select("tenant_id, email, access_token, refresh_token, token_expira, calendar_id, ultima_sync")
    .eq("tenant_id", tenantId)
    .maybeSingle();
  // Sem conta conectada: nada a empurrar, não é erro.
  if (!conta) return NextResponse.json({ ok: true, conectado: false });

  try {
    const token = await tokenValido(supabase, conta as ContaGoogle);
    const calendarId = (conta as ContaGoogle).calendar_id;

    // Apagar do Google.
    if (body.apagar) {
      await apagarEvento(token, calendarId, body.apagar);
      return NextResponse.json({ ok: true });
    }

    if (!body.id) return NextResponse.json({ erro: "sem_id" }, { status: 400 });

    const { data: ev } = await supabase
      .from("eventos")
      .select("id, titulo, local, notas, inicio, fim, status, origem, google_sync_id")
      .eq("id", body.id)
      .eq("tenant_id", tenantId)
      .maybeSingle();
    // Só empurra os nossos; eventos vindos do Google não voltam pra lá.
    if (!ev || ev.origem === "google") return NextResponse.json({ ok: true });

    // Cancelado na Tona: tira do Google.
    if (ev.status === "cancelado") {
      if (ev.google_sync_id) {
        await apagarEvento(token, calendarId, ev.google_sync_id);
        await supabase.from("eventos").update({ google_sync_id: null, html_link: null }).eq("id", ev.id);
      }
      return NextResponse.json({ ok: true });
    }

    const comp: CompromissoTona = {
      tonaId: ev.id,
      titulo: ev.titulo,
      local: ev.local,
      notas: ev.notas,
      inicio: ev.inicio,
      fim: ev.fim,
    };

    let salvo = ev.google_sync_id ? await atualizarEvento(token, calendarId, ev.google_sync_id, comp) : null;
    if (!salvo) salvo = await criarEvento(token, calendarId, comp); // novo, ou sumiu lá
    await supabase.from("eventos").update({ google_sync_id: salvo.id, html_link: salvo.htmlLink ?? null }).eq("id", ev.id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ erro: "falhou" }, { status: 502 });
  }
}
