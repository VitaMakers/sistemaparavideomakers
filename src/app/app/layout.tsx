import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Topbar from "@/components/Topbar";

const capPorPlano: Record<string, number> = {
  gratis: 5,
  essencial: 50,
  pro: 120,
  studio: 500,
};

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
    .select("tenants(nome, slug, plano, storage_usado_bytes)")
    .limit(1);
  const tenant = (membros?.[0]?.tenants ?? null) as {
    nome: string;
    slug: string;
    plano: string;
    storage_usado_bytes: number;
  } | null;

  const estudio = tenant?.nome ?? "Meu estúdio";
  const inicial = estudio.trim().charAt(0).toUpperCase() || "L";
  const usadoGb = Math.round(((tenant?.storage_usado_bytes ?? 0) / 1e9) * 10) / 10;
  const capGb = capPorPlano[tenant?.plano ?? "gratis"] ?? 5;

  return (
    <div className="min-h-screen bg-bg">
      <Topbar
        estudio={estudio}
        inicial={inicial}
        slug={tenant?.slug ?? null}
        usadoGb={usadoGb}
        capGb={capGb}
        sair={sair}
      />
      <main>{children}</main>
    </div>
  );
}
