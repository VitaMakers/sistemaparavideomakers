import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { MARCA } from "@/lib/marca";

export const metadata = { title: "Ajuda" };

type Guia = { id: string; titulo: string; resumo: string; passos: string[]; ir: { href: string; texto: string } };

const guias: Guia[] = [
  {
    id: "galeria",
    titulo: "Criar uma galeria e subir fotos",
    resumo: "A galeria é onde ficam as fotos e os vídeos de um trabalho.",
    passos: [
      "Em Galerias, toque em Nova galeria.",
      "Dê um nome ao trabalho e, se quiser, escreva o nome do cliente.",
      "Arraste as fotos e os vídeos para a área de envio, ou toque nela para escolher os arquivos.",
      "Se o trabalho for grande, separe os arquivos em pastas (por exemplo: cerimônia, festa).",
      "O que você apagar vai para a Lixeira, que fica no menu da sua conta, no canto de cima.",
    ],
    ir: { href: "/app", texto: "Abrir Galerias" },
  },
  {
    id: "publicar",
    titulo: "Publicar e mandar o link para o cliente",
    resumo: "Enquanto não for publicada, só você vê a galeria.",
    passos: [
      "Abra a galeria e ligue a publicação.",
      "Decida se o cliente precisa de senha, até que dia o link vale, se pode baixar os arquivos e se as fotos aparecem com marca d'água.",
      "Copie o link e mande para o cliente pelo WhatsApp ou por e-mail.",
      "Para tirar a galeria do ar, basta desligar a publicação. O link para de abrir na hora.",
    ],
    ir: { href: "/app", texto: "Abrir Galerias" },
  },
  {
    id: "favoritas",
    titulo: "Receber as fotos favoritas do cliente",
    resumo: "Para o cliente escolher as fotos que vão para o álbum ou para o tratamento.",
    passos: [
      "Na galeria, escolha o tipo Seleção.",
      "Se quiser, defina quantas fotos o cliente pode escolher.",
      "Publique e mande o link. O cliente marca as favoritas e envia a escolha.",
      "Quando ele enviar, você recebe um aviso no sininho e vê a lista de favoritas dentro da galeria.",
    ],
    ir: { href: "/app", texto: "Abrir Galerias" },
  },
  {
    id: "vender",
    titulo: "Vender fotos com Pix",
    resumo: "O cliente paga direto para a sua chave Pix. O sistema não recebe nem segura o dinheiro.",
    passos: [
      "Em Ajustes, na parte Pix, cadastre a chave, o nome do recebedor e a cidade. Use o teste de R$ 1,00 para conferir no aplicativo do banco.",
      "Na galeria, escolha o tipo Venda e defina o preço por foto.",
      "O cliente escolhe as fotos e recebe um código Pix copia e cola com o valor do pedido.",
      "Confira no seu banco se o dinheiro caiu. O sistema não consegue ver a sua conta.",
      "Na Loja, abra o pedido e confirme o pagamento. Só depois disso o cliente consegue baixar o que comprou.",
    ],
    ir: { href: "/app/ajustes#pix", texto: "Cadastrar a chave Pix" },
  },
  {
    id: "site",
    titulo: "Montar o seu site",
    resumo: "Seu site fica no endereço que você escolheu em Ajustes.",
    passos: [
      "Em Site, crie as páginas (início, sobre, contato e as que mais quiser).",
      "Monte cada página com blocos: textos, fotos, galerias e formulário de contato.",
      "Escolha o tema, as cores e a letra.",
      "Se quiser, escreva no blog.",
      "Use o botão Ver meu site, no alto da tela, para conferir como ficou.",
      "As mensagens enviadas pelo formulário de contato chegam em Ajustes, em Mensagens do site.",
    ],
    ir: { href: "/app/site", texto: "Abrir Site" },
  },
  {
    id: "loja",
    titulo: "Loja",
    resumo: "Para vender produtos e serviços, como álbuns, quadros e pacotes de ensaio.",
    passos: [
      "Cadastre a chave Pix em Ajustes, se ainda não cadastrou.",
      "Em Loja, crie os produtos com nome, preço e foto.",
      "O comprador faz o pedido no seu site e recebe o código Pix para pagar.",
      "Confira o pagamento no seu banco e marque o pedido como pago na Loja.",
      "A entrega do produto é combinada entre você e o cliente.",
    ],
    ir: { href: "/app/loja", texto: "Abrir Loja" },
  },
  {
    id: "historias",
    titulo: "Histórias",
    resumo: "Uma sequência de fotos e vídeos em pé, feita para ver no celular.",
    passos: [
      "Em Histórias, crie uma história e dê um título.",
      "Envie as fotos e os vídeos e coloque na ordem que quiser.",
      "Publique e copie o link para mandar ao cliente ou colocar nas suas redes.",
    ],
    ir: { href: "/app/historias", texto: "Abrir Histórias" },
  },
  {
    id: "cartao",
    titulo: "Cartão",
    resumo: "Uma página com os seus contatos, para substituir o cartão de visita.",
    passos: [
      "Em Cartão, confira os contatos e as redes que vão aparecer.",
      "Copie o link ou baixe o código QR.",
      "Coloque o QR em impressos, no orçamento ou na tela do celular para o cliente apontar a câmera.",
    ],
    ir: { href: "/app/cartao", texto: "Abrir Cartão" },
  },
  {
    id: "avaliacoes",
    titulo: "Avaliações",
    resumo: "O que os clientes dizem sobre o seu trabalho.",
    passos: [
      "O cliente deixa uma nota e um comentário a partir da galeria dele.",
      "Você recebe um aviso no sininho.",
      "Em Avaliações, leia e aprove as que quiser mostrar.",
      "Só as avaliações aprovadas aparecem no seu site.",
    ],
    ir: { href: "/app/avaliacoes", texto: "Abrir Avaliações" },
  },
  {
    id: "agenda",
    titulo: "Agenda",
    resumo: "Seus ensaios, eventos e reuniões em um lugar só.",
    passos: [
      "Em Agenda, toque em Novo compromisso e preencha o dia, a hora, o local e o cliente.",
      "Se já existir uma galeria desse trabalho, escolha a galeria para ligar as duas coisas.",
      "Use Lembrar cliente no WhatsApp para abrir a conversa com a mensagem pronta. O envio é feito por você: o sistema não manda mensagens sozinho.",
      "Use Adicionar ao meu calendário para baixar um arquivo que abre no calendário do celular ou do computador.",
      "Depois do trabalho, marque o compromisso como feito.",
    ],
    ir: { href: "/app/agenda", texto: "Abrir Agenda" },
  },
  {
    id: "numeros",
    titulo: "Análises e avisos",
    resumo: "Para acompanhar o movimento.",
    passos: [
      "Em Análises, veja quantas pessoas abriram o site, as galerias, a loja, as histórias e o cartão nos últimos 7, 30 ou 90 dias.",
      "As visitas feitas por você, com a sua conta aberta, não entram na conta.",
      "O sininho, no alto da tela, avisa sobre favoritas enviadas, pedidos, avaliações e mensagens do site.",
      "Em Ajustes, na parte Avisos, você escolhe o que quer ver no sininho.",
    ],
    ir: { href: "/app/analises", texto: "Abrir Análises" },
  },
];

