"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { linkWhats } from "@/lib/formato";

// Bloco de divulgação de um endereço público: copiar, abrir, mandar no WhatsApp e código QR.
export default function LinkPublico({
  caminho,
  textoWhats,
  nomeArquivo,
  aviso,
}: {
  caminho: string; // começa com "/"
  textoWhats: string; // o endereço é acrescentado no fim
  nomeArquivo: string; // nome do PNG do código QR, sem extensão
  aviso?: string;
}) {
  const [origem, setOrigem] = useState("");
  const [qr, setQr] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [verQr, setVerQr] = useState(false);

  useEffect(() => setOrigem(window.location.origin), []);
  const endereco = origem ? `${origem}${caminho}` : caminho;

  useEffect(() => {
    if (!origem) return;
    let vivo = true;
    QRCode.toDataURL(`${origem}${caminho}`, { margin: 1, width: 720 })
      .then((u) => vivo && setQr(u))
      .catch(() => vivo && setQr(""));
    return () => {
      vivo = false;
    };
  }, [origem, caminho]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(endereco);
    } catch {
      const t = document.createElement("textarea");
      t.value = endereco;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="break-all rounded-xl bg-panel-2 px-4 py-3 text-sm">{endereco}</div>
      {aviso && <p className="text-sm text-muted">{aviso}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="botao" onClick={copiar}>
          {copiado ? "Link copiado" : "Copiar link"}
        </button>
        <a className="botao claro" href={caminho} target="_blank" rel="noopener noreferrer">
          Abrir
        </a>
        <a
          className="botao claro"
          href={linkWhats(null, `${textoWhats} ${endereco}`.trim())}
          target="_blank"
          rel="noopener noreferrer"
        >
          Enviar no WhatsApp
        </a>
        <button type="button" className="botao claro" onClick={() => setVerQr((v) => !v)} aria-expanded={verQr}>
          {verQr ? "Esconder código QR" : "Código QR"}
        </button>
      </div>
      {verQr && qr && (
        <div className="flex flex-wrap items-center gap-5 rounded-xl border border-line p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="Código QR do link" width={160} height={160} className="h-40 w-40 rounded-lg" />
          <div className="flex min-w-0 flex-1 basis-48 flex-col items-start gap-3">
            <p className="text-sm text-muted">
              Quem apontar a câmera do celular para este código abre o link. Baixe a imagem para imprimir.
            </p>
            <a className="botao claro" href={qr} download={`${nomeArquivo}.png`}>
              Baixar imagem
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
