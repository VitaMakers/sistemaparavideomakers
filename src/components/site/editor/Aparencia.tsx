"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Estudio } from "@/lib/estudio";
import { FONTES, SITIO_CSS, TEMAS, corValida, estiloDoTema, nomeDaFonte, nomeDoTema, paletaDoTema } from "../tema";
import CampoImagem from "./CampoImagem";

export default function Aparencia({ estudio }: { estudio: Estudio }) {
  const router = useRouter();
  const [tema, setTema] = useState(nomeDoTema(estudio.tema));
  const [cor, setCor] = useState<string | null>(corValida(estudio.cor_destaque));
  const [fonte, setFonte] = useState(nomeDaFonte(estudio.fonte));
  const [logo, setLogo] = useState<string | null>(estudio.logo_chave);
  const [capa, setCapa] = useState<string | null>(estudio.capa_chave);
  const [estado, setEstado] = useState<"" | "salvando" | "salvo" | "erro">("");

  const mudou = <T,>(set: (v: T) => void) => (v: T) => { set(v); setEstado(""); };

  async function salvar() {
    setEstado("salvando");
    const { error } = await createClient()
      .from("tenants")
      .update({ tema, cor_destaque: cor, fonte, logo_chave: logo, capa_chave: capa })
      .eq("id", estudio.id);
    setEstado(error ? "erro" : "salvo");
    if (!error) router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <div className="flex flex-col gap-6">
        <section className="quadro">
          <h2 className="font-head text-2xl">Tema</h2>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Object.entries(TEMAS).map(([chave, t]) => (
              <button
                key={chave}
                type="button"
                aria-pressed={tema === chave}
                onClick={() => mudou(setTema)(chave)}
                className={`rounded-2xl border p-3 text-left transition ${tema === chave ? "border-ink" : "border-line hover:border-faint"}`}
              >
                <span className="flex h-14 items-end gap-1.5 rounded-xl border p-2" style={{ background: t.paleta.bg, borderColor: t.paleta.line }}>
                  <span className="h-4 w-4 rounded-full" style={{ background: t.paleta.ink }} />
                  <span className="h-4 w-4 rounded-full" style={{ background: t.paleta.accent }} />
                  <span className="h-4 w-4 rounded-full border" style={{ background: t.paleta.panel2, borderColor: t.paleta.line }} />
                </span>
                <span className="mt-2 block text-sm font-medium">{t.nome}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="quadro">
          <h2 className="font-head text-2xl">Cor de destaque</h2>
          <p className="mt-2 text-sm text-muted">Usada em detalhes e avisos do site. Sem escolher, vale a cor do tema.</p>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <input
              type="color"
              aria-label="Cor de destaque"
              value={cor ?? paletaDoTema(tema).accent}
              onChange={(e) => mudou(setCor)(e.target.value)}
              className="h-11 w-16 cursor-pointer rounded-xl border border-line bg-panel p-1"
            />
            <span className="text-sm text-muted">{cor ? cor.toUpperCase() : "Cor do tema"}</span>
            {cor && <button type="button" className="botao claro" onClick={() => mudou(setCor)(null)}>Limpar</button>}
          </div>
        </section>

        <section className="quadro">
          <h2 className="font-head text-2xl">Fonte dos títulos</h2>
          <div className="mt-5 flex flex-wrap gap-2">
            {Object.entries(FONTES).map(([chave, nome]) => (
              <button
                key={chave}
                type="button"
                aria-pressed={fonte === chave}
                onClick={() => mudou(setFonte)(chave)}
                className={`botao ${fonte === chave ? "" : "claro"}`}
              >
                {nome}
              </button>
            ))}
          </div>
        </section>

        <section className="quadro flex flex-col gap-6">
          <h2 className="font-head text-2xl">Imagens</h2>
          <CampoImagem estudioId={estudio.id} rotulo="Logo (aparece no menu, no lugar do nome)" valor={logo} onChange={mudou(setLogo)} contida />
          <CampoImagem estudioId={estudio.id} rotulo="Imagem de capa (aparece na página inicial montada sozinha e ao compartilhar o site)" valor={capa} onChange={mudou(setCapa)} />
        </section>

        <div className="flex flex-wrap items-center gap-4">
          <button type="button" className="botao" onClick={salvar} disabled={estado === "salvando"}>
            {estado === "salvando" ? "Salvando…" : "Salvar aparência"}
          </button>
          <span role="status" className="text-sm text-muted">
            {estado === "salvo" && "Aparência salva. O site já está com o novo visual."}
            {estado === "erro" && "Não foi possível salvar. Tente de novo."}
          </span>
        </div>
      </div>

      <div className="lg:sticky lg:top-28 lg:self-start">
        <div className="olho mb-3">Prévia</div>
        <style dangerouslySetInnerHTML={{ __html: SITIO_CSS }} />
        <div className="sitio overflow-hidden rounded-[24px] border border-line" data-fonte={fonte} style={estiloDoTema(tema, cor)}>
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
            <span className="fat truncate text-xl leading-none">{estudio.nome}</span>
            <span className="flex gap-4 text-xs text-muted"><span className="text-ink">Início</span><span>Portfólio</span><span>Contato</span></span>
          </div>
          <div className="px-5 py-8">
            <div className="fat text-5xl leading-[0.9]" style={{ overflowWrap: "anywhere" }}>{estudio.nome}</div>
            <h3 className="mt-6 font-head text-2xl leading-tight">Título de uma seção</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">Assim ficam os textos do site com o tema e a fonte escolhidos.</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="pilula">Botão<i>↗</i></span>
              <span className="etiqueta alerta">Destaque</span>
            </div>
            <div className="quadro mt-6 !p-4">
              <span className="rotulo">Campo de formulário</span>
              <input className="campo" readOnly value="" placeholder="Texto digitado" aria-label="Exemplo de campo" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
