"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { paraCentavos } from "@/lib/formato";
import { garantirGaleria } from "./galeria";
import type { Estilo } from "./tipos";

type Aba = "principal" | "favoritos" | "avaliacoes" | "contatos" | "privacidade";
type Periodo = "1m" | "3m" | "6m" | "1a";

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "principal", rotulo: "Principal" },
  { id: "favoritos", rotulo: "Favoritos" },
  { id: "avaliacoes", rotulo: "Avaliações" },
  { id: "contatos", rotulo: "Contatos" },
  { id: "privacidade", rotulo: "Privacidade" },
];

const PERIODOS: { v: Periodo; t: string }[] = [
  { v: "1m", t: "1 mês" },
  { v: "3m", t: "3 meses" },
  { v: "6m", t: "6 meses" },
  { v: "1a", t: "1 ano" },
];

function calcExpira(p: Periodo): string {
  const d = new Date();
  if (p === "1m") d.setMonth(d.getMonth() + 1);
  else if (p === "3m") d.setMonth(d.getMonth() + 3);
  else if (p === "6m") d.setMonth(d.getMonth() + 6);
  else d.setFullYear(d.getFullYear() + 1);
  d.setHours(23, 59, 59, 0);
  return d.toISOString();
}

function Chave({
  titulo,
  ajuda,
  ligado,
  aoMudar,
  bloqueado,
  etiqueta,
}: {
  titulo: string;
  ajuda?: string;
  ligado: boolean;
  aoMudar?: (v: boolean) => void;
  bloqueado?: boolean;
  etiqueta?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div>
        <div className="flex flex-wrap items-center gap-2 font-medium">
          {titulo}
          {etiqueta && (
            <span className="inline-flex items-center gap-1 rounded-full bg-panel-2 px-2 py-0.5 text-[0.7rem] text-muted">
              {etiqueta}
            </span>
          )}
        </div>
        {ajuda && <div className="mt-0.5 text-sm text-muted">{ajuda}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={ligado}
        aria-label={titulo}
        disabled={bloqueado}
        className={`chave shrink-0 ${bloqueado ? "cursor-not-allowed opacity-40" : ""}`}
        onClick={() => !bloqueado && aoMudar?.(!ligado)}
      />
    </div>
  );
}

function Segmento<T extends string>({
  valor,
  opcoes,
  aoMudar,
}: {
  valor: T;
  opcoes: { v: T; t: string; icone?: React.ReactNode }[];
  aoMudar: (v: T) => void;
}) {
  return (
    <div
      className="grid gap-1 rounded-xl border border-line bg-panel-2 p-1"
      style={{ gridTemplateColumns: `repeat(${opcoes.length}, minmax(0, 1fr))` }}
      role="radiogroup"
    >
      {opcoes.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={valor === o.v}
          onClick={() => aoMudar(o.v)}
          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm transition ${
            valor === o.v ? "bg-bg font-medium text-ink shadow-sm" : "text-muted hover:text-ink"
          }`}
        >
          {o.icone}
          {o.t}
        </button>
      ))}
    </div>
  );
}

function Bloco({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-line bg-bg p-4 md:p-5">{children}</div>;
}

const IconeFoto = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <path d="M21 15l-5-5L5 21" />
  </svg>
);
const IconeCarrinho = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <circle cx="9" cy="21" r="1" />
    <circle cx="20" cy="21" r="1" />
    <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
  </svg>
);
const IconeGlobo = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
  </svg>
);

export default function NovaGaleriaModal({
  tenantId,
  temPix,
  aoFechar,
}: {
  tenantId: string;
  temPix: boolean;
  aoFechar: () => void;
}) {
  const router = useRouter();
  const [aba, setAba] = useState<Aba>("principal");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // Principal
  const [titulo, setTitulo] = useState("");
  const [dataEnsaio, setDataEnsaio] = useState("");
  const [armazenar, setArmazenar] = useState<"periodo" | "indeterminado">("indeterminado");
  const [periodo, setPeriodo] = useState<Periodo>("1m");
  const [emailCliente, setEmailCliente] = useState("");
  const [tipoBase, setTipoBase] = useState<"entrega" | "venda">("entrega");
  const [preco, setPreco] = useState("");
  const [download, setDownload] = useState(true);
  const [marca, setMarca] = useState(false);

  // Favoritos
  const [permitirSelecao, setPermitirSelecao] = useState(true);
  const [nomeFavoritos, setNomeFavoritos] = useState("Seleção de fotos");
  const [limitar, setLimitar] = useState(false);
  const [limite, setLimite] = useState("40");
  const [comentarios, setComentarios] = useState(false);
  const [pedirEmail, setPedirEmail] = useState(true);
  const [pedirTelefone, setPedirTelefone] = useState(false);
  const [pedirInfos, setPedirInfos] = useState(false);

  // Avaliações
  const [avaliacoes, setAvaliacoes] = useState(true);
  const [avaliacaoMsg, setAvaliacaoMsg] = useState("");
  const [avaliacaoPos, setAvaliacaoPos] = useState(true);

  // Contatos
  const [mostrarCompartilhar, setMostrarCompartilhar] = useState(true);
  const [mostrarCartao, setMostrarCartao] = useState(true);
  const [mostrarNomeCapa, setMostrarNomeCapa] = useState(true);

  // Privacidade
  const [protegerSenha, setProtegerSenha] = useState(false);
  const [senha, setSenha] = useState("");

  const refTitulo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    refTitulo.current?.focus();
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !ocupado) aoFechar();
    };
    window.addEventListener("keydown", onEsc);
    return () => {
      document.body.style.overflow = antes;
      window.removeEventListener("keydown", onEsc);
    };
  }, [aoFechar, ocupado]);

  async function criar() {
    const t = titulo.trim();
    if (!t) {
      setAba("principal");
      setErro("Dê um nome à galeria antes de criar.");
      refTitulo.current?.focus();
      return;
    }
    setOcupado(true);
    setErro(null);
    const supabase = createClient();

    const { data: proj, error: e1 } = await supabase
      .from("projects")
      .insert({ tenant_id: tenantId, titulo: t, cliente_nome: null, tipo: "foto" })
      .select("id")
      .single();
    if (e1 || !proj) {
      setOcupado(false);
      setErro("Não foi possível criar a galeria. Tente de novo.");
      return;
    }

    const tipoFinal: "entrega" | "selecao" | "venda" =
      tipoBase === "venda" ? "venda" : permitirSelecao ? "selecao" : "entrega";

    const g = await garantirGaleria(supabase, tenantId, proj.id);
    if (g) {
      const estilo: Estilo = {
        mostrar_compartilhar: mostrarCompartilhar,
        mostrar_cartao: mostrarCartao,
        mostrar_nome_capa: mostrarNomeCapa,
        nome_favoritos: nomeFavoritos.trim() || null,
        data_ensaio: dataEnsaio || null,
        email_cliente: emailCliente.trim() || null,
        comentarios,
        pedir_telefone: pedirTelefone,
        pedir_infos: pedirInfos,
        avaliacao_msg: avaliacaoMsg.trim() || null,
        avaliacao_pos_download: avaliacaoPos,
      };
      const nLimite = Math.floor(Number(limite));
      await supabase
        .from("galleries")
        .update({
          tipo: tipoFinal,
          download_liberado: download,
          marca_dagua: marca && !download,
          pedir_email: pedirEmail,
          avaliacoes_ativas: avaliacoes,
          expira_em: armazenar === "periodo" ? calcExpira(periodo) : null,
          limite_selecao: tipoFinal === "selecao" && limitar && nLimite > 0 ? nLimite : null,
          preco_foto_centavos: tipoFinal === "venda" && paraCentavos(preco) > 0 ? paraCentavos(preco) : null,
          estilo,
        })
        .eq("id", g.id);
      if (protegerSenha && senha.trim()) {
        await supabase.rpc("galeria_definir_senha", { p_gallery: g.id, p_senha: senha.trim() });
      }
    }

    router.push(`/app/projeto/${proj.id}`);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-ink/40 p-0 backdrop-blur-sm md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Nova galeria"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !ocupado) aoFechar();
      }}
    >
      <div className="flex h-full w-full max-w-[720px] flex-col overflow-hidden bg-bg md:h-auto md:max-h-[92vh] md:rounded-3xl md:shadow-2xl">
        {/* Cabeçalho + abas */}
        <div className="border-b border-line px-5 pt-5 md:px-7">
          <div className="flex items-center justify-between">
            <div className="font-head text-2xl">Nova galeria</div>
            <button
              type="button"
              className="rounded-full px-3 py-1.5 text-sm text-muted hover:bg-panel-2 hover:text-ink"
              onClick={() => !ocupado && aoFechar()}
              aria-label="Fechar"
            >
              ✕
            </button>
          </div>
          <nav className="mt-4 flex gap-5 overflow-x-auto">
            {ABAS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setAba(a.id)}
                className={`whitespace-nowrap border-b-2 pb-3 text-sm transition ${
                  aba === a.id
                    ? "border-ink font-medium text-ink"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {a.rotulo}
              </button>
            ))}
          </nav>
        </div>

        {/* Conteúdo */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-panel-2/40 px-5 py-5 md:px-7 md:py-6">
          {aba === "principal" && (
            <>
              <Bloco>
                <label className="rotulo" htmlFor="ng-titulo">
                  Nome da galeria
                </label>
                <input
                  id="ng-titulo"
                  ref={refTitulo}
                  className="campo"
                  maxLength={120}
                  placeholder="Ex.: Beatriz & Renato"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                />

                <div className="mt-4">
                  <label className="rotulo" htmlFor="ng-data">
                    Data do ensaio
                  </label>
                  <input
                    id="ng-data"
                    className="campo"
                    type="date"
                    value={dataEnsaio}
                    onChange={(e) => setDataEnsaio(e.target.value)}
                  />
                </div>

                <div className="mt-4">
                  <div className="rotulo">Período de armazenamento</div>
                  <Segmento
                    valor={armazenar}
                    aoMudar={setArmazenar}
                    opcoes={[
                      { v: "periodo", t: "Especificar período" },
                      { v: "indeterminado", t: "Tempo indeterminado" },
                    ]}
                  />
                  {armazenar === "periodo" && (
                    <select
                      className="campo mt-3"
                      value={periodo}
                      onChange={(e) => setPeriodo(e.target.value as Periodo)}
                    >
                      {PERIODOS.map((p) => (
                        <option key={p.v} value={p.v}>
                          {p.t}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="mt-2 border-t border-line pt-1">
                  <Chave
                    titulo="Reconhecimento facial"
                    ajuda="Ajude os clientes a encontrar fotos de uma pessoa específica na galeria. Disponível nos planos Pro e Premium."
                    ligado={false}
                    bloqueado
                  />
                </div>
              </Bloco>

              <Bloco>
                <label className="rotulo" htmlFor="ng-email">
                  Email do cliente
                </label>
                <input
                  id="ng-email"
                  className="campo"
                  type="email"
                  inputMode="email"
                  placeholder="nome@email.com"
                  value={emailCliente}
                  onChange={(e) => setEmailCliente(e.target.value)}
                />
                <p className="mt-2 text-sm text-muted">
                  Um lembrete será enviado para este email um dia antes da exclusão da galeria.
                </p>
              </Bloco>

              <Bloco>
                <div className="rotulo">Tipo de galeria</div>
                <Segmento
                  valor={tipoBase}
                  aoMudar={setTipoBase}
                  opcoes={[
                    { v: "entrega", t: "Galeria do cliente", icone: IconeFoto },
                    { v: "venda", t: "Venda de fotos", icone: IconeCarrinho },
                  ]}
                />

                {tipoBase === "venda" && (
                  <div className="mt-4">
                    <label className="rotulo" htmlFor="ng-preco">
                      Preço por foto (R$)
                    </label>
                    <input
                      id="ng-preco"
                      className="campo max-w-[180px]"
                      inputMode="decimal"
                      placeholder="0,00"
                      value={preco}
                      onChange={(e) => setPreco(e.target.value)}
                    />
                    {!temPix && (
                      <p className="mt-2 text-sm text-accent">
                        Para receber, cadastre sua chave Pix em Ajustes antes de publicar.
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-3 divide-y divide-line border-t border-line pt-1">
                  <Chave
                    titulo="Permitir download dos arquivos originais"
                    ligado={download}
                    aoMudar={setDownload}
                  />
                  <Chave
                    titulo="Adicionar marca d'água"
                    ajuda="Aplicada às fotos. Disponível apenas quando os downloads estão desativados."
                    ligado={marca && !download}
                    aoMudar={setMarca}
                    bloqueado={download}
                  />
                </div>
              </Bloco>

              <Bloco>
                <div className="flex items-center justify-between gap-4">
                  <div className="font-medium">Idioma da galeria</div>
                  <span className="text-sm text-muted">Português (padrão)</span>
                </div>
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-line px-3 py-2.5 text-sm text-muted">
                  {IconeGlobo}
                  Português
                </div>
              </Bloco>
            </>
          )}

          {aba === "favoritos" && (
            <>
              <Bloco>
                <Chave
                  titulo="Permitir a seleção de fotos"
                  ajuda="Os clientes podem adicionar arquivos aos Favoritos para selecionar fotos para retoque, impressão e outras finalidades."
                  ligado={permitirSelecao}
                  aoMudar={setPermitirSelecao}
                />
              </Bloco>

              <Bloco>
                <label className="rotulo" htmlFor="ng-nomefav">
                  Nome dos Favoritos
                </label>
                <input
                  id="ng-nomefav"
                  className="campo"
                  maxLength={40}
                  placeholder="Ex.: Seleção de fotos"
                  value={nomeFavoritos}
                  disabled={!permitirSelecao}
                  onChange={(e) => setNomeFavoritos(e.target.value)}
                />
                <p className="mt-2 text-sm text-muted">
                  Os clientes verão este nome ao criar os Favoritos.
                </p>
                <div className={`mt-2 divide-y divide-line border-t border-line ${permitirSelecao ? "" : "opacity-40"}`}>
                  <Chave
                    titulo="Limitar fotos selecionadas"
                    ligado={limitar}
                    aoMudar={setLimitar}
                    bloqueado={!permitirSelecao}
                  />
                  {limitar && permitirSelecao && (
                    <div className="py-3">
                      <label className="rotulo" htmlFor="ng-limite">
                        Máximo de favoritas
                      </label>
                      <input
                        id="ng-limite"
                        className="campo max-w-[160px]"
                        type="number"
                        min={1}
                        inputMode="numeric"
                        value={limite}
                        onChange={(e) => setLimite(e.target.value)}
                      />
                    </div>
                  )}
                  <Chave
                    titulo="Permitir comentários nos arquivos"
                    ligado={comentarios}
                    aoMudar={setComentarios}
                    bloqueado={!permitirSelecao}
                  />
                </div>
              </Bloco>

              <Bloco>
                <div className="flex items-center justify-between gap-4">
                  <div className="font-medium">Nome do cliente</div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-panel-2 px-2 py-0.5 text-[0.7rem] text-muted">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <rect x="5" y="11" width="14" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </svg>
                    Obrigatório
                  </span>
                </div>
                <div className="mt-1 divide-y divide-line border-t border-line">
                  <Chave
                    titulo="Solicitar email"
                    ajuda="Os clientes receberão um email com um link para os Favoritos."
                    ligado={pedirEmail}
                    aoMudar={setPedirEmail}
                  />
                  <Chave
                    titulo="Solicitar número de telefone"
                    ligado={pedirTelefone}
                    aoMudar={setPedirTelefone}
                  />
                  <Chave
                    titulo="Solicitar informações adicionais"
                    ligado={pedirInfos}
                    aoMudar={setPedirInfos}
                  />
                </div>
                <p className="mt-3 text-sm text-muted">
                  O nome do cliente é obrigatório. Ative campos adicionais se precisar de mais informações do cliente.
                </p>
              </Bloco>
            </>
          )}

          {aba === "avaliacoes" && (
            <Bloco>
              <Chave titulo="Permitir avaliações" ligado={avaliacoes} aoMudar={setAvaliacoes} />
              <div className={avaliacoes ? "" : "opacity-40"}>
                <label className="rotulo mt-2" htmlFor="ng-avmsg">
                  Mensagem da avaliação
                </label>
                <textarea
                  id="ng-avmsg"
                  className="campo"
                  rows={4}
                  maxLength={400}
                  placeholder="Escreva sua avaliação"
                  value={avaliacaoMsg}
                  disabled={!avaliacoes}
                  onChange={(e) => setAvaliacaoMsg(e.target.value)}
                />
                <p className="mt-1 text-sm text-muted">Peça um feedback específico e relevante.</p>
                <div className="mt-2 border-t border-line">
                  <Chave
                    titulo="Solicitar uma avaliação após o download"
                    ligado={avaliacaoPos}
                    aoMudar={setAvaliacaoPos}
                    bloqueado={!avaliacoes}
                  />
                </div>
              </div>
            </Bloco>
          )}

          {aba === "contatos" && (
            <Bloco>
              <div className="divide-y divide-line">
                <Chave
                  titulo="Mostrar botão Compartilhar"
                  ligado={mostrarCompartilhar}
                  aoMudar={setMostrarCompartilhar}
                />
                <Chave
                  titulo="Mostrar widget do Cartão de visita"
                  ligado={mostrarCartao}
                  aoMudar={setMostrarCartao}
                />
                <Chave
                  titulo="Mostrar seu nome e seu site na capa"
                  ligado={mostrarNomeCapa}
                  aoMudar={setMostrarNomeCapa}
                />
              </div>
            </Bloco>
          )}

          {aba === "privacidade" && (
            <Bloco>
              <Chave
                titulo="Proteger com senha"
                ligado={protegerSenha}
                aoMudar={setProtegerSenha}
              />
              {protegerSenha && (
                <input
                  className="campo mt-1 max-w-[320px]"
                  type="text"
                  autoComplete="off"
                  maxLength={60}
                  placeholder="Defina uma senha"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                />
              )}
              <p className="mt-2 text-sm text-muted">
                Os visitantes precisam de uma senha para ver a galeria. Com o acesso por senha, as
                pastas ocultas e os Favoritos salvos ficam disponíveis.
              </p>
            </Bloco>
          )}
        </div>

        {/* Rodapé */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line px-5 py-4 md:px-7">
          {erro && (
            <p className="w-full text-sm text-red-700 md:flex-1" role="alert">
              {erro}
            </p>
          )}
          <button type="button" className="botao claro" disabled={ocupado} onClick={aoFechar}>
            Cancelar
          </button>
          <button type="button" className="botao" disabled={ocupado} onClick={criar}>
            {ocupado ? "Criando…" : "Adicionar"}
          </button>
        </div>
      </div>
    </div>
  );
}
