import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { paragrafos } from "./blocos";

// Termos de uso ou política de privacidade escritos pelo estúdio.
export default async function Juridico({ slug, qual, titulo }: { slug: string; qual: "termos" | "privacidade"; titulo: string }) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("site_juridico", { p_slug: slug, p_qual: qual });
  const texto = typeof data === "string" ? data.trim() : "";
  if (!texto) notFound();

  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 pt-8 md:px-10 md:pt-14">
      <div className="mx-auto max-w-[760px]">
        <h1 className="font-head text-[clamp(36px,5.4vw,80px)] leading-[0.98]">{titulo}</h1>
        <div className="mt-10 flex flex-col gap-5 text-[1.05rem] leading-[1.75]">
          {paragrafos(texto).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
        </div>
      </div>
    </div>
  );
}