export default function Ajuda() {
  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <PageHeader eyebrow="Ajuda" titulo={`Como usar o ${MARCA}`} />
      <p className="mt-5 max-w-2xl text-muted">
        Um guia rápido de cada parte do sistema, em passos. Escolha o assunto.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
        <nav aria-label="Assuntos" className="lg:sticky lg:top-28 lg:self-start">
          <ul className="-mx-5 flex gap-2 overflow-x-auto px-5 no-scrollbar lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0">
            {guias.map((g) => (
              <li key={g.id}>
                <a
                  href={`#${g.id}`}
                  className="block whitespace-nowrap rounded-full px-4 py-2 text-sm text-muted ring-1 ring-line transition hover:text-ink lg:whitespace-normal lg:rounded-xl lg:ring-0 lg:hover:bg-panel-2"
                >
                  {g.titulo}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-6">
          {guias.map((g) => (
            <section key={g.id} id={g.id} className="quadro scroll-mt-40 md:scroll-mt-28" aria-labelledby={`t-${g.id}`}>
              <h2 id={`t-${g.id}`} className="font-head text-2xl">
                {g.titulo}
              </h2>
              <p className="mt-1.5 text-sm text-muted">{g.resumo}</p>
              <ol className="mt-5 flex flex-col gap-3">
                {g.passos.map((p, i) => (
                  <li key={i} className="flex gap-3.5 leading-relaxed">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full bg-panel-2 text-xs font-medium tabular-nums text-muted"
                    >
                      {i + 1}
                    </span>
                    <span>
                      <span className="sr-only">Passo {i + 1}: </span>
                      {p}
                    </span>
                  </li>
                ))}
              </ol>
              <Link href={g.ir.href} className="botao claro mt-6">
                {g.ir.texto}
              </Link>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
