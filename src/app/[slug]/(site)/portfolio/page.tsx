import type { Metadata } from "next";
import { siteOuNada } from "@/components/site/dados";
import { GradeGalerias } from "@/components/site/Blocos";

export const metadata: Metadata = { title: "Portfólio" };

export default async function Portfolio({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const dados = await siteOuNada(slug);

  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 pt-8 md:px-10 md:pt-14">
      <h1 className="font-head text-[clamp(40px,6.5vw,104px)] leading-[0.95]">
        <span className="fat">Portfólio.</span>
      </h1>
      <div className="mt-10 md:mt-16">
        {dados.galerias.length ? (
          <GradeGalerias dados={dados} />
        ) : (
          <p className="rounded-2xl bg-panel-2 px-6 py-10 text-center text-muted">Ainda não há trabalhos publicados aqui.</p>
        )}
      </div>
    </div>
  );
}
