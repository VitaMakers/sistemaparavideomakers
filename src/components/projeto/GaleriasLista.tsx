"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import { createClient } from "@/lib/supabase/client";
import { urlMidia } from "@/lib/midia";
import { dataCurta } from "@/lib/formato";
import { apagarProjeto } from "./apagar";

export type ProjetoCartao = {
  id: string;
  titulo: string;
  tipo: "foto" | "video" | "story";
  cliente_nome: string | null;
  criado_em: string;
  arquivado: boolean;
  publicada: boolean;
  visualizacoes: number;
  arquivos: number;
  capa: string | null;
};

const tipoLabel: Record<string, string> = { foto: "Foto", video: "Vídeo", story: "Story" };

const semAcento = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export default function GaleriasLista({
  tenantId,
  projetos,
  naLixeira,
}: {
  tenantId: string;
  projetos: ProjetoCartao[];
  naLixeira: number;
}) {
  const router = useRouter();
  const [busca, setBusca] = useState("");
  const [verArquivadas, setVerArquivadas] = useState(false);
  const [criando, setCriando] = useState(false);
  const [nova, setNova] = useState({ titulo: "", cliente: "", tipo: "foto" });
  const [renomeando, setRenomeando] = useState<{ id: string; titulo: string } | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const ativas = projetos.filter((p) => !p.arquivado);
  const arquivadas = projetos.filter((p) => p.arquivado);

  const visiveis = useMemo(() => {
    const termo = semAcento(busca.trim());
    return (verArquivadas ? arquivadas : ativas).filter(
      (p) =>
        !termo ||
        semAcento(p.titulo).includes(termo) ||
        semAcento(p.cliente_nome ?? "").includes(termo),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca, verArquivadas, projetos]);

  const stats = [
    { rotulo: "Galerias", valor: String(ativas.length) },
    { rotulo: "No ar", valor: String(ativas.filter((p) => p.publicada).length) },
    {
      rotulo: "Arquivos",
      valor: ativas.reduce((n, p) => n + p.arquivos, 0).toLocaleString("pt-BR"),
    },
  ];

  async function criar(e: React.FormEvent) {
    e.preventDefault();
    const titulo = nova.titulo.trim();
    if (!titulo) return;
    setOcupado("criar");
    setErro(null);
    const { data, error } = await createClient()
      .from("projects")
      .insert({
        tenant_id: tenantId,
        titulo,
        cliente_nome: nova.cliente.trim() || null,
        tipo: nova.tipo,
      })
      .select("id")
      .single();
    setOcupado(null);
    if (error || !data) {
      setErro("Não foi possível criar a galeria. Tente de novo.");
      return;
    }
    router.push(`/app/projeto/${data.id}`);
  }

  async function salvarNome(e: React.FormEvent) {
    e.preventDefault();
    if (!renomeando) return;
    const titulo = renomeando.titulo.trim();
    if (!titulo) return;
    setOcupado(renomeando.id);
    const { error } = await createClient()
      .from("projects")
      .update({ titulo })
      .eq("id", renomeando.id);
    setOcupado(null);
    if (error) {
      setErro("Não foi possível mudar o nome. Tente de novo.");
      return;
    }
    setRenomeando(null);
    router.refresh();
  }

  async function arquivar(p: ProjetoCartao) {
    setOcupado(p.id);
    const { error } = await createClient()
      .from("projects")
      .update({ arquivado: !p.arquivado })
      .eq("id", p.id);
    setOcupado(null);
    if (error) setErro("Não foi possível concluir. Tente de novo.");
    router.refresh();
  }

  async function apagar(p: ProjetoCartao) {
    const aviso =
      p.arquivos > 0
        ? `Apagar a galeria "${p.titulo}" e todos os seus arquivos? O link enviado ao cliente para de funcionar. Isso não pode ser desfeito.`
        : `Apagar a galeria "${p.titulo}"? Isso não pode ser desfeito.`;
    if (!window.confirm(aviso)) return;
    setOcupado(p.id);
    setErro(null);
    const falha = await apagarProjeto(createClient(), tenantId, p.id);
    setOcupado(null);
    if (falha) setErro("Não foi possível apagar a galeria inteira. Tente de novo.");
    router.refresh();
  }

  const vazio = projetos.length === 0;

  const botaoNova = (
    <button type="button" className="pilula" onClick={() => setCriando(true)}>
      Nova galeria<i>+</i>
    </button>
  );

  const formNova = criando && (
    <form onSubmit={criar} className="quadro mt-8">
          <div className="font-head text-2xl">Nova galeria</div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div>
              <label className="rotulo" htmlFor="nova-titulo">
                Título
              </label>
              <input
                id="nova-titulo"
                className="campo"
                autoFocus
                required
                maxLength={120}
                placeholder="Ex.: Casamento, ensaio, evento"
                value={nova.titulo}
                onChange={(e) => setNova({ ...nova, titulo: e.target.value })}
              />
            </div>
            <div>
              <label className="rotulo" htmlFor="nova-cliente">
                Cliente (opcional)
              </label>
              <input
                id="nova-cliente"
                className="campo"
                maxLength={120}
                value={nova.cliente}
                onChange={(e) => setNova({ ...nova, cliente: e.target.value })}
              />
            </div>
            <div>
              <label className="rotulo" htmlFor="nova-tipo">
                Tipo
              </label>
              <select
                id="nova-tipo"
                className="campo"
                value={nova.tipo}
                onChange={(e) => setNova({ ...nova, tipo: e.target.value })}
              >
                <option value="foto">Foto</option>
                <option value="video">Vídeo</option>
                <option value="story">Story</option>
              </select>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="botao" disabled={ocupado === "criar"}>
              {ocupado === "criar" ? "Criando…" : "Criar galeria"}
            </button>
            <button type="button" className="botao claro" onClick={() => setCriando(false)}>
              Cancelar
            </button>
          </div>
        </form>
  );

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
      <PageHeader
        eyebrow="Seu estúdio"
        titulo={vazio ? "Bem-vindo ao seu estúdio" : "Suas galerias"}
        acao={vazio ? undefined : botaoNova}
      />

      {formNova}

      {erro && (
        <p className="mt-4 text-sm text-red-700" role="alert">
          {erro}
        </p>
      )}

      {vazio && !criando && (
        <>
          <p className="mt-4 max-w-xl text-muted">
            Três passos para começar. O primeiro leva um minuto.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <div className="quadro flex flex-col ring-2 ring-ink">
              <div className="fat text-3xl leading-none text-muted">1</div>
              <h3 className="mt-4 font-head text-xl">Crie sua primeira galeria</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                Suba fotos e vídeos e envie um link pronto para o cliente escolher e baixar.
              </p>
              <div className="mt-5">
                <button type="button" className="botao" onClick={() => setCriando(true)}>
                  Criar galeria
                </button>
              </div>
            </div>
            <div className="quadro flex flex-col">
              <div className="fat text-3xl leading-none text-muted">2</div>
              <h3 className="mt-4 font-head text-xl">Monte seu site</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                Escolha um modelo pronto e publique seu portfólio com o seu endereço.
              </p>
              <div className="mt-5">
                <Link href="/app/site" className="botao claro">
                  Ir para o site
                </Link>
              </div>
            </div>
            <div className="quadro flex flex-col">
              <div className="fat text-3xl leading-none text-muted">3</div>
              <h3 className="mt-4 font-head text-xl">Receba por Pix</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                Cadastre sua chave e venda fotos direto na sua conta, sem intermediário.
              </p>
              <div className="mt-5">
                <Link href="/app/ajustes" className="botao claro">
                  Abrir ajustes
                </Link>
              </div>
            </div>
          </div>
        </>
      )}

      {!vazio && (
        <>
      <div className="mt-10 grid grid-cols-3 gap-x-6 border-t border-line">
        {stats.map((s) => (
          <div key={s.rotulo} className="pt-6">
            <div className="fat text-4xl leading-none md:text-5xl">{s.valor}</div>
            <div className="mt-2 text-sm text-muted">{s.rotulo}</div>
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <input
          type="search"
          className="campo max-w-xs"
          placeholder="Buscar por título ou cliente"
          aria-label="Buscar por título ou cliente"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <div className="flex gap-2">
          <button
            type="button"
            className={`botao ${verArquivadas ? "claro" : ""}`}
            onClick={() => setVerArquivadas(false)}
          >
            Ativas ({ativas.length})
          </button>
          <button
            type="button"
            className={`botao ${verArquivadas ? "" : "claro"}`}
            onClick={() => setVerArquivadas(true)}
          >
            Arquivadas ({arquivadas.length})
          </button>
        </div>
        <Link href="/app/lixeira" className="ml-auto border-b border-ink pb-0.5 text-sm">
          Lixeira{naLixeira > 0 ? ` (${naLixeira})` : ""}
        </Link>
      </div>

      {visiveis.length === 0 ? (
        <div className="mt-10 rounded-2xl bg-panel-2 px-6 py-14 text-center text-muted">
          {busca.trim()
            ? "Nenhuma galeria encontrada com essa busca."
            : verArquivadas
              ? "Nenhuma galeria arquivada."
              : "Todas as suas galerias estão arquivadas."}
        </div>
      ) : (
        <div className="mt-8 grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {visiveis.map((p) => {
            const editando = renomeando?.id === p.id;
            const travado = ocupado === p.id;
            return (
              <div key={p.id} className={travado ? "opacity-60" : ""}>
                <Link href={`/app/projeto/${p.id}`} className="group block">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-panel-2">
                    {p.capa ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={urlMidia(p.capa)}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center text-sm text-faint">
                        Sem fotos ainda
                      </span>
                    )}
                    <span className="absolute left-4 top-4 rounded-full bg-bg/90 px-3 py-1 text-[0.72rem] text-ink">
                      {tipoLabel[p.tipo]}
                    </span>
                    <span
                      className={`absolute right-4 top-4 rounded-full px-3 py-1 text-[0.72rem] ${
                        p.publicada ? "bg-ink text-bg" : "bg-bg/90 text-ink"
                      }`}
                    >
                      {p.publicada ? "Publicada" : "Rascunho"}
                    </span>
                  </div>
                </Link>

                <div className="mt-4">
                  {editando ? (
                    <form onSubmit={salvarNome} className="flex flex-wrap gap-2">
                      <input
                        className="campo min-w-0 flex-1"
                        autoFocus
                        required
                        maxLength={120}
                        aria-label="Novo título"
                        value={renomeando.titulo}
                        onChange={(e) => setRenomeando({ id: p.id, titulo: e.target.value })}
                      />
                      <button className="botao" disabled={travado}>
                        Salvar
                      </button>
                      <button type="button" className="botao claro" onClick={() => setRenomeando(null)}>
                        Cancelar
                      </button>
                    </form>
                  ) : (
                    <Link href={`/app/projeto/${p.id}`} className="block">
                      <h3 className="truncate font-head text-[1.35rem] leading-snug">{p.titulo}</h3>
                    </Link>
                  )}
                  <div className="mt-1 text-sm text-muted">
                    {p.cliente_nome ?? "Sem cliente"} · {p.arquivos}{" "}
                    {p.arquivos === 1 ? "arquivo" : "arquivos"} · {dataCurta(p.criado_em)}
                  </div>
                  <div className="mt-1 text-sm text-muted">
                    {p.publicada || p.visualizacoes > 0
                      ? `${p.visualizacoes.toLocaleString("pt-BR")} ${
                          p.visualizacoes === 1 ? "visualização" : "visualizações"
                        }`
                      : "Ainda não publicada"}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    <button
                      type="button"
                      className="border-b border-line pb-0.5 hover:border-ink"
                      disabled={travado}
                      onClick={() => setRenomeando({ id: p.id, titulo: p.titulo })}
                    >
                      Renomear
                    </button>
                    <button
                      type="button"
                      className="border-b border-line pb-0.5 hover:border-ink"
                      disabled={travado}
                      onClick={() => arquivar(p)}
                    >
                      {p.arquivado ? "Desarquivar" : "Arquivar"}
                    </button>
                    <button
                      type="button"
                      className="border-b border-line pb-0.5 text-red-700 hover:border-red-700"
                      disabled={travado}
                      onClick={() => apagar(p)}
                    >
                      {travado ? "Aguarde…" : "Apagar"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}
    </div>
  );
}
