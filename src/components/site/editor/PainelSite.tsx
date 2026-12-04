"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Estudio } from "@/lib/estudio";
import { dataCurta, paraSlug } from "@/lib/formato";
import { blocosDaInicial } from "../blocos";
import { type PaginaDoSite, enderecoDaPagina } from "./tipos";
import Aparencia from "./Aparencia";

export type Aba = "paginas" | "blog" | "aparencia" | "menu";

const ABAS: { aba: Aba; nome: string }[] = [
  { aba: "paginas", nome: "Páginas" },
  { aba: "blog", nome: "Blog" },
  { aba: "aparencia", nome: "Aparência" },
  { aba: "menu", nome: "Menu" },
];

function EnderecoDoSite({ slug }: { slug: string }) {
  const [copiado, setCopiado] = useState(false);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/${slug}`);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // sem permissão para copiar: o endereço continua visível na tela
    }
  }
  return (
    <div className="quadro flex flex-wrap items-center justify-between gap-4 !py-4">
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-muted">Endereço do seu site</div>
        <div className="mt-1 truncate text-lg font-medium">/{slug}</div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="botao claro" onClick={copiar}>{copiado ? "Copiado" : "Copiar endereço"}</button>
        <a href={`/${slug}`} target="_blank" rel="noopener noreferrer" className="botao">Abrir site</a>
      </div>
    </div>
  );
}

export default function PainelSite({
  estudio,
  paginas,
  aba,
  galeriasNoPortfolio,
  produtosAtivos,
}: {
  estudio: Estudio;
  paginas: PaginaDoSite[];
  aba: Aba;
  galeriasNoPortfolio: number;
  produtosAtivos: number;
}) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [titulo, setTitulo] = useState("");

  const home = paginas.find((p) => p.slug === "home");
  const comuns = paginas.filter((p) => p.tipo === "pagina" && p.slug !== "home");
  const posts = paginas.filter((p) => p.tipo === "blog").sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1));
  const postsNoAr = posts.filter((p) => p.publicada).length;

  // roda uma gravação, mostra erro se houver e atualiza a tela
  async function gravar(acao: () => PromiseLike<{ error: unknown }>) {
    if (ocupado) return;
    setOcupado(true);
    setErro("");
    const { error } = await acao();
    if (error) setErro("Não foi possível gravar. Tente de novo.");
    router.refresh();
    setOcupado(false);
  }

  function slugLivre(texto: string, reserva: string): string {
    const usados = new Set(paginas.map((p) => p.slug));
    let base = paraSlug(texto) || reserva;
    if (base === "home") base = "inicio";
    let s = base;
    for (let n = 2; usados.has(s); n++) s = `${base}-${n}`;
    return s;
  }

  async function criar(tipo: "pagina" | "blog", ev: React.FormEvent) {
    ev.preventDefault();
    const t = titulo.trim();
    if (!t || ocupado) return;
    setOcupado(true);
    setErro("");
    const { data, error } = await createClient()
      .from("site_pages")
      .insert({
        tenant_id: estudio.id,
        slug: slugLivre(t, tipo === "blog" ? "post" : "pagina"),
        titulo: t,
        tipo,
        blocos: [],
        publicada: false,
        no_menu: tipo === "pagina",
        ordem: paginas.reduce((m, p) => Math.max(m, p.ordem), 0) + 1,
      })
      .select("id")
      .single();
    if (error || !data) {
      setErro("Não foi possível criar. Tente de novo.");
      setOcupado(false);
      return;
    }
    router.push(`/app/site/${data.id}`);
  }

  async function criarInicial() {
    if (ocupado) return;
    setOcupado(true);
    setErro("");
    const { data, error } = await createClient()
      .from("site_pages")
      .insert({
        tenant_id: estudio.id,
        slug: "home",
        titulo: "Página inicial",
        tipo: "pagina",
        blocos: blocosDaInicial(estudio.nome, estudio.bio),
        publicada: true,
        no_menu: false,
        ordem: 0,
      })
      .select("id")
      .single();
    if (error || !data) {
      setErro("Não foi possível criar a página inicial. Tente de novo.");
      setOcupado(false);
      return;
    }
    router.push(`/app/site/${data.id}`);
  }

  const publicar = (p: PaginaDoSite) =>
    gravar(() => createClient().from("site_pages").update({ publicada: !p.publicada, atualizado_em: new Date().toISOString() }).eq("id", p.id));

  const noMenu = (p: PaginaDoSite) =>
    gravar(() => createClient().from("site_pages").update({ no_menu: !p.no_menu }).eq("id", p.id));

  function apagar(p: PaginaDoSite) {
    if (!window.confirm(`Apagar "${p.titulo || p.slug}"? Não dá para desfazer.`)) return;
    void gravar(() => createClient().from("site_pages").delete().eq("id", p.id));
  }

  function mover(i: number, passo: -1 | 1) {
    const j = i + passo;
    if (j < 0 || j >= comuns.length) return;
    const nova = [...comuns];
    [nova[i], nova[j]] = [nova[j], nova[i]];
    void gravar(async () => {
      const supabase = createClient();
      const respostas = await Promise.all(
        nova.map((p, k) => (p.ordem === k + 1 ? null : supabase.from("site_pages").update({ ordem: k + 1 }).eq("id", p.id))),
      );
      return { error: respostas.find((r) => r?.error)?.error ?? null };
    });
  }

  function Linha({ p, i, ordenavel }: { p: PaginaDoSite; i: number; ordenavel: boolean }) {
    return (
      <li className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
        <div className="min-w-0 flex-1 basis-56">
          <Link href={`/app/site/${p.id}`} className="block truncate text-[1.05rem] font-medium hover:underline">
            {p.titulo || "Sem título"}
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span className="truncate">{enderecoDaPagina(estudio.slug, p)}</span>
            {p.tipo === "blog" && <span>{dataCurta(p.criado_em)}</span>}
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          <button type="button" role="switch" aria-checked={p.publicada} aria-label={`Publicar ${p.titulo || p.slug}`} className="chave" disabled={ocupado} onClick={() => publicar(p)} />
          {p.publicada ? "Publicada" : "Rascunho"}
        </label>
        <div className="flex flex-wrap gap-2">
          {ordenavel && (
            <>
              <button type="button" className="botao claro !px-3" disabled={ocupado || i === 0} onClick={() => mover(i, -1)} aria-label={`Subir ${p.titulo || p.slug}`}>↑</button>
              <button type="button" className="botao claro !px-3" disabled={ocupado || i === comuns.length - 1} onClick={() => mover(i, 1)} aria-label={`Descer ${p.titulo || p.slug}`}>↓</button>
            </>
          )}
          <Link href={`/app/site/${p.id}`} className="botao claro">Editar</Link>
          <button type="button" className="botao perigo" disabled={ocupado} onClick={() => apagar(p)}>Apagar</button>
        </div>
      </li>
    );
  }

  const formCriar = (tipo: "pagina" | "blog") => (
    <form onSubmit={(ev) => criar(tipo, ev)} className="quadro flex flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1 basis-64">
        <label className="rotulo" htmlFor="novo-titulo">{tipo === "blog" ? "Título do novo post" : "Título da nova página"}</label>
        <input id="novo-titulo" className="campo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} placeholder={tipo === "blog" ? "Ex.: Como escolher o local do ensaio" : "Ex.: Sobre mim"} />
      </div>
      <button type="submit" className="botao" disabled={ocupado || !titulo.trim()}>{tipo === "blog" ? "Criar post" : "Criar página"}</button>
    </form>
  );

  return (
    <div className="mt-8 flex flex-col gap-6">
      <EnderecoDoSite slug={estudio.slug} />

      <nav aria-label="Partes do site" className="-mx-5 flex gap-7 overflow-x-auto border-b border-line px-5 no-scrollbar md:mx-0 md:px-0">
        {ABAS.map((a) => (
          <Link
            key={a.aba}
            href={a.aba === "paginas" ? "/app/site" : `/app/site?aba=${a.aba}`}
            aria-current={aba === a.aba ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 pb-3 text-[1rem] transition ${aba === a.aba ? "border-ink font-medium text-ink" : "border-transparent text-muted hover:text-ink"}`}
          >
            {a.nome}
          </Link>
        ))}
      </nav>

      {erro && <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">{erro}</p>}

      {aba === "paginas" && (
        <>
          <div className="quadro flex flex-wrap items-center justify-between gap-4">
            {home ? (
              <>
                <div>
                  <div className="text-[1.05rem] font-medium">Página inicial</div>
                  <div className="mt-1 text-sm text-muted">
                    {home.publicada ? "É o que o visitante vê ao abrir seu site." : "Em rascunho. Enquanto isso, o visitante vê uma página montada sozinha com os dados do estúdio."}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-sm text-muted">
                    <button type="button" role="switch" aria-checked={home.publicada} aria-label="Publicar página inicial" className="chave" disabled={ocupado} onClick={() => publicar(home)} />
                    {home.publicada ? "Publicada" : "Rascunho"}
                  </label>
                  <Link href={`/app/site/${home.id}`} className="botao claro">Editar</Link>
                  <button type="button" className="botao perigo" disabled={ocupado} onClick={() => apagar(home)}>Apagar</button>
                </div>
              </>
            ) : (
              <>
                <div className="max-w-xl">
                  <div className="text-[1.05rem] font-medium">Você ainda não montou a página inicial</div>
                  <div className="mt-1 text-sm text-muted">
                    Por enquanto o site mostra uma página montada sozinha com o nome, a apresentação, o portfólio e os depoimentos do estúdio. Crie a sua para escolher o que aparece: ela já vem com capa, portfólio, depoimentos e contato.
                  </div>
                </div>
                <button type="button" className="pilula" disabled={ocupado} onClick={criarInicial}>Criar página inicial<i>↗</i></button>
              </>
            )}
          </div>

          {formCriar("pagina")}

          {comuns.length ? (
            <ul className="divide-y divide-line rounded-2xl border border-line bg-panel">
              {comuns.map((p, i) => <Linha key={p.id} p={p} i={i} ordenavel />)}
            </ul>
          ) : (
            <p className="rounded-2xl bg-panel-2 px-6 py-8 text-center text-muted">
              Nenhuma outra página ainda. Crie a primeira com o campo acima, por exemplo uma página sobre você ou sobre seus serviços.
            </p>
          )}
        </>
      )}

      {aba === "blog" && (
        <>
          {formCriar("blog")}
          {posts.length ? (
            <>
              <ul className="divide-y divide-line rounded-2xl border border-line bg-panel">
                {posts.map((p, i) => <Linha key={p.id} p={p} i={i} ordenavel={false} />)}
              </ul>
              <p className="text-sm text-muted">No site, os posts aparecem do mais novo para o mais antigo.</p>
            </>
          ) : (
            <p className="rounded-2xl bg-panel-2 px-6 py-8 text-center text-muted">
              Nenhum post ainda. Escreva o primeiro com o campo acima. O blog entra no menu do site quando houver um post publicado.
            </p>
          )}
        </>
      )}

      {aba === "aparencia" && <Aparencia estudio={estudio} />}

      {aba === "menu" && (
        <>
          <p className="max-w-2xl text-muted">
            O menu fica no topo do site, nesta ordem. Escolha quais das suas páginas entram nele e mude a ordem com as setas.
          </p>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-panel">
            <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <span className="font-medium">Início</span>
              <span className="text-sm text-muted">Sempre aparece</span>
            </li>
            {comuns.map((p, i) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 px-5 py-4">
                <div className="min-w-0 flex-1 basis-48">
                  <span className="block truncate font-medium">{p.titulo || p.slug}</span>
                  {!p.publicada && p.no_menu && <span className="text-sm text-muted">Só entra no menu depois de publicada.</span>}
                </div>
                <label className="flex items-center gap-2 text-sm text-muted">
                  <button type="button" role="switch" aria-checked={p.no_menu} aria-label={`Mostrar ${p.titulo || p.slug} no menu`} className="chave" disabled={ocupado} onClick={() => noMenu(p)} />
                  {p.no_menu ? "No menu" : "Fora do menu"}
                </label>
                <div className="flex gap-2">
                  <button type="button" className="botao claro !px-3" disabled={ocupado || i === 0} onClick={() => mover(i, -1)} aria-label={`Subir ${p.titulo || p.slug}`}>↑</button>
                  <button type="button" className="botao claro !px-3" disabled={ocupado || i === comuns.length - 1} onClick={() => mover(i, 1)} aria-label={`Descer ${p.titulo || p.slug}`}>↓</button>
                </div>
              </li>
            ))}
            {[
              { nome: "Portfólio", on: galeriasNoPortfolio > 0, sim: "Aparece porque há galerias publicadas no portfólio.", nao: "Entra sozinho quando você publicar uma galeria sem senha marcada para o portfólio." },
              { nome: "Blog", on: postsNoAr > 0, sim: "Aparece porque há posts publicados.", nao: "Entra sozinho quando você publicar o primeiro post." },
              { nome: "Loja", on: produtosAtivos > 0, sim: "Aparece porque há produtos à venda.", nao: "Entra sozinho quando você cadastrar um produto na loja." },
              { nome: "Contato", on: true, sim: "Sempre aparece.", nao: "" },
            ].map((x) => (
              <li key={x.nome} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <span className={x.on ? "font-medium" : "font-medium text-faint"}>{x.nome}</span>
                <span className="text-sm text-muted">{x.on ? x.sim : x.nao}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
