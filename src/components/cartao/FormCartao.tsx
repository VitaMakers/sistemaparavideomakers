"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { urlMidia } from "@/lib/midia";
import { apagarArquivos, subirArquivo } from "@/components/historias/arquivos";
import CartaoVisual from "./CartaoVisual";
import { type CartaoExtra, type DadosCartao, type LinkExtra, urlSegura } from "./dados";

export type InicialCartao = {
  id: string;
  slug: string;
  nome: string;
  bio: string;
  cidade: string;
  whatsapp: string;
  email: string;
  instagram: string;
  facebook: string;
  youtube: string;
  tiktok: string;
  logo: string | null;
  extra: CartaoExtra;
};

const BOTOES: { chave: keyof CartaoExtra["mostrar"]; titulo: string; ajuda: string }[] = [
  { chave: "site", titulo: "Site", ajuda: "Botão que leva para o seu site." },
  { chave: "portfolio", titulo: "Portfólio", ajuda: "Botão que leva para o portfólio do site." },
  { chave: "loja", titulo: "Loja", ajuda: "Botão que leva para a loja do site." },
  { chave: "avaliacoes", titulo: "Avaliações", ajuda: "Mostra a nota e os depoimentos já publicados." },
];

export default function FormCartao({ inicial }: { inicial: InicialCartao }) {
  const router = useRouter();
  const arquivo = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({
    nome: inicial.nome,
    bio: inicial.bio,
    cidade: inicial.cidade,
    whatsapp: inicial.whatsapp,
    email: inicial.email,
    instagram: inicial.instagram,
    facebook: inicial.facebook,
    youtube: inicial.youtube,
    tiktok: inicial.tiktok,
    cargo: inicial.extra.cargo,
    telefone: inicial.extra.telefone,
  });
  const [links, setLinks] = useState<LinkExtra[]>(inicial.extra.links);
  const [mostrar, setMostrar] = useState(inicial.extra.mostrar);
  const [logo, setLogo] = useState<string | null>(inicial.logo);
  const [salvando, setSalvando] = useState(false);
  const [subindo, setSubindo] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  const campo = (k: keyof typeof f) => ({
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setF((a) => ({ ...a, [k]: e.target.value }));
      setAviso(null);
    },
  });

  const previa: DadosCartao = useMemo(
    () => ({
      nome: f.nome.trim() || inicial.nome,
      slug: inicial.slug,
      logo,
      bio: f.bio,
      cidade: f.cidade,
      email: f.email,
      whatsapp: f.whatsapp,
      instagram: f.instagram,
      facebook: f.facebook,
      youtube: f.youtube,
      tiktok: f.tiktok,
      extra: { cargo: f.cargo, telefone: f.telefone, links, mostrar },
    }),
    [f, links, mostrar, logo, inicial.nome, inicial.slug],
  );

  function mudarLink(i: number, p: Partial<LinkExtra>) {
    setLinks((ls) => ls.map((l, j) => (j === i ? { ...l, ...p } : l)));
    setAviso(null);
  }
  function moverLink(i: number, d: -1 | 1) {
    setLinks((ls) => {
      const j = i + d;
      if (j < 0 || j >= ls.length) return ls;
      const c = [...ls];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
  }

  async function trocarFoto(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setAviso({ tipo: "erro", texto: "Escolha um arquivo de imagem." });
      return;
    }
    setSubindo(true);
    setAviso(null);
    const supabase = createClient();
    const r = await subirArquivo(supabase, inicial.id, "site", file);
    if ("erro" in r) {
      setAviso({ tipo: "erro", texto: "Não foi possível enviar a imagem. Tente de novo." });
      setSubindo(false);
      return;
    }
    const { error } = await supabase.from("tenants").update({ logo_chave: r.chave }).eq("id", inicial.id);
    if (error) {
      await apagarArquivos(supabase, inicial.id, [r.chave]);
      setAviso({ tipo: "erro", texto: "Não foi possível salvar a imagem. Tente de novo." });
    } else {
      if (logo) await apagarArquivos(supabase, inicial.id, [logo]);
      setLogo(r.chave);
      router.refresh();
    }
    setSubindo(false);
    if (arquivo.current) arquivo.current.value = "";
  }

  async function tirarFoto() {
    if (!logo) return;
    setSubindo(true);
    const supabase = createClient();
    const { error } = await supabase.from("tenants").update({ logo_chave: null }).eq("id", inicial.id);
    if (error) {
      setAviso({ tipo: "erro", texto: "Não foi possível remover a imagem." });
    } else {
      await apagarArquivos(supabase, inicial.id, [logo]);
      setLogo(null);
      router.refresh();
    }
    setSubindo(false);
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!f.nome.trim()) {
      setAviso({ tipo: "erro", texto: "Preencha o nome." });
      return;
    }
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) {
      setAviso({ tipo: "erro", texto: "Confira o e-mail: parece incompleto." });
      return;
    }
    const limpos: LinkExtra[] = [];
    for (const l of links) {
      const titulo = l.titulo.trim();
      const bruta = l.url.trim();
      if (!titulo && !bruta) continue;
      if (!titulo) {
        setAviso({ tipo: "erro", texto: "Há um link sem nome. Escreva o texto do botão ou remova o link." });
        return;
      }
      const url = urlSegura(bruta);
      if (!url) {
        setAviso({
          tipo: "erro",
          texto: `O endereço do link "${titulo}" precisa começar com http:// ou https://`,
        });
        return;
      }
      limpos.push({ titulo: titulo.slice(0, 60), url });
    }

    setSalvando(true);
    setAviso(null);
    const supabase = createClient();
    const vazio = (t: string) => (t.trim() ? t.trim() : null);
    const { error } = await supabase
      .from("tenants")
      .update({
        nome: f.nome.trim(),
        bio: vazio(f.bio),
        cidade: vazio(f.cidade),
        whatsapp: vazio(f.whatsapp),
        email_contato: vazio(f.email),
        instagram: vazio(f.instagram),
        facebook: vazio(f.facebook),
        youtube: vazio(f.youtube),
        tiktok: vazio(f.tiktok),
        cartao: { cargo: f.cargo.trim(), telefone: f.telefone.trim(), links: limpos, mostrar },
      })
      .eq("id", inicial.id);
    setSalvando(false);
    if (error) {
      setAviso({ tipo: "erro", texto: "Não foi possível salvar. Tente de novo." });
      return;
    }
    setLinks(limpos);
    setAviso({ tipo: "ok", texto: "Cartão salvo." });
    router.refresh();
  }

  const foto = urlMidia(logo);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
      <form onSubmit={salvar} className="flex min-w-0 flex-col gap-6">
        <section className="quadro flex flex-col gap-5">
          <h2 className="font-head text-2xl">Quem é você</h2>
          <div className="flex flex-wrap items-center gap-4">
            {foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={foto} alt="" className="h-20 w-20 rounded-full border border-line object-cover" />
            ) : (
              <div className="h-20 w-20 rounded-full border border-dashed border-line bg-panel-2" />
            )}
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-2">
                <button type="button" className="botao claro" disabled={subindo} onClick={() => arquivo.current?.click()}>
                  {subindo ? "Enviando..." : foto ? "Trocar foto ou logo" : "Enviar foto ou logo"}
                </button>
                {foto && (
                  <button type="button" className="botao perigo" disabled={subindo} onClick={tirarFoto}>
                    Remover
                  </button>
                )}
              </div>
              <p className="text-xs text-muted">A mesma imagem aparece no seu site.</p>
            </div>
            <input
              ref={arquivo}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => trocarFoto(e.target.files?.[0])}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="rotulo" htmlFor="c-nome">Nome</label>
              <input id="c-nome" className="campo" maxLength={80} required {...campo("nome")} />
            </div>
            <div>
              <label className="rotulo" htmlFor="c-cargo">O que você faz</label>
              <input id="c-cargo" className="campo" maxLength={60} {...campo("cargo")} />
            </div>
            <div className="sm:col-span-2">
              <label className="rotulo" htmlFor="c-cidade">Cidade</label>
              <input id="c-cidade" className="campo" maxLength={80} {...campo("cidade")} />
            </div>
            <div className="sm:col-span-2">
              <label className="rotulo" htmlFor="c-bio">Apresentação</label>
              <textarea id="c-bio" className="campo" maxLength={400} {...campo("bio")} />
            </div>
          </div>
        </section>

        <section className="quadro flex flex-col gap-5">
          <h2 className="font-head text-2xl">Contato</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="rotulo" htmlFor="c-whats">WhatsApp (com DDD)</label>
              <input id="c-whats" className="campo" inputMode="tel" autoComplete="tel" maxLength={30} {...campo("whatsapp")} />
            </div>
            <div>
              <label className="rotulo" htmlFor="c-tel">Telefone para salvar na agenda</label>
              <input id="c-tel" className="campo" inputMode="tel" maxLength={30} {...campo("telefone")} />
              <p className="mt-1.5 text-xs text-muted">Em branco, o cartão usa o WhatsApp.</p>
            </div>
            <div className="sm:col-span-2">
              <label className="rotulo" htmlFor="c-email">E-mail</label>
              <input id="c-email" type="email" className="campo" autoComplete="email" maxLength={160} {...campo("email")} />
            </div>
          </div>
        </section>

        <section className="quadro flex flex-col gap-5">
          <div>
            <h2 className="font-head text-2xl">Redes sociais</h2>
            <p className="mt-1 text-sm text-muted">Escreva o nome de usuário ou cole o endereço do perfil.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {(["instagram", "facebook", "youtube", "tiktok"] as const).map((r) => (
              <div key={r}>
                <label className="rotulo" htmlFor={`c-${r}`}>
                  {{ instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", tiktok: "TikTok" }[r]}
                </label>
                <input id={`c-${r}`} className="campo" maxLength={200} autoCapitalize="none" {...campo(r)} />
              </div>
            ))}
          </div>
        </section>

        <section className="quadro flex flex-col gap-4">
          <h2 className="font-head text-2xl">Botões do cartão</h2>
          {BOTOES.map((b) => (
            <div key={b.chave} className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-[15px] font-medium" id={`m-${b.chave}`}>{b.titulo}</div>
                <div className="text-sm text-muted">{b.ajuda}</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={mostrar[b.chave]}
                aria-labelledby={`m-${b.chave}`}
                className="chave"
                onClick={() => {
                  setMostrar((m) => ({ ...m, [b.chave]: !m[b.chave] }));
                  setAviso(null);
                }}
              />
            </div>
          ))}
        </section>

        <section className="quadro flex flex-col gap-4">
          <div>
            <h2 className="font-head text-2xl">Outros links</h2>
            <p className="mt-1 text-sm text-muted">
              Agendamento, orçamento, um vídeo... Cada link vira um botão no cartão.
            </p>
          </div>
          {links.map((l, i) => (
            <div key={i} className="flex flex-col gap-2 rounded-xl border border-line p-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  className="campo"
                  placeholder="Texto do botão"
                  aria-label={`Texto do botão ${i + 1}`}
                  maxLength={60}
                  value={l.titulo}
                  onChange={(e) => mudarLink(i, { titulo: e.target.value })}
                />
                <input
                  className="campo"
                  placeholder="https://"
                  aria-label={`Endereço do link ${i + 1}`}
                  inputMode="url"
                  autoCapitalize="none"
                  maxLength={500}
                  value={l.url}
                  onChange={(e) => mudarLink(i, { url: e.target.value })}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="botao claro" disabled={i === 0} onClick={() => moverLink(i, -1)}>
                  Subir
                </button>
                <button type="button" className="botao claro" disabled={i === links.length - 1} onClick={() => moverLink(i, 1)}>
                  Descer
                </button>
                <button
                  type="button"
                  className="botao perigo"
                  onClick={() => {
                    setLinks((ls) => ls.filter((_, j) => j !== i));
                    setAviso(null);
                  }}
                >
                  Remover
                </button>
              </div>
            </div>
          ))}
          {links.length < 20 && (
            <button
              type="button"
              className="botao claro self-start"
              onClick={() => setLinks((ls) => [...ls, { titulo: "", url: "" }])}
            >
              Adicionar link
            </button>
          )}
        </section>

        <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-4 rounded-full border border-line bg-panel px-3 py-2">
          <button type="submit" className="botao" disabled={salvando}>
            {salvando ? "Salvando..." : "Salvar cartão"}
          </button>
          <span
            role="status"
            aria-live="polite"
            className={`min-w-0 flex-1 text-sm ${aviso?.tipo === "erro" ? "text-[#b3261e]" : "text-muted"}`}
          >
            {aviso?.texto}
          </span>
        </div>
      </form>

      <aside className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-6 lg:self-start">
        <div className="olho">Como aparece</div>
        <div className="rounded-[28px] border border-line bg-bg px-5 py-9">
          <CartaoVisual dados={previa} previa />
        </div>
        <p className="text-xs text-muted">A prévia muda enquanto você escreve. O cartão público só muda depois de salvar.</p>
      </aside>
    </div>
  );
}
