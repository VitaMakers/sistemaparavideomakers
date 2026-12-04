"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ContatoForm({ estudio }: { estudio: string }) {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [whats, setWhats] = useState("");
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState<"" | "enviando" | "ok" | "erro">("");

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    if (!nome.trim() || !texto.trim() || estado === "enviando") return;
    setEstado("enviando");
    const supabase = createClient();
    const { data, error } = await supabase.rpc("mensagem_enviar", {
      p_estudio: estudio,
      p_nome: nome,
      p_email: email,
      p_whatsapp: whats,
      p_texto: texto,
    });
    if (error || data !== true) {
      setEstado("erro");
      return;
    }
    setEstado("ok");
    setNome(""); setEmail(""); setWhats(""); setTexto("");
  }

  if (estado === "ok") {
    return (
      <div role="status" className="flex flex-col items-start gap-4 py-6">
        <p className="font-head text-2xl">Mensagem enviada.</p>
        <p className="text-muted">Obrigado pelo contato. A resposta chega pelo e-mail ou WhatsApp que você informou.</p>
        <button type="button" className="botao claro" onClick={() => setEstado("")}>Enviar outra mensagem</button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      <div>
        <label className="rotulo" htmlFor="ct-nome">Seu nome</label>
        <input id="ct-nome" className="campo" value={nome} onChange={(e) => setNome(e.target.value)} required maxLength={120} autoComplete="name" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="rotulo" htmlFor="ct-email">E-mail</label>
          <input id="ct-email" type="email" className="campo" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={160} autoComplete="email" />
        </div>
        <div>
          <label className="rotulo" htmlFor="ct-whats">WhatsApp</label>
          <input id="ct-whats" type="tel" className="campo" value={whats} onChange={(e) => setWhats(e.target.value)} maxLength={30} autoComplete="tel" />
        </div>
      </div>
      <div>
        <label className="rotulo" htmlFor="ct-texto">Mensagem</label>
        <textarea id="ct-texto" className="campo" value={texto} onChange={(e) => setTexto(e.target.value)} required maxLength={2000} />
      </div>
      {estado === "erro" && (
        <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">Não foi possível enviar agora. Tente de novo em instantes.</p>
      )}
      <div>
        <button type="submit" className="botao" disabled={estado === "enviando"}>
          {estado === "enviando" ? "Enviando…" : "Enviar mensagem"}
        </button>
      </div>
    </form>
  );
}
