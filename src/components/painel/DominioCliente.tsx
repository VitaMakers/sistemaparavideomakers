"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Estudio } from "@/lib/estudio";
import { limparDominio, dominioValido, registrosDNS } from "@/lib/dominio";
import {
  salvarDominio,
  conferirDominio,
  removerDominio,
  vercelDisponivel,
  type RespostaDominio,
} from "@/app/app/ajustes/dominio";

export default function DominioCliente({ estudio }: { estudio: Estudio }) {
  const router = useRouter();
  const [dominio, setDominio] = useState(estudio.dominio);
  const [verificado, setVerificado] = useState(estudio.dominio_verificado);
  const [campo, setCampo] = useState("");
  const [estado, setEstado] = useState<"parado" | "salvando" | "conferindo" | "removendo">("parado");
  const [erro, setErro] = useState("");
  const [recado, setRecado] = useState("");
  const [auto, setAuto] = useState<boolean | null>(null);
  const [copiado, setCopiado] = useState("");

  useEffect(() => {
    vercelDisponivel().then(setAuto).catch(() => setAuto(false));
  }, []);

  function aplicar(r: RespostaDominio) {
    if (!r.ok) {
      setErro(r.erro === "em_uso_vercel" ? "Esse domínio já está ligado a outra conta na Vercel." : r.erro || "Não deu certo.");
      return false;
    }
    setDominio(r.dominio ?? null);
    setVerificado(!!r.verificado);
    setErro("");
    router.refresh();
    return true;
  }

  async function salvar() {
    const d = limparDominio(campo);
    if (!dominioValido(d)) {
      setErro("Esse endereço não parece um domínio. Exemplo: www.seuestudio.com.br");
      return;
    }
    setEstado("salvando");
    setRecado("");
    try {
      const r = await salvarDominio(d);
      if (aplicar(r)) {
        setCampo("");
        setRecado(
          r.verificado
            ? "Domínio ligado e funcionando."
            : "Domínio salvo. Agora crie o registro de DNS abaixo no provedor do seu domínio.",
        );
      }
    } catch {
      setErro("Não foi possível salvar. Tente de novo.");
    }
    setEstado("parado");
  }

  async function conferir() {
    setEstado("conferindo");
    setRecado("");
    setErro("");
    try {
      const r = await conferirDominio();
      if (r.ok) {
        setVerificado(!!r.verificado);
        if (r.verificado) setRecado("Tudo certo. Seu site já abre nesse domínio.");
        else if (r.vercel && !r.vercel.ligada)
          setRecado("A confirmação automática está desligada. Confira no provedor do domínio se o registro foi criado.");
        else if (r.vercel && !r.vercel.noProjeto)
          setRecado("O domínio ainda não foi adicionado na Vercel. Veja as instruções abaixo.");
        else setRecado("Ainda não está apontando. O DNS pode levar algumas horas para propagar. Tente de novo mais tarde.");
        router.refresh();
      } else setErro(r.erro || "Não deu para conferir.");
    } catch {
      setErro("Não foi possível conferir. Tente de novo.");
    }
    setEstado("parado");
  }

  async function remover() {
    if (!confirm("Remover o domínio próprio? Seu site volta a abrir só pelo endereço do sistema.")) return;
    setEstado("removendo");
    setRecado("");
    try {
      const r = await removerDominio();
      if (aplicar(r)) setRecado("");
    } catch {
      setErro("Não foi possível remover. Tente de novo.");
    }
    setEstado("parado");
  }

  async function copiar(texto: string, qual: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(qual);
      setTimeout(() => setCopiado(""), 1800);
    } catch {
      /* navegador sem permissão de cópia */
    }
  }

  const registros = dominio ? registrosDNS(dominio) : [];

  return (
    <section id="dominio" className="quadro scroll-mt-40 md:scroll-mt-28" aria-label="Domínio próprio">
      <h2 className="font-head text-2xl">Domínio próprio</h2>
      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
        Use o seu próprio endereço (como www.seuestudio.com.br) no lugar do endereço do sistema. Você precisa já ter
        comprado o domínio num registrador (Registro.br, GoDaddy, Hostinger e afins).
      </p>

      {!dominio ? (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex-1">
            <label htmlFor="dom" className="rotulo">
              Seu domínio
            </label>
            <input
              id="dom"
              className="campo"
              placeholder="www.seuestudio.com.br"
              value={campo}
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => setCampo(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && salvar()}
            />
          </div>
          <button type="button" className="botao sm:mt-7" onClick={salvar} disabled={estado === "salvando"}>
            {estado === "salvando" ? "Salvando…" : "Usar este domínio"}
          </button>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-panel-2 px-5 py-4">
            <div>
              <div className="text-lg font-medium">{dominio}</div>
              <div className="mt-1">
                {verificado ? (
                  <span className="etiqueta ok">No ar</span>
                ) : (
                  <span className="etiqueta alerta">Aguardando o DNS</span>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <a href={`https://${dominio}`} target="_blank" rel="noreferrer" className="botao claro">
                Abrir
              </a>
              <button type="button" className="botao perigo" onClick={remover} disabled={estado === "removendo"}>
                {estado === "removendo" ? "Removendo…" : "Remover"}
              </button>
            </div>
          </div>

          {!verificado && (
            <div>
              <p className="text-sm leading-relaxed text-muted">
                No painel do seu domínio (onde você comprou), crie este registro. Depois volte aqui e toque em
                “Conferir”. O DNS costuma levar de alguns minutos a algumas horas para valer.
              </p>
              <div className="mt-4 overflow-hidden rounded-2xl border border-line">
                <table className="w-full text-left text-sm">
                  <thead className="bg-panel-2 text-xs uppercase tracking-wide text-muted">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Tipo</th>
                      <th className="px-4 py-2.5 font-medium">Nome</th>
                      <th className="px-4 py-2.5 font-medium">Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {registros.map((r) => (
                      <tr key={r.tipo} className="border-t border-line">
                        <td className="px-4 py-3 font-medium">{r.tipo}</td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            className="underline-offset-2 hover:underline"
                            onClick={() => copiar(r.nome, `nome-${r.tipo}`)}
                            title="Copiar"
                          >
                            {copiado === `nome-${r.tipo}` ? "copiado" : r.nome}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            className="break-all text-left underline-offset-2 hover:underline"
                            onClick={() => copiar(r.valor, `valor-${r.tipo}`)}
                            title="Copiar"
                          >
                            {copiado === `valor-${r.tipo}` ? "copiado" : r.valor}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {auto === false && (
                <p className="mt-4 rounded-2xl bg-accent-soft px-4 py-3 text-sm text-accent">
                  A ligação automática com a Vercel ainda não está configurada nesta instalação. Enquanto isso, além do
                  registro acima, o domínio precisa ser adicionado uma vez na conta da Vercel do projeto. Depois disso
                  ele passa a funcionar.
                </p>
              )}

              <button type="button" className="botao mt-4" onClick={conferir} disabled={estado === "conferindo"}>
                {estado === "conferindo" ? "Conferindo…" : "Conferir"}
              </button>
            </div>
          )}
        </div>
      )}

      <p aria-live="polite" className="mt-4 text-sm">
        {erro && <span className="text-[#b3261e]">{erro}</span>}
        {!erro && recado && <span className="text-[#2f6a35]">{recado}</span>}
      </p>
    </section>
  );
}
