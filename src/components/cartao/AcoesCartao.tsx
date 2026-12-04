"use client";

import { useState } from "react";
import { foneBR } from "@/lib/formato";

// Texto de um campo do arquivo de contato: escapa o que o formato exige.
function esc(t: string): string {
  return t.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\;");
}

export default function AcoesCartao({
  nome,
  cargo,
  telefone,
  email,
  cidade,
  slug,
}: {
  nome: string;
  cargo: string;
  telefone: string; // telefone do cartão ou o WhatsApp
  email: string;
  cidade: string;
  slug: string;
}) {
  const [aviso, setAviso] = useState("");

  function salvarContato() {
    const site = `${window.location.origin}/${slug}`;
    const fone = foneBR(telefone);
    const linhas = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `N:${esc(nome)};;;;`,
      `FN:${esc(nome)}`,
      `ORG:${esc(nome)}`,
      cargo.trim() ? `TITLE:${esc(cargo.trim())}` : "",
      fone ? `TEL;TYPE=CELL:+${fone}` : "",
      email.trim() ? `EMAIL;TYPE=INTERNET:${esc(email.trim())}` : "",
      cidade.trim() ? `ADR;TYPE=WORK:;;;${esc(cidade.trim())};;;` : "",
      `URL:${site}`,
      "END:VCARD",
    ].filter(Boolean);
    const blob = new Blob([linhas.join("\r\n") + "\r\n"], { type: "text/vcard;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}.vcf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function compartilhar() {
    const url = window.location.href;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: nome, text: `Cartão de visita de ${nome}`, url });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return; // a pessoa desistiu
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setAviso("Link copiado");
    } catch {
      setAviso(url);
    }
    setTimeout(() => setAviso(""), 4000);
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <div className="grid w-full grid-cols-2 gap-2.5">
        <button type="button" onClick={salvarContato} className="botao claro min-h-[48px]">
          Salvar contato
        </button>
        <button type="button" onClick={compartilhar} className="botao claro min-h-[48px]">
          Compartilhar
        </button>
      </div>
      <div className="min-h-[1.25rem] break-all text-sm text-muted" role="status" aria-live="polite">
        {aviso}
      </div>
    </div>
  );
}
