import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// Primeiros pedaços de caminho que NÃO são o site de um estúdio:
// são partes compartilhadas do sistema e funcionam igual em qualquer domínio.
const GLOBAIS = new Set(["app", "entrar", "g", "pedido", "avaliar", "api", "_next", "home", "privacidade", "termos", "favicon.ico"]);

// Hosts do próprio sistema (não são domínio próprio de ninguém).
function ehHostDoApp(host: string): boolean {
  if (host === "localhost" || host === "127.0.0.1") return true;
  if (host.endsWith(".vercel.app")) return true;
  try {
    const app = process.env.NEXT_PUBLIC_APP_URL;
    if (app && new URL(app).hostname.toLowerCase() === host) return true;
  } catch {
    /* NEXT_PUBLIC_APP_URL ausente ou inválido */
  }
  return false;
}

// Lembra, por pouco tempo, de quem é cada domínio, para não consultar o banco
// em toda visita. Guarda também os que não existem (valor null).
const cache = new Map<string, { slug: string | null; ate: number }>();
const VALIDADE = 60_000; // 1 minuto

async function slugDoDominio(host: string): Promise<string | null> {
  const agora = Date.now();
  const lembrado = cache.get(host);
  if (lembrado && lembrado.ate > agora) return lembrado.slug;

  let slug: string | null = null;
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const r = await fetch(`${url}/rest/v1/rpc/resolver_dominio`, {
      method: "POST",
      headers: { apikey: chave, Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_host: host }),
      cache: "no-store",
    });
    if (r.ok) {
      const dado = (await r.json()) as string | null;
      slug = typeof dado === "string" && dado ? dado : null;
    }
  } catch {
    /* sem rede: trata como não encontrado nesta volta */
  }
  cache.set(host, { slug, ate: agora + VALIDADE });
  return slug;
}

export async function middleware(request: NextRequest) {
  const host = (request.headers.get("host") || "").split(":")[0].toLowerCase();

  // Domínio do sistema: fluxo normal (sessão + proteção do painel).
  if (ehHostDoApp(host)) return updateSession(request);

  // Num domínio próprio, as partes compartilhadas seguem normais.
  const primeiro = request.nextUrl.pathname.split("/")[1];
  if (GLOBAIS.has(primeiro)) return updateSession(request);

  // Descobre de quem é o domínio e serve o site daquele estúdio na raiz.
  const slug = await slugDoDominio(host);
  if (!slug) return updateSession(request);

  const url = request.nextUrl.clone();
  const p = request.nextUrl.pathname;
  url.pathname = `/${slug}${p === "/" ? "" : p}`;

  const headers = new Headers(request.headers);
  headers.set("x-tona-dominio", host);
  return NextResponse.rewrite(url, { request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
