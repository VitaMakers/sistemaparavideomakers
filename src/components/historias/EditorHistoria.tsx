"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { urlMidia } from "@/lib/midia";
import LinkPublico from "@/components/cartao/LinkPublico";
import { apagarArquivos, subirArquivo } from "./arquivos";
import type { Tela } from "./tipos";

type Inicial = {
  id: string;
  titulo: string;
  slug: string;
  capa: string | null;
  telas: Tela[];
  publicada: boolean;
  visualizacoes: number;
};

const MAX_TELAS = 60;

export default function EditorHistoria({
  estudioId,
  estudioSlug,
  inicial,
}: {
  estudioId: string;
  estudioSlug: string;
  inicial: Inicial;
}) {
  const router = useRouter();
  const arquivo = useRef<HTMLInputElement>(null);
  const [telas, setTelasEstado] = useState<Tela[]>(inicial.telas);
  const telasRef = useRef<Tela[]>(inicial.telas);
  const [capa, setCapaEstado] = useState<string | null>(inicial.capa);
  const capaRef = useRef<string | null>(inicial.capa);
  const [publicada, setPublicada] = useState(inicial.publicada);
  const [titulo, setTitulo] = useState(inicial.titulo);
  const [tituloSalvo, setTituloSalvo] = useState(inicial.titulo);
  const [envio, setEnvio] = useState<{ feitos: number; total: number } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const [sobre, setSobre] = useState(false);

  const setTelas = (t: Tela[]) => {
    telasRef.current = t;
    setTelasEstado(t);
  };
  const setCapa = (c: string | null) => {
    capaRef.current = c;
    setCapaEstado(c);
  };
  const erro = (texto: string) => setAviso({ tipo: "erro", texto });
  const ok = (texto: string) => setAviso({ tipo: "ok", texto });

  // Grava no banco. Devolve true se deu certo.
  async function gravar(campos: Record<string, unknown>): Promise<boolean> {
    const { error } = await createClient().from("historias").update(campos).eq("id", inicial.id);
    if (error) {
      erro("Não foi possível salvar. Tente de novo.");
      return false;
    }
    return true;
  }

  async function enviar(lista: FileList | File[] | null) {
    const files = Array.from(lista ?? []).filter((f) => f.type.startsWith("image/") || f.type.startsWith("video/"));
    if (!files.length) {
      if (lista && Array.from(lista).length) erro("Escolha arquivos de foto ou de vídeo.");
      return;
    }
    const cabem = MAX_TELAS - telasRef.current.length;
    if (cabem <= 0) return erro(`Uma história tem no máximo ${MAX_TELAS} telas.`);
    const fila = files.slice(0, cabem);
    setAviso(null);
    setEnvio({ feitos: 0, total: fila.length });
    const supabase = createClient();
    const falhas: string[] = [];
    let feitos = 0;
    for (const f of fila) {
      const r = await subirArquivo(supabase, estudioId, "historias", f);
      if ("erro" in r) {
        falhas.push(f.name);
      } else {
        const nova: Tela = { chave: r.chave, tipo: f.type.startsWith("video/") ? "video" : "image", texto: "" };
        const proximas = [...telasRef.current, nova];
        const novaCapa = capaRef.current ?? nova.chave;
        const { error } = await supabase
          .from("historias")
          .update({ slides: proximas, capa_chave: novaCapa })
          .eq("id", inicial.id);
        if (error) {
          await apagarArquivos(supabase, estudioId, [r.chave]);
          falhas.push(f.name);
        } else {
          setTelas(proximas);
          setCapa(novaCapa);
        }
      }
      feitos += 1;
      setEnvio({ feitos, total: fila.length });
    }
    setEnvio(null);
    if (arquivo.current) arquivo.current.value = "";
    if (falhas.length) {
      erro(
        `Não foi possível enviar: ${falhas.join(", ")}. O arquivo pode ser grande demais ou a internet caiu no meio.`,
      );
    } else if (files.length > fila.length) {
      erro(`Só couberam ${fila.length} arquivos: uma história tem no máximo ${MAX_TELAS} telas.`);
    } else {
      ok(fila.length === 1 ? "Tela adicionada." : `${fila.length} telas adicionadas.`);
    }
    router.refresh();
  }

  async function mover(i: number, d: -1 | 1) {
    const j = i + d;
    const atual = telasRef.current;
    if (j < 0 || j >= atual.length || ocupado) return;
    const c = [...atual];
    [c[i], c[j]] = [c[j], c[i]];
    setTelas(c);
    setOcupado(true);
    if (!(await gravar({ slides: c }))) setTelas(atual);
    else setAviso(null);
    setOcupado(false);
  }

  async function salvarLegenda(chave: string, texto: string) {
    const atual = telasRef.current;
    const antes = atual.find((t) => t.chave === chave);
    const limpo = texto.trim().slice(0, 280);
    if (!antes || antes.texto === limpo) return;
    const c = atual.map((t) => (t.chave === chave ? { ...t, texto: limpo } : t));
    setTelas(c);
    if (await gravar({ slides: c })) ok("Legenda salva.");
    else setTelas(atual);
  }

  async function removerTela(chave: string) {
    if (ocupado) return;
    const atual = telasRef.current;
    const c = atual.filter((t) => t.chave !== chave);
    const novaCapa = capaRef.current === chave ? (c[0]?.chave ?? null) : capaRef.current;
    const campos: Record<string, unknown> = { slides: c, capa_chave: novaCapa };
    const despublicou = c.length === 0 && publicada;
    if (despublicou) campos.publicada = false;
    setOcupado(true);
    if (await gravar(campos)) {
      setTelas(c);
      setCapa(novaCapa);
      if (despublicou) setPublicada(false);
      await apagarArquivos(createClient(), estudioId, [chave]);
      ok(despublicou ? "Tela removida. A história ficou sem telas e saiu do ar." : "Tela removida.");
      router.refresh();
    }
    setOcupado(false);
  }

  async function escolherCapa(chave: string) {
    if (capaRef.current === chave) return;
    const antes = capaRef.current;
    setCapa(chave);
    if (await gravar({ capa_chave: chave })) {
      ok("Capa escolhida.");
      router.refresh();
    } else setCapa(antes);
  }

  async function alternarPublicada() {
    if (ocupado) return;
    const nova = !publicada;
    if (nova && telasRef.current.length === 0) return erro("Adicione pelo menos uma foto ou vídeo antes de publicar.");
    setOcupado(true);
    if (await gravar({ publicada: nova })) {
      setPublicada(nova);
      ok(nova ? "História publicada. Quem tiver o link já consegue ver." : "História fora do ar.");
      router.refresh();
    }
    setOcupado(false);
  }

  async function salvarTitulo() {
    const t = titulo.trim().slice(0, 120);
    if (!t) {
      setTitulo(tituloSalvo);
      return;
    }
    if (t === tituloSalvo) return;
    if (await gravar({ titulo: t })) {
      setTituloSalvo(t);
      setTitulo(t);
      ok("Título salvo.");
      router.refresh();
    }
  }

  async function apagarHistoria() {
    setOcupado(true);
    const supabase = createClient();
    const chaves = telasRef.current.map((t) => t.chave);
    const { error } = await supabase.from("historias").delete().eq("id", inicial.id);
    if (error) {
      erro("Não foi possível apagar a história. Tente de novo.");
      setOcupado(false);
      return;
    }
    await apagarArquivos(supabase, estudioId, chaves);
    router.push("/app/historias");
    router.refresh();
  }

  const caminho = `/${estudioSlug}/h/${inicial.slug}`;
  const enviando = envio !== null;

  return (
    <div className="mt-5 flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 flex-1 basis-72">
          <div className="olho">História</div>
          <label className="sr-only" htmlFor="eh-titulo">Título da história</label>
          <input
            id="eh-titulo"
            className="mt-2 w-full rounded-xl border border-transparent bg-transparent py-1 font-head text-4xl leading-tight outline-none hover:border-line focus:border-ink focus:px-3 md:text-5xl"
            maxLength={120}
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            onBlur={salvarTitulo}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            }}
          />
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            <span className={`etiqueta ${publicada ? "ok" : ""}`}>{publicada ? "Publicada" : "Rascunho"}</span>
            <span>{telas.length === 1 ? "1 tela" : `${telas.length} telas`}</span>
            <span>·</span>
            <span>{inicial.visualizacoes === 1 ? "1 visualização" : `${inicial.visualizacoes} visualizações`}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span id="eh-pub" className="text-sm">{publicada ? "No ar" : "Publicar"}</span>
          <button type="button" role="switch" aria-checked={publicada} aria-labelledby="eh-pub" className="chave" disabled={ocupado} onClick={alternarPublicada} />
        </div>
      </div>

      <div
        className={`min-h-[1.25rem] text-sm ${aviso?.tipo === "erro" ? "text-[#b3261e]" : "text-muted"}`}
        role="status"
        aria-live="polite"
      >
        {aviso?.texto}
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="flex min-w-0 flex-col gap-5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setSobre(true);
            }}
            onDragLeave={() => setSobre(false)}
            onDrop={(e) => {
              e.preventDefault();
              setSobre(false);
              if (!enviando) enviar(e.dataTransfer.files);
            }}
            className={`flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-9 text-center transition-colors ${
              sobre ? "border-ink bg-panel-2" : "border-line"
            }`}
          >
            <p className="max-w-md text-sm text-muted">
              Fotos e vídeos na vertical ocupam a tela inteira do celular. Cada arquivo vira uma tela da história.
            </p>
            <button type="button" className="botao" disabled={enviando} onClick={() => arquivo.current?.click()}>
              {enviando ? `Enviando ${Math.min(envio.feitos + 1, envio.total)} de ${envio.total}...` : "Adicionar fotos e vídeos"}
            </button>
            <input
              ref={arquivo}
              type="file"
              accept="image/*,video/*"
              multiple
              className="hidden"
              onChange={(e) => enviar(e.target.files)}
            />
          </div>

          {telas.length > 0 && (
            <ol className="flex flex-col gap-3">
              {telas.map((t, i) => (
                <li key={t.chave} className="flex gap-4 rounded-2xl border border-line bg-panel p-3">
                  <div className="relative aspect-[9/16] w-24 flex-none overflow-hidden rounded-xl bg-panel-2 sm:w-28">
                    {t.tipo === "video" ? (
                      <video src={`${urlMidia(t.chave)}#t=0.1`} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={urlMidia(t.chave)} alt="" loading="lazy" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-medium">Tela {i + 1}</span>
                      <span className="etiqueta">{t.tipo === "video" ? "Vídeo" : "Foto"}</span>
                      {capa === t.chave && <span className="etiqueta alerta">Capa</span>}
                    </div>
                    <div>
                      <label className="sr-only" htmlFor={`leg-${t.chave}`}>Legenda da tela {i + 1}</label>
                      <textarea
                        id={`leg-${t.chave}`}
                        className="campo !min-h-[64px]"
                        placeholder="Legenda (opcional)"
                        maxLength={280}
                        defaultValue={t.texto}
                        onBlur={(e) => salvarLegenda(t.chave, e.target.value)}
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className="botao claro" disabled={i === 0 || ocupado} onClick={() => mover(i, -1)}>
                        Subir
                      </button>
                      <button type="button" className="botao claro" disabled={i === telas.length - 1 || ocupado} onClick={() => mover(i, 1)}>
                        Descer
                      </button>
                      {capa !== t.chave && (
                        <button type="button" className="botao claro" onClick={() => escolherCapa(t.chave)}>
                          Usar como capa
                        </button>
                      )}
                      <button type="button" className="botao perigo" disabled={ocupado} onClick={() => removerTela(t.chave)}>
                        Remover
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-6 lg:self-start">
          <section className="quadro flex flex-col gap-4">
            <h2 className="font-head text-2xl">Compartilhar</h2>
            <LinkPublico
              caminho={caminho}
              textoWhats={`${tituloSalvo}:`}
              nomeArquivo={`historia-${inicial.slug}`}
              aviso={
                publicada
                  ? undefined
                  : "A história ainda é um rascunho: por enquanto só você consegue abrir este link. Publique para os outros verem."
              }
            />
          </section>

          <section className="quadro flex flex-col items-start gap-3">
            <h2 className="font-head text-2xl">Apagar história</h2>
            <p className="text-sm text-muted">Apaga a história e todos os arquivos dela. Não dá para desfazer.</p>
            {confirmarApagar ? (
              <div className="flex flex-wrap gap-2">
                <button type="button" className="botao perigo" disabled={ocupado} onClick={apagarHistoria}>
                  Sim, apagar tudo
                </button>
                <button type="button" className="botao claro" onClick={() => setConfirmarApagar(false)}>
                  Cancelar
                </button>
              </div>
            ) : (
              <button type="button" className="botao perigo" disabled={enviando} onClick={() => setConfirmarApagar(true)}>
                Apagar história
              </button>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
