"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { paraCentavos } from "@/lib/formato";
import { garantirGaleria } from "./galeria";
import type { Estilo } from "./tipos";

type Aba = "principal" | "favoritos" | "avaliacoes" | "contatos" | "privacidade";

const ABAS: { id: Aba; rotulo: string; sub: string }[] = [
  { id: "principal", rotulo: "Principal", sub: "Nome, tipo e entrega" },
  { id: "favoritos", rotulo: "Favoritos", sub: "Seleção do cliente" },
  { id: "avaliacoes", rotulo: "Avaliações", sub: "Nota e comentário" },
  { id: "contatos", rotulo: "Contatos", sub: "O que aparece na galeria" },
  { id: "privacidade", rotulo: "Privacidade", sub: "Senha e validade" },
];

function Chave({
  titulo,
  ajuda,
  ligado,
  aoMudar,
  bloqueado,
  etiqueta,
}: {
  titulo: string;
  ajuda: string;
  ligado: boolean;
  aoMudar?: (v: boolean) => void;
  bloqueado?: boolean;
  etiqueta?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <div>
        <div className="flex flex-wrap items-center gap-2 font-medium">
          {titulo}
          {etiqueta && (
            <span className="rounded-full bg-panel-2 px-2 py-0.5 text-[0.7rem] text-muted">{etiqueta}</span>
          )}
        </div>
        <div className="mt-0.5 text-sm text-muted">{ajuda}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={ligado}
        aria-label={titulo}
        disabled={bloqueado}
        className={`chave ${bloqueado ? "cursor-not-allowed opacity-40" : ""}`}
        onClick={() => !bloqueado && aoMudar?.(!ligado)}
      />
    </div>
  );
}

