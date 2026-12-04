import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { tamanho } from "@/lib/formato";
import Topbar from "@/components/Topbar";
import SubNav from "@/components/painel/SubNav";
import { TIPOS_AVISO, tiposLigados, type Aviso } from "@/components/painel/avisos";

async function sair() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/entrar");
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");

  const { data: membros } = await supabase
    .from("tenant_members")
    .select("tenants(nome, slug, storage_usado_bytes, avisos)")
    .limit(1);
  const tenant = (membros?.[0]?.tenants ?? null) as unknown as {
    nome: string;
    slug: string;
    storage_usado_bytes: number;
    avisos: Record<string, unknown> | null;
  } | null;

  const estudio = tenant?.nome ?? "Meu estúdio";
  const inicial = estudio.trim().charAt(0).toUpperCase() || "T";
  const usado = tenant?.storage_usado_bytes ?? 0;

  // Avisos do sininho: só os tipos que o estúdio deixou ligados em Ajustes.
  const ligados = tiposLigados(tenant?.avisos);
  let avisos: Aviso[] = [];
  let naoLidas = 0;
  if (tenant && ligados.length > 0) {
    const todos = ligados.length === TIPOS_AVISO.length;
    let lista = supabase
      .from("atividades")
      .select("id, tipo, texto, link, lida, criado_em")
      .order("criado_em", { ascending: false })
      .limit(20);
    let conta = supabase.from("atividades").select("id", { count: "exact", head: true }).eq("lida", false);
    if (!todos) {
      lista = lista.in("tipo", ligados);
      conta = conta.in("tipo", ligados);
    }
    const [a, c] = await Promise.all([lista, conta]);
    avisos = (a.data ?? []) as Aviso[];
    naoLidas = c.count ?? avisos.filter((x) => !x.lida).length;
  }

  return (
    <div className="min-h-screen bg-bg">
      <Topbar
        estudio={estudio}
        inicial={inicial}
        email={user.email ?? ""}
        slug={tenant?.slug ?? null}
        usado={usado > 0 ? tamanho(usado) : null}
        avisos={avisos}
        naoLidas={naoLidas}
        tiposAviso={ligados}
        sair={sair}
      />
      <SubNav />
      <main>{children}</main>
    </div>
  );
}
