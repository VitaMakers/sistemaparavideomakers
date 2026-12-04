import type { Metadata } from "next";
import { siteOuNada } from "@/components/site/dados";
import { SecaoContato } from "@/components/site/Blocos";

export const metadata: Metadata = { title: "Contato" };

export default async function Contato({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const dados = await siteOuNada(slug);
  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 pt-8 md:px-10 md:pt-14">
      <SecaoContato dados={dados} titulo="Contato" texto="" />
    </div>
  );
}
