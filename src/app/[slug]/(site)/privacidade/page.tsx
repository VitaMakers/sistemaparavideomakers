import type { Metadata } from "next";
import Juridico from "@/components/site/Juridico";

export const metadata: Metadata = { title: "Política de privacidade" };

export default async function Privacidade({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <Juridico slug={slug} qual="privacidade" titulo="Política de privacidade" />;
}
