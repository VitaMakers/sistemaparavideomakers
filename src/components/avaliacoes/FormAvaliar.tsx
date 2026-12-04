"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { EscolherNota } from "./Estrelas";

export default function FormAvaliar({ slug, estudio }: { slug: string; estudio: string }) {
  const [nome, setNome] = useState("");
  const [nota, setNota] = useState(0);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [enviada, setEnviada] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return setErro("Escreva o seu nome.");
    if (nota < 1) return setErro("Escolha de 1 a 5 estrelas.");
    setEnviando(true);
    setErro("");
    const supabase = createClient();
    const { data, error } = await supabase.rpc("avaliacao_enviar", {
      p_estudio: slug,
      p_nome: nome.trim(),
      p_nota: nota,
      p_texto: texto.trim(),
    });
    setEnviando(false);
    if (error || data !== true) {
      setErro("Não foi possível enviar agora. Tente de novo em instantes.");
      return;
    }
    setEnviada(true);
  }

  if (enviada) {
    return (
      <div className="quadro text-center" role="status">
        <h2 className="font-head text-2xl">Avaliação enviada</h2>
        <p className="mt-2 text-[15px] text-muted">Obrigado por contar como foi a sua experiência com {estudio}.</p>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="quadro flex flex-col gap-5" noValidate>
      <div>
        <span className="rotulo" id="av-nota">Sua nota</span>
        <EscolherNota valor={nota} aoMudar={(n) => { setNota(n); setErro(""); }} rotulo="Sua nota, de 1 a 5 estrelas" />
      </div>
      <div>
        <label className="rotulo" htmlFor="av-nome">Seu nome</label>
        <input id="av-nome" className="campo" maxLength={120} autoComplete="name" required value={nome} onChange={(e) => { setNome(e.target.value); setErro(""); }} />
      </div>
      <div>
        <label className="rotulo" htmlFor="av-texto">Conte como foi (opcional)</label>
        <textarea id="av-texto" className="campo" maxLength={1000} value={texto} onChange={(e) => setTexto(e.target.value)} />
      </div>
      {erro && <p className="text-sm text-[#b3261e]" role="alert">{erro}</p>}
      <button type="submit" className="botao self-start" disabled={enviando}>
        {enviando ? "Enviando..." : "Enviar avaliação"}
      </button>
    </form>
  );
}
