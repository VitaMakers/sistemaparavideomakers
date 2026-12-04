import { NextResponse } from "next/server";
import { googleConfigurado } from "@/lib/google";

// Diagnóstico seguro: confirma se as credenciais chegaram certas na produção,
// sem revelar o segredo. O começo do Client ID é público.
export async function GET() {
  const id = process.env.GOOGLE_CLIENT_ID ?? "";
  const secret = process.env.GOOGLE_CLIENT_SECRET ?? "";
  return NextResponse.json({
    configurado: googleConfigurado(),
    id_presente: !!id,
    id_tamanho: id.length,
    id_tinha_espaco_ou_quebra: id !== id.trim(),
    id_comeca: id.trim().slice(0, 14),
    id_termina_ok: id.trim().endsWith(".apps.googleusercontent.com"),
    secret_presente: !!secret,
    secret_tamanho: secret.length,
    secret_tinha_espaco_ou_quebra: secret !== secret.trim(),
    secret_comeca_GOCSPX: secret.trim().startsWith("GOCSPX-"),
  });
}
