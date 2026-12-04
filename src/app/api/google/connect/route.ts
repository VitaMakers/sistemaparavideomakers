import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { createClient } from "@/lib/supabase/server";
import { googleConfigurado, urlConsentimento } from "@/lib/google";

export async function GET(req: NextRequest) {
  const origem = new URL(req.url).origin;
  if (!googleConfigurado()) {
    return NextResponse.redirect(`${origem}/app/agenda?google=sem_config`);
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${origem}/entrar`);

  const state = randomBytes(16).toString("hex");
  const res = NextResponse.redirect(urlConsentimento(origem, state));
  res.cookies.set("g_state", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
  return res;
}
