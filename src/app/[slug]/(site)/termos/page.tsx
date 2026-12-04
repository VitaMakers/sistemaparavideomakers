import type { Metadata } from "next";
import Juridico from "@/components/site/Juridico";

export const metadata: Metadata = { title: "Termos de uso" };

export default async function Termos({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <Juridico slug={slug} qual="termos" titulo="Termos de uso" />;
}
