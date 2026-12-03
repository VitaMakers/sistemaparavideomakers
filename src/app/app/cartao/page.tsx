import { createClient } from "@/lib/supabase/server";
import PageHeader, { EmBreve } from "@/components/PageHeader";

export default async function Cartao() {
  const supabase = await createClient();
  const { data: membros } = await supabase
    .from("tenant_members")
    .select("tenants(nome, slug)")
    .limit(1);
  const tenant = (membros?.[0]?.tenants ?? null) as { nome: string; slug: string } | null;
  const endereco = tenant?.slug ? `${tenant.slug}.luma.art/cartao` : "seuestudio.luma.art/cartao";

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-7 px-5 py-10 md:px-8">
      <PageHeader eyebrow={endereco} titulo="Cartão de visita" />
      <EmBreve texto="O cartão digital com WhatsApp, agendamento e redes vai salvar aqui — por enquanto é a prévia do layout." />
      <div className="flex flex-wrap gap-10">
        <div className="min-w-0 flex-[999] basis-[460px] rounded-2xl border border-line bg-panel p-7">
          <div className="font-head text-2xl">Quem é você</div>
          <div className="mt-5 flex flex-col gap-4">
            <div className="h-12 rounded-xl bg-panel-2" />
            <div className="h-12 rounded-xl bg-panel-2" />
            <div className="h-12 rounded-xl bg-panel-2" />
          </div>
        </div>
        <div className="flex min-w-0 flex-1 basis-80 flex-col gap-3">
          <div className="text-[0.7rem] uppercase tracking-[0.22em] text-muted">
            Como aparece no celular
          </div>
          <div className="overflow-hidden rounded-[28px] bg-ink text-[#f5f3ee]">
            <div className="h-56 bg-panel-2/20" />
            <div className="flex flex-col items-center gap-2 px-6 pb-7 pt-6 text-center">
              <div className="font-head text-3xl">{tenant?.nome ?? "Seu nome"}</div>
              <div className="text-[0.7rem] uppercase tracking-[0.22em] text-warm">
                Fotógrafo e storymaker
              </div>
              <div className="mt-3 w-full rounded-full bg-[#f5f3ee] py-3.5 text-sm font-semibold text-ink">
                Chamar no WhatsApp
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
