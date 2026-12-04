"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { dataCurta } from "@/lib/formato";
import { EscolherNota, Estrelas } from "./Estrelas";

export type Avaliacao = {
  id: string;
  nome: string | null;
  nota: number;
  texto: string | null;
  aprovado: boolean;
  gallery_id: string | null;
  criado_em: string;
};

type Filtro = "aguardando" | "publicadas";

export default function PainelAvaliacoes({ estudioId, avaliacoes }: { estudioId: string; avaliacoes: Avaliacao[] }) {
  const router = useRouter();
  const aguardando = avaliacoes.filter((a) => !a.aprovado);
  const publicadas = avaliacoes.filter((a) => a.aprovado);
  const [filtro, setFiltro] = useState<Filtro>(aguardando.length > 0 || publicadas.length === 0 ? "aguardando" : "publicadas");
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [apagar, setApagar] = useState<string | null>(null);

  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [nota, setNota] = useState(0);
  const [texto, setTexto] = useState("");
  const [publicar, setPublicar] = useState(true);
  const [erroNovo, setErroNovo] = useState("");
  const [salvando, setSalvando] = useState(false);

  const lista = filtro === "aguardando" ? aguardando : publicadas;

  async function mudar(id: string, aprovado: boolean) {
    setOcupado(id);
    setErro("");
    const { error } = await createClient().from("reviews").update({ aprovado }).eq("id", id);
    if (error) setErro("Não foi possível salvar. Tente de novo.");
    setOcupado(null);
    router.refresh();
  }

  async function remover(id: string) {
    setOcupado(id);
    setErro("");
    const { error } = await createClient().from("reviews").delete().eq("id", id);
    if (error) setErro("Não foi possível apagar. Tente de novo.");
    setOcupado(null);
    setApagar(null);
    router.refresh();
  }

  async function adicionar(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return setErroNovo("Escreva o nome de quem avaliou.");
    if (nota < 1) return setErroNovo("Escolha de 1 a 5 estrelas.");
    setSalvando(true);
    setErroNovo("");
    const { error } = await createClient().from("reviews").insert({
      tenant_id: estudioId,
      nome: nome.trim().slice(0, 120),
      nota,
      texto: texto.trim() ? texto.trim().slice(0, 1000) : null,
      aprovado: publicar,
    });
    setSalvando(false);
    if (error) return setErroNovo("Não foi possível salvar. Tente de novo.");
    setNome("");
    setNota(0);
    setTexto("");
    setAberto(false);
    setFiltro(publicar ? "publicadas" : "aguardando");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrar avaliações">
          {(
            [
              ["aguardando", `Aguardando aprovação (${aguardando.length})`],
              ["publicadas", `Publicadas (${publicadas.length})`],
            ] as [Filtro, string][]
          ).map(([f, r]) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filtro === f}
              className={`botao ${filtro === f ? "" : "claro"}`}
              onClick={() => setFiltro(f)}
            >
              {r}
            </button>
          ))}
        </div>
        <button type="button" className="botao claro" aria-expanded={aberto} onClick={() => setAberto((v) => !v)}>
          {aberto ? "Fechar" : "Adicionar avaliação"}
        </button>
      </div>

      {aberto && (
        <form onSubmit={adicionar} className="quadro flex flex-col gap-4">
          <div>
            <h2 className="font-head text-2xl">Adicionar avaliação</h2>
            <p className="mt-1 text-sm text-muted">
              Para depoimentos que você recebeu por fora, como uma mensagem do cliente.
            </p>
          </div>
          <div>
            <span className="rotulo">Nota</span>
            <EscolherNota valor={nota} aoMudar={(n) => { setNota(n); setErroNovo(""); }} tamanho={30} />
          </div>
          <div>
            <label className="rotulo" htmlFor="nv-nome">Nome de quem avaliou</label>
            <input id="nv-nome" className="campo" maxLength={120} value={nome} onChange={(e) => { setNome(e.target.value); setErroNovo(""); }} />
          </div>
          <div>
            <label className="rotulo" htmlFor="nv-texto">O que a pessoa disse</label>
            <textarea id="nv-texto" className="campo" maxLength={1000} value={texto} onChange={(e) => setTexto(e.target.value)} />
          </div>
          <div className="flex items-center gap-3">
            <button type="button" role="switch" aria-checked={publicar} aria-labelledby="nv-pub" className="chave" onClick={() => setPublicar((v) => !v)} />
            <span id="nv-pub" className="text-sm">Já publicar no site</span>
          </div>
          {erroNovo && <p className="text-sm text-[#b3261e]" role="alert">{erroNovo}</p>}
          <button type="submit" className="botao self-start" disabled={salvando}>
            {salvando ? "Salvando..." : "Salvar avaliação"}
          </button>
        </form>
      )}

      {erro && <p className="text-sm text-[#b3261e]" role="alert">{erro}</p>}

      {lista.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center">
          <div className="font-head text-2xl">
            {avaliacoes.length === 0
              ? "Ainda sem avaliações"
              : filtro === "aguardando"
                ? "Nada aguardando aprovação"
                : "Nenhuma avaliação publicada"}
          </div>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            {avaliacoes.length === 0
              ? "Mande o link de avaliação para um cliente ou adicione um depoimento que você já recebeu."
              : filtro === "aguardando"
                ? "As novas avaliações aparecem aqui para você decidir se publica."
                : "Aprove uma avaliação para ela aparecer no seu site."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {lista.map((a) => (
            <li key={a.id} className="quadro flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Estrelas nota={a.nota} />
                <span className="text-xs text-muted">{dataCurta(a.criado_em)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[15px] font-medium">{a.nome?.trim() || "Sem nome"}</span>
                {a.gallery_id && <span className="etiqueta">Veio de uma galeria</span>}
                <span className={`etiqueta ${a.aprovado ? "ok" : "alerta"}`}>{a.aprovado ? "No site" : "Aguardando"}</span>
              </div>
              {a.texto?.trim() ? (
                <p className="whitespace-pre-line break-words text-sm leading-relaxed text-muted">{a.texto}</p>
              ) : (
                <p className="text-sm text-faint">Sem comentário.</p>
              )}
              <div className="mt-auto flex flex-wrap gap-2 pt-2">
                {apagar === a.id ? (
                  <>
                    <span className="self-center text-sm">Apagar de vez?</span>
                    <button type="button" className="botao perigo" disabled={ocupado === a.id} onClick={() => remover(a.id)}>
                      Sim, apagar
                    </button>
                    <button type="button" className="botao claro" onClick={() => setApagar(null)}>
                      Cancelar
                    </button>
                  </>
                ) : (
                  <>
                    {a.aprovado ? (
                      <button type="button" className="botao claro" disabled={ocupado === a.id} onClick={() => mudar(a.id, false)}>
                        Ocultar do site
                      </button>
                    ) : (
                      <button type="button" className="botao" disabled={ocupado === a.id} onClick={() => mudar(a.id, true)}>
                        Aprovar
                      </button>
                    )}
                    <button type="button" className="botao perigo" disabled={ocupado === a.id} onClick={() => setApagar(a.id)}>
                      Apagar
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
