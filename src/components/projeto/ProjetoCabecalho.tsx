"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { createClient } from "@/lib/supabase/client";
import { dataCurta, linkWhats } from "@/lib/formato";
import { garantirGaleria } from "./galeria";
import type { Galeria } from "./tipos";

type Projeto = {
  id: string;
  titulo: string;
  tipo: string;
  cliente_nome: string | null;
  criado_em: string;
  arquivado: boolean;
};

export default function ProjetoCabecalho({
  tenantId,
  projeto,
  galeria,
  totalMidias,
}: {
  tenantId: string;
  projeto: Projeto;
  galeria: Galeria | null;
  totalMidias: number;
}) {
  const router = useRouter();
  const [editando, setEditando] = useState(false);
  const [titulo, setTitulo] = useState(projeto.titulo);
  const [cliente, setCliente] = useState(projeto.cliente_nome ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [origem, setOrigem] = useState("");
  const [qr, setQr] = useState("");
  const [copiado, setCopiado] = useState(false);

  const publicada = !!galeria?.publicada;
  const link = galeria && origem ? `${origem}/g/${galeria.slug}` : "";

  useEffect(() => setOrigem(window.location.origin), []);

  useEffect(() => {
    if (!link || !publicada) {
      setQr("");
      return;
    }
    let vivo = true;
    QRCode.toDataURL(link, { margin: 1, width: 320 })
      .then((url) => vivo && setQr(url))
      .catch(() => vivo && setQr(""));
    return () => {
      vivo = false;
    };
  }, [link, publicada]);

  async function salvarDados(e: React.FormEvent) {
    e.preventDefault();
    const t = titulo.trim();
    if (!t) return;
    setOcupado(true);
    setErro(null);
    const { error } = await createClient()
      .from("projects")
      .update({ titulo: t, cliente_nome: cliente.trim() || null })
      .eq("id", projeto.id);
    setOcupado(false);
    if (error) {
      setErro("Não foi possível salvar. Tente de novo.");
      return;
    }
    setEditando(false);
    router.refresh();
  }

  async function alternarPublicacao() {
    setOcupado(true);
    setErro(null);
    const supabase = createClient();
    const g = await garantirGaleria(supabase, tenantId, projeto.id, true);
    if (!g) {
      setOcupado(false);
      setErro("Não foi possível publicar. Tente de novo.");
      return;
    }
    const { error } = await supabase
      .from("galleries")
      .update({ publicada: !publicada })
      .eq("id", g.id);
    setOcupado(false);
    if (error) setErro("Não foi possível concluir. Tente de novo.");
    router.refresh();
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setErro("Não foi possível copiar. Selecione o link e copie manualmente.");
    }
  }

  const mensagem =
    `Olá! A galeria "${projeto.titulo}" está pronta. É só abrir o link:\n${link}` +
    (galeria?.tem_senha ? "\nEla é protegida por senha, que eu te passo em seguida." : "");

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 flex-1">
          <Link href="/app/galerias" className="border-b border-ink pb-0.5 text-sm text-ink">
            Voltar para galerias
          </Link>

          {editando ? (
            <form onSubmit={salvarDados} className="mt-6 grid max-w-xl gap-4">
              <div>
                <label className="rotulo" htmlFor="proj-titulo">
                  Título
                </label>
                <input
                  id="proj-titulo"
                  className="campo"
                  required
                  maxLength={120}
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                />
              </div>
              <div>
                <label className="rotulo" htmlFor="proj-cliente">
                  Cliente
                </label>
                <input
                  id="proj-cliente"
                  className="campo"
                  maxLength={120}
                  value={cliente}
                  onChange={(e) => setCliente(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="botao" disabled={ocupado}>
                  Salvar
                </button>
                <button
                  type="button"
                  className="botao claro"
                  onClick={() => {
                    setTitulo(projeto.titulo);
                    setCliente(projeto.cliente_nome ?? "");
                    setEditando(false);
                  }}
                >
                  Cancelar
                </button>
              </div>
            </form>
          ) : (
            <>
              <h1 className="mt-6 break-words font-head text-4xl leading-none md:text-[3.2rem]">
                {projeto.titulo}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-muted">
                <span>
                  {projeto.cliente_nome ?? "Sem cliente"} · {totalMidias}{" "}
                  {totalMidias === 1 ? "item" : "itens"} · {dataCurta(projeto.criado_em)}
                </span>
                <span className={`etiqueta ${publicada ? "ok" : ""}`}>
                  {publicada ? "Publicada" : "Rascunho"}
                </span>
                {projeto.arquivado && <span className="etiqueta alerta">Arquivada</span>}
                <button
                  type="button"
                  className="border-b border-line pb-0.5 text-sm text-ink hover:border-ink"
                  onClick={() => setEditando(true)}
                >
                  Editar título e cliente
                </button>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {galeria && (
            <a href={`/g/${galeria.slug}`} target="_blank" rel="noreferrer" className="pilula clara">
              Ver galeria<i>↗</i>
            </a>
          )}
          <button type="button" className="pilula" disabled={ocupado} onClick={alternarPublicacao}>
            {ocupado ? "Aguarde…" : publicada ? "Tirar do ar" : "Publicar"}
            <i>↗</i>
          </button>
        </div>
      </div>

      {erro && (
        <p className="mt-4 text-sm text-red-700" role="alert">
          {erro}
        </p>
      )}

      <section className="quadro mt-9">
        <div className="olho">Compartilhar</div>
        {!publicada || !galeria ? (
          <p className="mt-3 text-muted">
            {galeria
              ? "Esta galeria está fora do ar. Publique para o cliente conseguir abrir o link."
              : "Publique a galeria para gerar o link que você envia ao cliente."}
          </p>
        ) : (
          <div className="mt-4 flex flex-col gap-6 md:flex-row md:items-start">
            <div className="min-w-0 flex-1">
              <label className="rotulo" htmlFor="link-galeria">
                Link da galeria
              </label>
              <input
                id="link-galeria"
                className="campo"
                readOnly
                value={link}
                onFocus={(e) => e.currentTarget.select()}
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="botao" onClick={copiar} disabled={!link}>
                  {copiado ? "Link copiado" : "Copiar link"}
                </button>
                {link && (
                  <a
                    className="botao claro"
                    href={linkWhats(null, mensagem)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Enviar pelo WhatsApp
                  </a>
                )}
              </div>
              <p className="mt-3 text-sm text-muted">
                {galeria.visualizacoes.toLocaleString("pt-BR")}{" "}
                {galeria.visualizacoes === 1 ? "visualização" : "visualizações"}
                {galeria.tem_senha
                  ? " · Protegida por senha. A senha não vai na mensagem: envie separado."
                  : ""}
              </p>
            </div>
            {qr && (
              <div className="flex flex-none flex-col items-start gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qr}
                  alt="QR code do link da galeria"
                  width={160}
                  height={160}
                  className="rounded-xl border border-line bg-white p-2"
                />
                <a
                  href={qr}
                  download={`qr-${galeria.slug}.png`}
                  className="border-b border-line pb-0.5 text-sm hover:border-ink"
                >
                  Baixar QR code
                </a>
              </div>
            )}
          </div>
        )}
      </section>
    </>
  );
}
