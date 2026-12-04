import Link from "next/link";

export const metadata = {
  title: "Política de Privacidade — Tona",
  description: "Como a Tona coleta, usa e protege seus dados, incluindo os dados da sua Agenda do Google.",
};

const ATUALIZADO = "4 de dezembro de 2026";

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-xl font-medium tracking-tight text-ink">{titulo}</h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-muted">{children}</div>
    </section>
  );
}

export default function Privacidade() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 md:py-24">
      <Link href="/" className="text-sm text-muted hover:text-ink">← Voltar</Link>
      <h1 className="mt-6 font-head text-4xl md:text-5xl">Política de Privacidade</h1>
      <p className="mt-3 text-sm text-muted">Última atualização: {ATUALIZADO}</p>

      <Secao titulo="Quem somos">
        <p>
          A Tona é uma plataforma de gestão para fotógrafos e videomakers (galerias, agenda, financeiro e site),
          operada pela VitaMakers. Esta política explica quais dados tratamos, para quê, e quais são os seus direitos.
        </p>
      </Secao>

      <Secao titulo="Dados que coletamos">
        <p>Para funcionar, a Tona trata:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Dados de conta:</strong> nome, e-mail e dados de acesso do seu estúdio.</li>
          <li><strong>Dados do seu trabalho:</strong> galerias, fotos, projetos, compromissos da agenda, lançamentos financeiros e o conteúdo do seu site.</li>
          <li><strong>Dados dos seus clientes</strong> que você cadastra (nome, contato) para gerenciar trabalhos e enviar lembretes.</li>
          <li><strong>Dados da sua Agenda do Google</strong>, apenas se você escolher conectá-la (veja a seção específica abaixo).</li>
        </ul>
      </Secao>

      <Secao titulo="Dados da Agenda do Google">
        <p>
          Se você conectar sua conta Google, a Tona acessa seus compromissos para exibi-los na sua agenda e no painel,
          e para refletir no Google os compromissos que você criar, editar ou excluir na Tona. Lemos de cada evento:
          título, data e hora, local, descrição e cor, das agendas que você mantém visíveis.
        </p>
        <p>
          O uso e a transferência, pela Tona, das informações recebidas das APIs do Google obedecem à{" "}
          <a className="text-ink underline" href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">
            Política de Dados do Usuário dos Serviços de API do Google
          </a>
          , incluindo os requisitos de Uso Limitado. Não usamos esses dados para publicidade e não os vendemos.
        </p>
        <p>
          Você pode desconectar o Google a qualquer momento na tela de Agenda. Ao desconectar, revogamos o acesso e
          removemos da Tona os compromissos que haviam sido puxados do Google.
        </p>
      </Secao>

      <Secao titulo="Como usamos os dados">
        <p>
          Usamos os dados apenas para operar a Tona: mostrar sua agenda e seu financeiro, gerar seu site e suas
          galerias, enviar lembretes aos seus clientes quando você pedir e manter sua conta segura. Não vendemos seus
          dados nem os usamos para publicidade.
        </p>
      </Secao>

      <Secao titulo="Com quem compartilhamos">
        <p>
          Não vendemos dados. Compartilhamos o mínimo necessário com provedores que viabilizam o serviço, agindo como
          operadores: hospedagem e banco de dados (Supabase, Vercel) e, quando você conecta, o Google (Agenda). Cada um
          trata os dados somente para prestar o serviço à Tona.
        </p>
      </Secao>

      <Secao titulo="Armazenamento e segurança">
        <p>
          Seus dados ficam em servidores dos nossos provedores de infraestrutura, com acesso restrito e isolamento por
          estúdio. Adotamos medidas técnicas para proteger as informações, mas nenhum sistema é 100% infalível.
        </p>
      </Secao>

      <Secao titulo="Retenção e exclusão">
        <p>
          Mantemos seus dados enquanto sua conta estiver ativa. Você pode solicitar a exclusão da sua conta e dos seus
          dados a qualquer momento pelo contato abaixo. Os dados da Agenda do Google são removidos assim que você
          desconecta a integração.
        </p>
      </Secao>

      <Secao titulo="Seus direitos">
        <p>
          Conforme a LGPD, você pode acessar, corrigir, portar ou excluir seus dados, além de revogar consentimentos.
          Para exercer esses direitos, fale com a gente pelo contato abaixo.
        </p>
      </Secao>

      <Secao titulo="Contato">
        <p>
          Dúvidas sobre esta política ou sobre seus dados? Escreva para{" "}
          <a className="text-ink underline" href="mailto:contato@vitamakers.com.br">contato@vitamakers.com.br</a>.
        </p>
      </Secao>

      <p className="mt-12 text-sm text-muted">
        Veja também os nossos <Link href="/termos" className="text-ink underline">Termos de Uso</Link>.
      </p>
    </main>
  );
}
