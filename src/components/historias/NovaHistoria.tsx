"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { paraSlug } from "@/lib/formato";

export default function NovaHistoria({ estudioId, abertoDeInicio = false }: { estudioId: string; abertoDeInicio?: boolean }) {
  const router = useRouter();
  const [aberto, setAberto] = useState(abertoDeInicio);
  const [titulo, setTitulo] = useState("");
  const [criando, setCriando] = useState(false);
  const [erro, setErro] = useState("");

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    const t = titulo.trim();
    if (!t) return setErro("Dê um título para a história.");
    setCriando(true);
    setErro("");
    const supabase = createClient();
    const base = paraSlug(t) || "historia";
    const { data: usados, error: erroLista } = await supabase.from("historias").select("slug").like("slug", `${base}%`);
    if (erroLista) {
      setCriando(false);
      return setErro("Não foi possível criar a história. Tente de novo.");
    }
    const ocupados = new Set((usados ?? []).map((h) => h.slug as string));
    let slug = base;
    for (let n = 2; ocupados.has(slug); n++) slug = `${base.slice(0, 55)}-${n}`;

    const { data, error } = await supabase
      .from("historias")
      .insert({ tenant_id: estudioId, titulo: t.slice(0, 120), slug })
      .select("id")
      .single();
    if (error || !data) {
      setCriando(false);
      return setErro("Não foi possível criar a história. Tente de novo.");
    }
    router.push(`/app/historias/${data.id}`);
    router.refresh();
  }

  if (!aberto) {
    return (
      <button type="button" className="pilula" onClick={() => setAberto(true)}>
        Nova história<i>↗</i>
      </button>
    );
  }

  return (
    <form onSubmit={criar} className="flex w-full max-w-md flex-col gap-2">
      <label className="rotulo !mb-0" htmlFor="nh-titulo">Título da nova história</label>
      <div className="flex flex-wrap gap-2">
        <input
          id="nh-titulo"
          className="campo min-w-0 flex-1 basis-52"
          maxLength={120}
          autoFocus
          value={titulo}
          onChange={(e) => {
            setTitulo(e.target.value);
            setErro("");
          }}
        />
        <button type="submit" className="botao" disabled={criando}>
          {criando ? "Criando..." : "Criar"}
        </button>
        {!abertoDeInicio && (
          <button type="button" className="botao claro" onClick={() => setAberto(false)}>
            Cancelar
          </button>
        )}
      </div>
      {erro && <p className="text-sm text-[#b3261e]" role="alert">{erro}</p>}
    </form>
  );
}
