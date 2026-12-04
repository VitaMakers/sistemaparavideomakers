import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { emailDaConta, trocarCodigo } from "@/lib/google";
import { sincronizar, type ContaGoogle } from "@/lib/google-sync";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const origem = url.origin;
  const destino = (q: string) => NextResponse.redirect(`${origem}/app/agenda?google=${q}`);

  const erro = url.searchParams.get("error");
  if (erro) return destino("negado");

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const esperado = req.cookies.get("g_state")?.value;
  if (!code || !state || !esperado || state !== esperado) return destino("estado_invalido");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${origem}/entrar`);
  const { data: membro } = await supabase.from("tenant_members").select("tenant_id").limit(1).maybeSingle();
  const tenantId = membro?.tenant_id as string | undefined;
  if (!tenantId) return destino("sem_estudio");

  try {
    const tokens = await trocarCodigo(code, origem);
    const email = await emailDaConta(tokens.access_token);
    const expira = new Date(Date.now() + tokens.expires_in * 1000).toISOString();

    // refresh_token só vem na primeira autorização; preserva o antigo se faltar.
    const campos: Record<string, unknown> = {
      tenant_id: tenantId,
      email,
      access_token: tokens.access_token,
      token_expira: expira,
      calendar_id: "primary",
      atualizado_em: new Date().toISOString(),
    };
    if (tokens.refresh_token) campos.refresh_token = tokens.refresh_token;
    await supabase.from("google_contas").upsert(campos, { onConflict: "tenant_id" });

    const { data: conta } = await supabase
      .from("google_contas")
      .select("tenant_id, email, access_token, refresh_token, token_expira, calendar_id, ultima_sync")
      .eq("tenant_id", tenantId)
      .single();
    if (conta) await sincronizar(supabase, conta as ContaGoogle);
  } catch {
    return destino("falhou");
  }

  const res = destino("conectado");
  res.cookies.delete("g_state");
  return res;
}
