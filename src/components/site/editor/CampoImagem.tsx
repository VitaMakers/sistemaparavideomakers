"use client";
/* eslint-disable @next/next/no-img-element */

import { useId, useState } from "react";
import { urlMidia } from "@/lib/midia";
import { enviarImagem } from "./envio";

export default function CampoImagem({
  estudioId,
  rotulo,
  valor,
  onChange,
  contida,
}: {
  estudioId: string;
  rotulo: string;
  valor: string | null;
  onChange: (chave: string | null) => void;
  contida?: boolean;
}) {
  const id = useId();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function escolher(ev: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = ev.target.files?.[0];
    ev.target.value = "";
    if (!arquivo) return;
    setErro("");
    setEnviando(true);
    try {
      onChange(await enviarImagem(estudioId, arquivo));
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível enviar a imagem.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div>
      <span className="rotulo">{rotulo}</span>
      <div className="flex flex-wrap items-center gap-4">
        {valor && (
          <img
            src={urlMidia(valor)}
            alt=""
            className={`h-24 w-32 rounded-xl border border-line bg-panel-2 ${contida ? "object-contain p-2" : "object-cover"}`}
          />
        )}
        <div className="flex flex-wrap gap-2">
          <label htmlFor={id} className={`botao claro cursor-pointer ${enviando ? "pointer-events-none opacity-50" : ""}`}>
            {enviando ? "Enviando…" : valor ? "Trocar imagem" : "Enviar imagem"}
          </label>
          <input id={id} type="file" accept="image/*" className="sr-only" onChange={escolher} disabled={enviando} />
          {valor && !enviando && (
            <button type="button" className="botao perigo" onClick={() => onChange(null)}>Remover</button>
          )}
        </div>
      </div>
      {erro && <p role="alert" className="mt-2 text-sm text-[#b3261e]">{erro}</p>}
    </div>
  );
}
