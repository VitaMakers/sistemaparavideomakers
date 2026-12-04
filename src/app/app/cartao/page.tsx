import { estudioAtual } from "@/lib/estudio";
import PageHeader from "@/components/PageHeader";
import FormCartao from "@/components/cartao/FormCartao";
import LinkPublico from "@/components/cartao/LinkPublico";
import { lerCartao } from "@/components/cartao/dados";

export const metadata = { title: "Cartão de visita" };

export default async function Cartao() {
  const { estudio } = await estudioAtual();

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <PageHeader eyebrow="Seu link para a bio" titulo="Cartão de visita" />

      <section className="quadro mt-8 flex flex-col gap-4">
        <div>
          <h2 className="font-head text-2xl">Endereço do cartão</h2>
          <p className="mt-1 text-sm text-muted">
            Coloque este link na bio das redes sociais ou imprima o código QR.
          </p>
        </div>
        <LinkPublico
          caminho={`/${estudio.slug}/cartao`}
          textoWhats="Meu cartão de visita:"
          nomeArquivo={`cartao-${estudio.slug}`}
        />
      </section>

      <div className="mt-8">
        <FormCartao
          inicial={{
            id: estudio.id,
            slug: estudio.slug,
            nome: estudio.nome,
            bio: estudio.bio ?? "",
            cidade: estudio.cidade ?? "",
            whatsapp: estudio.whatsapp ?? "",
            email: estudio.email_contato ?? "",
            instagram: estudio.instagram ?? "",
            facebook: estudio.facebook ?? "",
            youtube: estudio.youtube ?? "",
            tiktok: estudio.tiktok ?? "",
            logo: estudio.logo_chave,
            extra: lerCartao(estudio.cartao),
          }}
        />
      </div>
    </div>
  );
}
