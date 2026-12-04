"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { urlMidia } from "@/lib/midia";
import { paraSlug } from "@/lib/formato";
import { type Bloco, type TipoDeBloco, DESTINOS, TIPOS_DE_BLOCO, embedDeVideo, lerBlocos, nomeDoBloco, novoBloco } from "../blocos";
import { type PaginaDoSite, enderecoDaPagina } from "./tipos";
import CampoImagem from "./CampoImagem";
import { enviarImagem } from "./envio";

type OutraPagina = { slug: string; titulo: string };
type Muda = (parte: Record<string, unknown>) => void;

function Texto({ rotulo, valor, onChange, longo, max, dica }: { rotulo: string; valor: string; onChange: (v: string) => void; longo?: boolean; max?: number; dica?: string }) {
  const id = useId();
  return (
    <div>
      <label className="rotulo" htmlFor={id}>{rotulo}</label>
      {longo ? (
        <textarea id={id} className="campo" value={valor} maxLength={max} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} className="campo" value={valor} maxLength={max} onChange={(e) => onChange(e.target.value)} />
      )}
      {dica && <p className="mt-1.5 text-[13px] text-muted">{dica}</p>}
    </div>
  );
}

// Para onde um botão leva: lugares do site numa lista, ou um endereço de fora.
function Destino({ valor, onChange, paginas }: { valor: string; onChange: (v: string) => void; paginas: OutraPagina[] }) {
  const id = useId();
  const pronto = DESTINOS.some((d) => d.valor === valor) || (valor.startsWith("p:") && paginas.some((p) => `p:${p.slug}` === valor));
  const [outro, setOutro] = useState(!pronto);
  return (
    <div className="flex flex-col gap-3">
      <div>
        <label className="rotulo" htmlFor={id}>Para onde o botão leva</label>
        <select
          id={id}
          className="campo"
          value={outro ? "outro" : valor}
          onChange={(e) => {
            if (e.target.value === "outro") { setOutro(true); onChange(""); }
            else { setOutro(false); onChange(e.target.value); }
          }}
        >
          {DESTINOS.map((d) => <option key={d.valor} value={d.valor}>{d.nome}</option>)}
          {paginas.map((p) => <option key={p.slug} value={`p:${p.slug}`}>Página: {p.titulo}</option>)}
          <option value="outro">Outro endereço</option>
        </select>
      </div>
      {outro && <Texto rotulo="Endereço" valor={valor} onChange={onChange} max={500} dica="Cole o endereço completo, por exemplo https://exemplo.com.br" />}
    </div>
  );
}