function Pills<T extends string>({
  valor,
  opcoes,
  aoMudar,
}: {
  valor: T;
  opcoes: { v: T; t: string }[];
  aoMudar: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {opcoes.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={valor === o.v}
          onClick={() => aoMudar(o.v)}
          className={`rounded-full px-4 py-2 text-sm transition ${
            valor === o.v ? "bg-ink text-bg" : "bg-panel-2 text-ink hover:bg-line"
          }`}
        >
          {o.t}
        </button>
      ))}
    </div>
  );
}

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
  const [cliente, setCliente] = useState("");
  const [tipoMidia, setTipoMidia] = useState<"foto" | "video" | "story">("foto");
  const [dataEnsaio, setDataEnsaio] = useState("");
  const [tipo, setTipo] = useState<"entrega" | "selecao" | "venda">("entrega");
  const [preco, setPreco] = useState("");
  const [download, setDownload] = useState(true);
  const [marca, setMarca] = useState(true);

  // Favoritos
  const [nomeFavoritos, setNomeFavoritos] = useState("");
  const [limitar, setLimitar] = useState(false);
  const [limite, setLimite] = useState("40");
  const [pedirEmail, setPedirEmail] = useState(false);

  // Avaliações
  const [avaliacoes, setAvaliacoes] = useState(true);

  // Contatos
  const [mostrarCompartilhar, setMostrarCompartilhar] = useState(true);
  const [mostrarNomeCapa, setMostrarNomeCapa] = useState(true);
  const [mensagem, setMensagem] = useState("");

  // Privacidade
  const [senha, setSenha] = useState("");
  const [validade, setValidade] = useState("");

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
      .insert({ tenant_id: tenantId, titulo: t, cliente_nome: cliente.trim() || null, tipo: tipoMidia })
      .select("id")
      .single();
    if (e1 || !proj) {
      setOcupado(false);
      setErro("Não foi possível criar a galeria. Tente de novo.");
      return;
    }

    const g = await garantirGaleria(supabase, tenantId, proj.id);
    if (g) {
      const estilo: Estilo = {
        mostrar_compartilhar: mostrarCompartilhar,
        mostrar_nome_capa: mostrarNomeCapa,
        nome_favoritos: nomeFavoritos.trim() || null,
        data_ensaio: dataEnsaio || null,
      };
      const nLimite = Math.floor(Number(limite));
      await supabase
        .from("galleries")
        .update({
          tipo,
          download_liberado: download,
          marca_dagua: marca,
          pedir_email: pedirEmail,
          avaliacoes_ativas: avaliacoes,
          mensagem: mensagem.trim() || null,
          expira_em: validade ? new Date(`${validade}T23:59:59`).toISOString() : null,
          limite_selecao: tipo === "selecao" && limitar && nLimite > 0 ? nLimite : null,
          preco_foto_centavos: tipo === "venda" && paraCentavos(preco) > 0 ? paraCentavos(preco) : null,
          estilo,
        })
        .eq("id", g.id);
      if (senha.trim()) {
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
      <div className="flex h-full w-full max-w-[920px] flex-col overflow-hidden bg-bg md:h-auto md:max-h-[90vh] md:rounded-3xl md:shadow-2xl">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-line px-5 py-4 md:px-7">
          <div className="font-head text-2xl">Nova galeria</div>
          <button
            type="button"
            className="rounded-full px-3 py-1.5 text-sm text-muted hover:bg-panel-2 hover:text-ink"
            onClick={() => !ocupado && aoFechar()}
            aria-label="Fechar"
          >
            Fechar ✕
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* Abas */}
          <nav className="flex gap-1 overflow-x-auto border-b border-line px-3 py-2 md:w-[230px] md:flex-col md:gap-1 md:overflow-visible md:border-b-0 md:border-r md:px-3 md:py-4">
            {ABAS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setAba(a.id)}
                className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-left transition md:whitespace-normal ${
                  aba === a.id ? "bg-ink text-bg" : "text-ink hover:bg-panel-2"
                }`}
              >
                <div className="text-sm font-medium">{a.rotulo}</div>
                <div className={`hidden text-xs md:block ${aba === a.id ? "text-bg/70" : "text-muted"}`}>
                  {a.sub}
                </div>
              </button>
            ))}
          </nav>

          {/* Conteúdo */}
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 md:px-7 md:py-6">
            {aba === "principal" && (
              <div className="grid gap-5">
                <div>
                  <label className="rotulo" htmlFor="ng-titulo">
                    Nome da galeria
                  </label>
                  <input
                    id="ng-titulo"
                    ref={refTitulo}
                    className="campo"
                    maxLength={120}
                    placeholder="Ex.: Casamento Ana e João"
                    value={titulo}
                    onChange={(e) => setTitulo(e.target.value)}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="rotulo" htmlFor="ng-cliente">
                      Cliente (opcional)
                    </label>
                    <input
                      id="ng-cliente"
                      className="campo"
                      maxLength={120}
                      value={cliente}
                      onChange={(e) => setCliente(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="rotulo" htmlFor="ng-data">
                      Data do ensaio (opcional)
                    </label>
                    <input
                      id="ng-data"
                      className="campo"
                      type="date"
                      value={dataEnsaio}
                      onChange={(e) => setDataEnsaio(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <div className="rotulo">Conteúdo</div>
                  <Pills
                    valor={tipoMidia}
                    aoMudar={setTipoMidia}
                    opcoes={[
                      { v: "foto", t: "Foto" },
                      { v: "video", t: "Vídeo" },
                      { v: "story", t: "Story" },
                    ]}
                  />
                </div>

                <div>
                  <div className="rotulo">Tipo de galeria</div>
                  <Pills
                    valor={tipo}
                    aoMudar={setTipo}
                    opcoes={[
                      { v: "entrega", t: "Entrega de fotos" },
                      { v: "selecao", t: "Seleção de favoritas" },
                      { v: "venda", t: "Venda de fotos" },
                    ]}
                  />
                  <p className="mt-2 text-sm text-muted">
                    {tipo === "entrega"
                      ? "O cliente vê e baixa o material pronto."
                      : tipo === "selecao"
                        ? "O cliente escolhe as favoritas e envia a seleção para você."
                        : "O cliente escolhe as fotos que quer comprar e paga por Pix."}
                  </p>
                </div>

                {tipo === "venda" && (
                  <div>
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

                <div className="divide-y divide-line border-t border-line">
                  <Chave
                    titulo="Permitir download dos originais"
                    ajuda="O cliente pode baixar os arquivos em alta."
                    ligado={download}
                    aoMudar={setDownload}
                  />
                  <Chave
                    titulo="Marca d'água"
                    ajuda="Mostra a marca do estúdio sobre as fotos na galeria."
                    ligado={marca}
                    aoMudar={setMarca}
                  />
                  <Chave
                    titulo="Reconhecimento facial"
                    ajuda="O cliente encontra as próprias fotos pelo rosto."
                    ligado={false}
                    bloqueado
                    etiqueta="Em breve"
                  />
                </div>
              </div>
            )}

            {aba === "favoritos" && (
              <div className="grid gap-5">
                <p className="text-sm text-muted">
                  A seleção de favoritas fica ativa quando o tipo da galeria é{" "}
                  <strong>Seleção de favoritas</strong>.
                </p>
                <Pills
                  valor={tipo === "selecao" ? "sim" : "nao"}
                  aoMudar={(v) => setTipo(v === "sim" ? "selecao" : "entrega")}
                  opcoes={[
                    { v: "sim", t: "Permitir seleção" },
                    { v: "nao", t: "Sem seleção" },
                  ]}
                />
                <div className={tipo === "selecao" ? "grid gap-5" : "grid gap-5 opacity-40"}>
                  <div>
                    <label className="rotulo" htmlFor="ng-nomefav">
                      Nome dos favoritos
                    </label>
                    <input
                      id="ng-nomefav"
                      className="campo"
                      maxLength={40}
                      placeholder="Ex.: Minhas escolhidas"
                      value={nomeFavoritos}
                      disabled={tipo !== "selecao"}
                      onChange={(e) => setNomeFavoritos(e.target.value)}
                    />
                  </div>
                  <div className="divide-y divide-line border-t border-line">
                    <Chave
                      titulo="Limitar quantidade de favoritas"
                      ajuda="Define um número máximo de fotos que o cliente pode escolher."
                      ligado={limitar}
                      aoMudar={setLimitar}
                      bloqueado={tipo !== "selecao"}
                    />
                  </div>
                  {limitar && tipo === "selecao" && (
                    <div>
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
                </div>
                <div className="divide-y divide-line border-t border-line">
                  <Chave
                    titulo="Pedir nome e e-mail do cliente"
                    ajuda="O visitante se identifica antes de abrir a galeria."
                    ligado={pedirEmail}
                    aoMudar={setPedirEmail}
                  />
                </div>
              </div>
            )}

            {aba === "avaliacoes" && (
              <div className="grid gap-5">
                <div className="divide-y divide-line border-t border-line">
                  <Chave
                    titulo="Permitir avaliações"
                    ajuda="O cliente deixa uma nota e um comentário sobre o trabalho."
                    ligado={avaliacoes}
                    aoMudar={setAvaliacoes}
                  />
                </div>
                <p className="text-sm text-muted">
                  As avaliações aparecem para você no painel da galeria e ajudam a montar depoimentos
                  para o seu site.
                </p>
              </div>
            )}

            {aba === "contatos" && (
              <div className="grid gap-5">
                <div className="divide-y divide-line border-t border-line">
                  <Chave
                    titulo="Mostrar botão Compartilhar"
                    ajuda="O cliente copia o link da galeria para enviar a outras pessoas."
                    ligado={mostrarCompartilhar}
                    aoMudar={setMostrarCompartilhar}
                  />
                  <Chave
                    titulo="Mostrar nome do estúdio na capa"
                    ajuda="Exibe o nome do seu estúdio sobre a foto de capa."
                    ligado={mostrarNomeCapa}
                    aoMudar={setMostrarNomeCapa}
                  />
                </div>
                <p className="text-sm text-muted">
                  Seu WhatsApp e Instagram aparecem no rodapé da galeria automaticamente, a partir do seu
                  perfil em Ajustes.
                </p>
                <div>
                  <label className="rotulo" htmlFor="ng-msg">
                    Mensagem de boas-vindas (opcional)
                  </label>
                  <textarea
                    id="ng-msg"
                    className="campo"
                    maxLength={600}
                    rows={3}
                    placeholder="Um recado curto que o cliente lê ao abrir a galeria."
                    value={mensagem}
                    onChange={(e) => setMensagem(e.target.value)}
                  />
                </div>
              </div>
            )}

            {aba === "privacidade" && (
              <div className="grid gap-5">
                <div>
                  <label className="rotulo" htmlFor="ng-senha">
                    Proteger com senha (opcional)
                  </label>
                  <input
                    id="ng-senha"
                    className="campo max-w-[280px]"
                    type="text"
                    autoComplete="off"
                    maxLength={60}
                    placeholder="Escolha uma senha"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                  />
                  <p className="mt-2 text-sm text-muted">
                    Só quem tiver a senha abre a galeria. Anote antes de criar: por segurança ela não
                    aparece depois.
                  </p>
                </div>
                <div>
                  <label className="rotulo" htmlFor="ng-validade">
                    Validade do link (opcional)
                  </label>
                  <input
                    id="ng-validade"
                    className="campo max-w-[220px]"
                    type="date"
                    value={validade}
                    onChange={(e) => setValidade(e.target.value)}
                  />
                  <p className="mt-2 text-sm text-muted">
                    Depois desta data o cliente não consegue mais abrir o link. Sem data, o link funciona
                    enquanto a galeria estiver publicada.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Rodapé */}
        <div className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-4 md:px-7">
          {erro && (
            <p className="w-full text-sm text-red-700 md:order-last md:w-auto md:flex-1" role="alert">
              {erro}
            </p>
          )}
          <button type="button" className="botao" disabled={ocupado} onClick={criar}>
            {ocupado ? "Criando…" : "Criar galeria"}
          </button>
          <button type="button" className="botao claro" disabled={ocupado} onClick={aoFechar}>
            Cancelar
          </button>
          <p className="w-full text-xs text-muted md:order-first md:w-auto md:flex-1">
            Você pode mudar tudo isso depois, nos ajustes da galeria.
          </p>
        </div>
      </div>
    </div>
  );
}
