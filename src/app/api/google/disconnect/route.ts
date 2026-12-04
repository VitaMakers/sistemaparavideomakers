import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { revogar } from "@/lib/google";

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ erro: "sem_sessao" }, { status: 401 });
  const { data: membro } = await supabase.from("tenant_members").select("tenant_id").limit(1).maybeSingle();
  const tenantId = membro?.tenant_id as string | undefined;
  if (!tenantId) return NextResponse.json({ erro: "sem_estudio" }, { status: 400 });

  const { data: conta } = await supabase
    .from("google_contas")
    .select("refresh_token, access_token")
    .eq("tenant_id", tenantId)
    .maybeSingle();
  if (conta?.refresh_token) await revogar(conta.refresh_token);
  else if (conta?.access_token) await revogar(conta.access_token);

  // Remove os eventos puxados do Google e a conexão.
  await supabase.from("eventos").delete().eq("tenant_id", tenantId).eq("origem", "google");
  await supabase.from("google_contas").delete().eq("tenant_id", tenantId);
  return NextResponse.json({ ok: true });
}