function VariasFotos({ estudioId, imagens, onChange }: { estudioId: string; imagens: string[]; onChange: (v: string[]) => void }) {
  const id = useId();
  const [enviando, setEnviando] = useState(0);
  const [erro, setErro] = useState("");

  async function escolher(ev: React.ChangeEvent<HTMLInputElement>) {
    const arquivos = Array.from(ev.target.files ?? []);
    ev.target.value = "";
    if (!arquivos.length) return;
    setErro("");
    setEnviando(arquivos.length);
    const novas: string[] = [];
    let falhas = 0;
    for (const a of arquivos) {
      try {
        novas.push(await enviarImagem(estudioId, a));
      } catch {
        falhas++;
      }
      setEnviando((n) => n - 1);
    }
    setEnviando(0);
    if (novas.length) onChange([...imagens, ...novas].slice(0, 60));
    if (falhas) setErro(falhas === 1 ? "Uma imagem não pôde ser enviada." : `${falhas} imagens não puderam ser enviadas.`);
  }

  return (
    <div>
      {imagens.length > 0 && (
        <ul className="mb-4 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {imagens.map((c, i) => (
            <li key={c} className="relative">
              <img src={urlMidia(c)} alt="" className="aspect-square w-full rounded-xl bg-panel-2 object-cover" />
              <div className="mt-1 flex justify-between gap-1 text-[12px] text-muted">
                <button type="button" disabled={i === 0} className="disabled:opacity-30" aria-label="Mover para antes"
                  onClick={() => { const n = [...imagens]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; onChange(n); }}>←</button>
                <button type="button" className="hover:text-ink" onClick={() => onChange(imagens.filter((x) => x !== c))}>Tirar</button>
                <button type="button" disabled={i === imagens.length - 1} className="disabled:opacity-30" aria-label="Mover para depois"
                  onClick={() => { const n = [...imagens]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; onChange(n); }}>→</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <label htmlFor={id} className={`botao claro cursor-pointer ${enviando ? "pointer-events-none opacity-50" : ""}`}>
        {enviando ? `Enviando… faltam ${enviando}` : imagens.length ? "Enviar mais imagens" : "Enviar imagens"}
      </label>
      <input id={id} type="file" accept="image/*" multiple className="sr-only" onChange={escolher} disabled={enviando > 0} />
      {erro && <p role="alert" className="mt-2 text-sm text-[#b3261e]">{erro}</p>}
    </div>
  );
}

function FormDoBloco({ b, muda, estudioId, paginas }: { b: Bloco; muda: Muda; estudioId: string; paginas: OutraPagina[] }) {
  switch (b.tipo) {
    case "capa":
      return (
        <div className="flex flex-col gap-4">
          <Texto rotulo="Título" valor={b.titulo} onChange={(v) => muda({ titulo: v })} max={200} />
          <Texto rotulo="Subtítulo" valor={b.subtitulo} onChange={(v) => muda({ subtitulo: v })} longo max={600} />
          <CampoImagem estudioId={estudioId} rotulo="Imagem de fundo (opcional)" valor={b.imagem} onChange={(v) => muda({ imagem: v })} />
          <Texto rotulo="Texto do botão (deixe vazio para não mostrar botão)" valor={b.botao_texto} onChange={(v) => muda({ botao_texto: v })} max={60} />
          {b.botao_texto.trim() && <Destino valor={b.botao_link} onChange={(v) => muda({ botao_link: v })} paginas={paginas} />}
        </div>
      );
    case "texto":
      return (
        <div className="flex flex-col gap-4">
          <Texto rotulo="Título (opcional)" valor={b.titulo} onChange={(v) => muda({ titulo: v })} max={200} />
          <Texto rotulo="Texto" valor={b.texto} onChange={(v) => muda({ texto: v })} longo max={20000} dica="Deixe uma linha em branco para começar um novo parágrafo." />
        </div>
      );
    case "imagem":
      return (
        <div className="flex flex-col gap-4">
          <CampoImagem estudioId={estudioId} rotulo="Imagem" valor={b.imagem} onChange={(v) => muda({ imagem: v })} />
          <Texto rotulo="Legenda (opcional)" valor={b.legenda} onChange={(v) => muda({ legenda: v })} max={300} />
        </div>
      );
    case "fotos":
      return <VariasFotos estudioId={estudioId} imagens={b.imagens} onChange={(v) => muda({ imagens: v })} />;
    case "video": {
      const ok = !b.url.trim() || !!embedDeVideo(b.url);
      return (
        <div>
          <Texto rotulo="Link do vídeo" valor={b.url} onChange={(v) => muda({ url: v })} max={500} dica="Cole o link do vídeo no YouTube ou no Vimeo." />
          {!ok && <p role="alert" className="mt-2 text-sm text-[#b3261e]">Este link não é do YouTube nem do Vimeo. O vídeo não vai aparecer.</p>}
        </div>
      );
    }
    case "botao":
      return (
        <div className="flex flex-col gap-4">
          <Texto rotulo="Texto do botão" valor={b.texto} onChange={(v) => muda({ texto: v })} max={60} />
          <Destino valor={b.link} onChange={(v) => muda({ link: v })} paginas={paginas} />
        </div>
      );
    case "portfolio":
      return <Texto rotulo="Título da seção" valor={b.titulo} onChange={(v) => muda({ titulo: v })} max={200} dica="Mostra as galerias publicadas, sem senha, marcadas para aparecer no portfólio." />;
    case "depoimentos":
      return <Texto rotulo="Título da seção" valor={b.titulo} onChange={(v) => muda({ titulo: v })} max={200} dica="Mostra as avaliações que você aprovou." />;
    case "blog":
      return <Texto rotulo="Título da seção" valor={b.titulo} onChange={(v) => muda({ titulo: v })} max={200} dica="Mostra os três posts publicados mais recentes." />;
    case "loja":
      return <Texto rotulo="Título da seção" valor={b.titulo} onChange={(v) => muda({ titulo: v })} max={200} dica="Mostra até seis produtos à venda, com link para a loja." />;
    case "contato":
      return (
        <div className="flex flex-col gap-4">
          <Texto rotulo="Título da seção" valor={b.titulo} onChange={(v) => muda({ titulo: v })} max={200} />
          <Texto rotulo="Texto ao lado do formulário (opcional)" valor={b.texto} onChange={(v) => muda({ texto: v })} longo max={1000} dica="O botão de WhatsApp aparece sozinho quando o estúdio tem número cadastrado nos ajustes." />
        </div>
      );
    case "divisor":
      return <p className="text-sm text-muted">Uma linha fina de um lado ao outro.</p>;
    case "espaco":
      return (
        <div className="flex flex-wrap gap-2">
          {([["p", "Pequeno"], ["m", "Médio"], ["g", "Grande"]] as const).map(([v, nome]) => (
            <button key={v} type="button" aria-pressed={b.tamanho === v} className={`botao ${b.tamanho === v ? "" : "claro"}`} onClick={() => muda({ tamanho: v })}>{nome}</button>
          ))}
        </div>
      );
  }
}

export default function EditorPagina({
  pagina,
  estudio,
  outras,
}: {
  pagina: PaginaDoSite;
  estudio: { id: string; slug: string };
  outras: OutraPagina[];
}) {
  const router = useRouter();
  const ehHome = pagina.slug === "home" && pagina.tipo === "pagina";
  const ehBlog = pagina.tipo === "blog";

  const [titulo, setTitulo] = useState(pagina.titulo ?? "");
  const [slug, setSlug] = useState(pagina.slug);
  const [slugSalvo, setSlugSalvo] = useState(pagina.slug);
  const [resumo, setResumo] = useState(pagina.resumo ?? "");
  const [capa, setCapa] = useState<string | null>(pagina.capa_chave);
  const [seo, setSeo] = useState(pagina.seo_descricao ?? "");
  const [publicada, setPublicada] = useState(pagina.publicada);
  const [noMenu, setNoMenu] = useState(pagina.no_menu);
  const [blocos, setBlocos] = useState<Bloco[]>(() => lerBlocos(pagina.blocos));
  const [escolhendo, setEscolhendo] = useState(false);
  const [sujo, setSujo] = useState(false);
  const [estado, setEstado] = useState<"" | "salvando" | "salvo" | "erro">("");
  const [erro, setErro] = useState("");

  const tocar = <T,>(set: (v: T) => void) => (v: T) => { set(v); setSujo(true); setEstado(""); };
  function mudaBlocos(f: (atual: Bloco[]) => Bloco[]) {
    setBlocos(f);
    setSujo(true);
    setEstado("");
  }

  // avisa antes de fechar a aba com mudanças sem salvar
  useEffect(() => {
    if (!sujo) return;
    const avisa = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avisa);
    return () => window.removeEventListener("beforeunload", avisa);
  }, [sujo]);

  function adicionar(tipo: TipoDeBloco) {
    mudaBlocos((a) => [...a, novoBloco(tipo)]);
    setEscolhendo(false);
  }
  function mover(i: number, passo: -1 | 1) {
    mudaBlocos((a) => {
      const j = i + passo;
      if (j < 0 || j >= a.length) return a;
      const n = [...a];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  }

  async function salvar() {
    if (estado === "salvando") return;
    setErro("");
    if (!titulo.trim()) {
      setErro("Dê um título antes de salvar.");
      return;
    }
    const novoSlug = ehHome ? "home" : paraSlug(slug);
    if (!novoSlug || (!ehHome && novoSlug === "home")) {
      setErro("Escolha outro endereço para esta página.");
      return;
    }
    setEstado("salvando");
    const supabase = createClient();
    if (novoSlug !== slugSalvo) {
      const { data: igual } = await supabase.from("site_pages").select("id").eq("tenant_id", estudio.id).eq("slug", novoSlug).neq("id", pagina.id).limit(1);
      if (igual?.length) {
        setEstado("");
        setErro("Já existe uma página ou post com esse endereço. Escolha outro.");
        return;
      }
    }
    const { error } = await supabase
      .from("site_pages")
      .update({
        titulo: titulo.trim(),
        slug: novoSlug,
        resumo: ehBlog ? resumo.trim() || null : null,
        capa_chave: ehBlog ? capa : null,
        seo_descricao: seo.trim() || null,
        publicada,
        no_menu: ehHome || ehBlog ? false : noMenu,
        blocos,
        atualizado_em: new Date().toISOString(),
      })
      .eq("id", pagina.id);
    if (error) {
      setEstado("erro");
      setErro((error as { code?: string }).code === "23505" ? "Já existe uma página ou post com esse endereço. Escolha outro." : "Não foi possível salvar. Tente de novo.");
      return;
    }
    setSlug(novoSlug);
    setSlugSalvo(novoSlug);
    setSujo(false);
    setEstado("salvo");
    router.refresh();
  }

  const voltar = ehBlog ? "/app/site?aba=blog" : "/app/site";
  const endereco = enderecoDaPagina(estudio.slug, { slug: slugSalvo, tipo: pagina.tipo });

  return (
    <div className="mx-auto max-w-[920px] px-5 py-8 md:px-10 md:py-12">
      <Link
        href={voltar}
        className="text-sm text-muted hover:text-ink"
        onClick={(e) => { if (sujo && !window.confirm("Há mudanças sem salvar. Sair mesmo assim?")) e.preventDefault(); }}
      >
        ← {ehBlog ? "Blog" : "Páginas"}
      </Link>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="olho">{ehHome ? "Página inicial" : ehBlog ? "Post do blog" : "Página"}</div>
          <h1 className="mt-3 break-words font-head text-3xl leading-none md:text-[2.6rem]">{titulo.trim() || "Sem título"}</h1>
        </div>
        <a href={endereco} target="_blank" rel="noopener noreferrer" className="botao claro">{ehBlog ? "Ver post" : "Ver página"}</a>
      </div>
      {sujo && <p className="mt-3 text-sm text-muted">O botão acima mostra a última versão salva.</p>}

      <section className="quadro mt-8 flex flex-col gap-4">
        <Texto rotulo="Título" valor={titulo} onChange={tocar(setTitulo)} max={120} />
        {!ehHome && (
          <Texto
            rotulo="Endereço"
            valor={slug}
            onChange={tocar(setSlug)}
            max={60}
            dica={`Fica em /${estudio.slug}/${ehBlog ? "blog" : "p"}/${paraSlug(slug) || "…"}`}
          />
        )}
        {ehBlog && (
          <>
            <Texto rotulo="Resumo (aparece na lista de posts)" valor={resumo} onChange={tocar(setResumo)} longo max={400} />
            <CampoImagem estudioId={estudio.id} rotulo="Imagem de capa do post" valor={capa} onChange={tocar(setCapa)} />
          </>
        )}
        <div className="flex flex-wrap gap-x-8 gap-y-3 pt-1">
          <label className="flex items-center gap-3 text-sm">
            <button type="button" role="switch" aria-checked={publicada} aria-label="Publicada" className="chave" onClick={() => tocar(setPublicada)(!publicada)} />
            {publicada ? "Publicada: qualquer pessoa pode ver" : "Rascunho: só você vê"}
          </label>
          {!ehHome && !ehBlog && (
            <label className="flex items-center gap-3 text-sm">
              <button type="button" role="switch" aria-checked={noMenu} aria-label="Aparece no menu" className="chave" onClick={() => tocar(setNoMenu)(!noMenu)} />
              {noMenu ? "Aparece no menu do site" : "Fora do menu do site"}
            </label>
          )}
        </div>
      </section>

      <h2 className="mt-10 font-head text-2xl">Blocos</h2>
      <p className="mt-2 text-sm text-muted">A página é montada com os blocos abaixo, de cima para baixo.</p>

      {blocos.length === 0 && (
        <p className="mt-5 rounded-2xl bg-panel-2 px-6 py-8 text-center text-muted">Esta página ainda não tem blocos. Adicione o primeiro.</p>
      )}

      <ol className="mt-5 flex flex-col gap-4">
        {blocos.map((b, i) => (
          <li key={b.id} className="quadro">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <span className="etiqueta">{i + 1} · {nomeDoBloco(b.tipo)}</span>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="botao claro !px-3 !py-2" disabled={i === 0} onClick={() => mover(i, -1)}>Subir</button>
                <button type="button" className="botao claro !px-3 !py-2" disabled={i === blocos.length - 1} onClick={() => mover(i, 1)}>Descer</button>
                <button
                  type="button"
                  className="botao perigo !px-3 !py-2"
                  onClick={() => { if (window.confirm(`Apagar o bloco "${nomeDoBloco(b.tipo)}"?`)) mudaBlocos((a) => a.filter((x) => x.id !== b.id)); }}
                >
                  Apagar
                </button>
              </div>
            </div>
            <FormDoBloco
              b={b}
              estudioId={estudio.id}
              paginas={outras}
              muda={(parte) => mudaBlocos((a) => a.map((x) => (x.id === b.id ? ({ ...x, ...parte } as Bloco) : x)))}
            />
          </li>
        ))}
      </ol>

      <div className="mt-5">
        {escolhendo ? (
          <div className="quadro">
            <div className="mb-4 flex items-center justify-between gap-3">
              <span className="font-medium">Escolha o tipo de bloco</span>
              <button type="button" className="text-sm text-muted hover:text-ink" onClick={() => setEscolhendo(false)}>Cancelar</button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
              {TIPOS_DE_BLOCO.map((t) => (
                <button key={t.tipo} type="button" onClick={() => adicionar(t.tipo)} className="rounded-xl border border-line p-4 text-left transition hover:border-ink">
                  <span className="block font-medium">{t.nome}</span>
                  <span className="mt-1 block text-[13px] leading-snug text-muted">{t.ajuda}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <button type="button" className="botao claro" onClick={() => setEscolhendo(true)}>Adicionar bloco</button>
        )}
      </div>

      <section className="quadro mt-10">
        <h2 className="font-head text-2xl">Para o Google</h2>
        <div className="mt-4">
          <Texto
            rotulo="Descrição curta da página"
            valor={seo}
            onChange={tocar(setSeo)}
            longo
            max={300}
            dica="Aparece embaixo do título nos resultados de busca e ao compartilhar o link."
          />
        </div>
      </section>

      <div className="sticky bottom-0 z-10 -mx-5 mt-8 flex flex-wrap items-center gap-4 border-t border-line bg-bg/95 px-5 py-4 backdrop-blur md:-mx-10 md:px-10">
        <button type="button" className="botao" onClick={salvar} disabled={estado === "salvando" || (!sujo && estado !== "erro")}>
          {estado === "salvando" ? "Salvando…" : "Salvar"}
        </button>
        <span role="status" className="text-sm text-muted">
          {erro ? <span className="text-[#b3261e]">{erro}</span> : estado === "salvo" ? "Tudo salvo." : sujo ? "Há mudanças sem salvar." : ""}
        </span>
      </div>
    </div>
  );
}
