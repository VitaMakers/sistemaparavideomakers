import Link from "next/link";

export const metadata = {
  title: "Termos de Uso — Tona",
  description: "As regras para usar a Tona.",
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

export default function Termos() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16 md:py-24">
      <Link href="/" className="text-sm text-muted hover:text-ink">← Voltar</Link>
      <h1 className="mt-6 font-head text-4xl md:text-5xl">Termos de Uso</h1>
      <p className="mt-3 text-sm text-muted">Última atualização: {ATUALIZADO}</p>

      <Secao titulo="Sobre a Tona">
        <p>
          A Tona é uma plataforma de gestão para fotógrafos e videomakers, operada pela VitaMakers. Ao criar uma conta
          e usar a Tona, você concorda com estes termos.
        </p>
      </Secao>

      <Secao titulo="Sua conta">
        <p>
          Você é responsável por manter seus dados de acesso em segurança e por tudo o que acontece na sua conta. Os
          dados e conteúdos que você cadastra (galerias, clientes, financeiro, agenda) são seus; a Tona apenas os
          processa para prestar o serviço.
        </p>
      </Secao>

      <Secao titulo="Uso correto">
        <p>
          Você concorda em usar a Tona apenas para fins lícitos e em não tentar prejudicar, sobrecarregar ou acessar
          indevidamente o sistema ou os dados de outros estúdios.
        </p>
      </Secao>

      <Secao titulo="Integração com o Google Agenda">
        <p>
          A conexão com o Google Agenda é opcional e feita por você. O tratamento desses dados segue a nossa{" "}
          <Link href="/privacidade" className="text-ink underline">Política de Privacidade</Link>. Você pode desconectar
          quando quiser.
        </p>
      </Secao>

      <Secao titulo="Disponibilidade e mudanças">
        <p>
          Trabalhamos para manter a Tona disponível e estável, mas o serviço é fornecido &quot;no estado em que se
          encontra&quot;. Podemos ajustar funcionalidades e estes termos ao longo do tempo; mudanças relevantes serão
          comunicadas.
        </p>
      </Secao>

      <Secao titulo="Encerramento">
        <p>
          Você pode encerrar sua conta a qualquer momento. Podemos suspender contas que violem estes termos.
        </p>
      </Secao>

      <Secao titulo="Contato">
        <p>
          Dúvidas? Escreva para{" "}
          <a className="text-ink underline" href="mailto:contato@vitamakers.com.br">contato@vitamakers.com.br</a>.
        </p>
      </Secao>

      <p className="mt-12 text-sm text-muted">
        Veja também a nossa <Link href="/privacidade" className="text-ink underline">Política de Privacidade</Link>.
      </p>
    </main>
  );
}
