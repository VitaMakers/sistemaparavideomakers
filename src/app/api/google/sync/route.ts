import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sincronizar, type ContaGoogle } from "@/lib/google-sync";

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ erro: "sem_sessao" }, { status: 401 });
  const { data: membro } = await supabase.from("tenant_members").select("tenant_id").limit(1).maybeSingle();
  const tenantId = membro?.tenant_id as string | undefined;
  if (!tenantId) return NextResponse.json({ erro: "sem_estudio" }, { status: 400 });

  const { data: conta } = await supabase
    .from("google_contas")
    .select("tenant_id, email, access_token, refresh_token, token_expira, calendar_id, ultima_sync")
    .eq("tenant_id", tenantId)
    .maybeSingle();
  if (!conta) return NextResponse.json({ erro: "nao_conectado" }, { status: 400 });

  try {
    const total = await sincronizar(supabase, conta as ContaGoogle);
    return NextResponse.json({ ok: true, total });
  } catch {
    return NextResponse.json({ erro: "falhou" }, { status: 502 });
  }
}
