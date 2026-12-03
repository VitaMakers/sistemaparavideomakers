import { createClient } from "@/lib/supabase/server";
import PageHeader from "@/components/PageHeader";

const capPorPlano: Record<string, number> = { gratis: 5, essencial: 50, pro: 120, studio: 500 };
const planoLabel: Record<string, string> = {
  gratis: "Grátis",
  essencial: "Essencial",
  pro: "Pro",
  studio: "Estúdio",
};

const itens = [
  ["Galerias", "Padrões de prazo, marca d’água, download e visual das próximas galerias."],
  ["Pagamentos", "Chave Pix, cartão, boleto e moeda da loja."],
  ["WhatsApp", "Mensagens automáticas de entrega, lembrete e cobrança."],
  ["Site", "Idiomas, redirecionamentos e exibição do site."],
  ["SEO", "Títulos, descrições e endereços de todas as páginas de uma vez."],
  ["Análises", "Visitas, origem do tráfego e códigos de rastreamento."],
  ["Contratos", "Modelos, cláusulas padrão e assinatura do estúdio."],
  ["Notificações", "O que avisa você: seleção pronta, Pix recebido, novo comentário."],
  ["Integrações", "Códigos e widgets de outros serviços."],
  ["Jurídico", "Política de privacidade, cookies e termos de uso."],
  ["Equipe", "Convide assistentes e defina o que cada um acessa."],
  ["Perfil", "Seus dados, senha e acesso à conta."],
];

export default async function Ajustes() {
  const supabase = await createClient();
  const { data: membros } = await supabase
    .from("tenant_members")
    .select("tenants(nome, slug, dominio, plano, storage_usado_bytes)")
    .limit(1);
  const tenant = (membros?.[0]?.tenants ?? null) as {
    nome: string;
    slug: string;
    dominio: string | null;
    plano: string;
    storage_usado_bytes: number;
  } | null;

  const plano = tenant?.plano ?? "gratis";
  const capGb = capPorPlano[plano] ?? 5;
  const usadoGb = Math.round(((tenant?.storage_usado_bytes ?? 0) / 1e9) * 10) / 10;
  const pct = Math.min(100, Math.round((usadoGb / capGb) * 100));
  const endereco = tenant?.dominio ?? (tenant?.slug ? `${tenant.slug}.luma.art` : "seuestudio.luma.art");

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-7 px-5 py-10 md:px-8">
      <PageHeader eyebrow={tenant?.nome ?? "Meu estúdio"} titulo="Ajustes" />

      <div className="flex flex-wrap gap-5">
        <div className="flex min-w-0 flex-1 basis-80 flex-col gap-4 rounded-2xl bg-ink p-7 text-[#f5f3ee]">
          <div className="text-[0.7rem] uppercase tracking-[0.22em] text-warm">Seu plano</div>
          <div className="font-head text-4xl leading-none">
            {planoLabel[plano] ?? plano} · {capGb} GB
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-xs text-white/70">
              <span>Armazenamento usado</span>
              <span>
                {usadoGb} de {capGb} GB
              </span>
            </div>
            <div className="h-1 rounded-full bg-white/20">
              <div className="h-1 rounded-full bg-[#f5f3ee]" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <span className="mt-1 self-start rounded-full bg-[#f5f3ee] px-5 py-3 text-sm font-medium text-ink">
            Ver planos
          </span>
        </div>

        <div className="flex min-w-0 flex-1 basis-72 flex-col justify-between gap-3.5 rounded-2xl border border-line bg-panel p-7">
          <div className="text-[0.7rem] uppercase tracking-[0.22em] text-muted">Endereço</div>
          <div className="font-head text-3xl leading-tight">{endereco}</div>
          <div className="text-sm font-semibold text-accent">
            {tenant?.dominio ? "Domínio próprio conectado" : "Endereço Luma ativo"}
          </div>
          <span className="mt-1 self-start rounded-full border border-ink px-5 py-3 text-sm">
            Gerenciar domínio
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-accent px-7 py-6 text-[#f5f3ee]">
        <div>
          <div className="font-head text-2xl">Indique um colega e ganhe um mês</div>
          <div className="mt-1 text-sm text-white/80">
            Cada estúdio que assinar pelo seu link rende um mês grátis para vocês dois.
          </div>
        </div>
        <span className="rounded-full bg-[#f5f3ee] px-5 py-3 text-sm font-medium text-ink">
          Copiar meu link
        </span>
      </div>

      <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
        {itens.map(([nome, desc]) => (
          <div key={nome} className="flex min-h-[112px] flex-col gap-2 bg-panel px-6 py-6">
            <span className="font-head text-xl">{nome}</span>
            <span className="text-[0.82rem] leading-relaxed text-muted">{desc}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
