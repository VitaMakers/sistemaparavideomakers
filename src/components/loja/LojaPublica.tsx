"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { linkWhats, reais } from "@/lib/formato";
import { urlMidia } from "@/lib/midia";
import { rotuloTipo } from "./comum";

export type ProdutoVitrine = {
  id: string;
  nome: string;
  descricao: string | null;
  preco: number;
  tipo: string;
  imagem: string | null;
};

type Carrinho = Record<string, number>;

export default function LojaPublica({
  slug,
  nomeEstudio,
  temPix,
  whatsapp,
  produtos,
}: {
  slug: string;
  nomeEstudio: string;
  temPix: boolean;
  whatsapp: string | null;
  produtos: ProdutoVitrine[];
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const guarda = `tona-carrinho-${slug}`;
  const [carrinho, setCarrinho] = useState<Carrinho>({});
  const [carregado, setCarregado] = useState(false);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [fone, setFone] = useState("");
  const [obs, setObs] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  // Recupera o carrinho guardado neste aparelho (só com produtos que ainda existem).
  useEffect(() => {
    try {
      const salvo = JSON.parse(localStorage.getItem(guarda) ?? "{}") as Carrinho;
      const limpo: Carrinho = {};
      for (const p of produtos) {
        const q = Math.floor(Number(salvo?.[p.id]));
        if (q > 0) limpo[p.id] = Math.min(99, q);
      }
      setCarrinho(limpo);
    } catch {
      // Sem carrinho guardado.
    }
    setCarregado(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guarda]);

  useEffect(() => {
    if (!carregado) return;
    try {
      localStorage.setItem(guarda, JSON.stringify(carrinho));
    } catch {
      // Sem espaço ou navegação privada: o carrinho vale só nesta visita.
    }
  }, [carrinho, carregado, guarda]);

  // Conta a visita uma vez por sessão.
  useEffect(() => {
    const marca = `tona-visita-loja-${slug}`;
    try {
      if (sessionStorage.getItem(marca)) return;
      sessionStorage.setItem(marca, "1");
    } catch {
      // Segue contando mesmo sem conseguir marcar.
    }
    supabase.rpc("registrar_visita", { p_tipo: "loja", p_slug: slug }).then(() => undefined, () => undefined);
  }, [slug, supabase]);

  function mudar(id: string, qtd: number) {
    setCarrinho((c) => {
      const novo = { ...c };
      if (qtd <= 0) delete novo[id];
      else novo[id] = Math.min(99, qtd);
      return novo;
    });
  }

  const linhas = produtos.filter((p) => carrinho[p.id] > 0).map((p) => ({ ...p, qtd: carrinho[p.id] }));
  const total = linhas.reduce((n, l) => n + l.preco * l.qtd, 0);
  const pecas = linhas.reduce((n, l) => n + l.qtd, 0);

  async function fazerPedido(e: React.FormEvent) {
    e.preventDefault();
    if (enviando) return;
    if (linhas.length === 0) return setErro("Seu carrinho está vazio.");
    if (!nome.trim()) return setErro("Escreva o seu nome para fazer o pedido.");
    setEnviando(true);
    setErro("");
    const { data, error } = await supabase.rpc("pedido_criar", {
      p_estudio: slug,
      p_nome: nome.trim(),
      p_email: email.trim(),
      p_whatsapp: fone.trim(),
      p_itens: linhas.map((l) => ({ produto: l.id, qtd: l.qtd })),
      p_galeria: null,
      p_senha: null,
      p_obs: obs.trim(),
    });
    const r = data as { ok?: boolean; token?: string; motivo?: string } | null;
    if (error || !r?.ok || !r.token) {
      setEnviando(false);
      return setErro(
        r?.motivo === "vazio"
          ? "Os produtos do carrinho não estão mais disponíveis. Atualize a página e escolha de novo."
          : "Não foi possível fazer o pedido agora. Tente de novo em instantes.",
      );
    }
    try {
      localStorage.removeItem(guarda);
    } catch {
      // Nada a limpar.
    }
    router.push(`/pedido/${r.token}`);
  }

  if (produtos.length === 0) {
    return (
      <div className="mx-auto max-w-[1280px] px-5 py-16 md:px-10 md:py-24">
        <h1 className="font-head text-4xl leading-none md:text-[3.4rem]">
          <span className="fat">Loja.</span>
        </h1>
        <div className="mt-8 rounded-2xl border border-dashed border-line bg-panel-2 px-6 py-12 text-center text-muted">
          <p>{nomeEstudio} ainda não colocou produtos à venda por aqui.</p>
          {whatsapp && (
            <a
              href={linkWhats(whatsapp, `Olá! Vi o site de ${nomeEstudio} e queria saber mais sobre o seu trabalho.`)}
              target="_blank"
              rel="noreferrer"
              className="botao mt-5"
            >
              Falar pelo WhatsApp
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-12 pb-28 md:px-10 md:py-16 lg:pb-16">
      <h1 className="font-head text-4xl leading-none md:text-[3.4rem]">
        <span className="fat">Loja.</span>
      </h1>
      <p className="mt-4 max-w-xl text-muted">
        Escolha o que quiser, faça o pedido e pague por Pix direto para {nomeEstudio}.
      </p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px] lg:items-start">
        <ul className="grid gap-5 sm:grid-cols-2">
          {produtos.map((p) => {
            const qtd = carrinho[p.id] ?? 0;
            return (
              <li key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-panel">
                {p.imagem && (
                  <div className="aspect-[4/3] bg-panel-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={urlMidia(p.imagem)} alt={p.nome} className="h-full w-full object-cover" loading="lazy" />
                  </div>
                )}
                <div className="flex flex-1 flex-col gap-2 p-5">
                  <div className="text-xs font-medium uppercase tracking-[0.14em] text-muted">{rotuloTipo(p.tipo)}</div>
                  <h2 className="break-words font-head text-2xl leading-tight">{p.nome}</h2>
                  {p.descricao && <p className="whitespace-pre-line text-sm text-muted">{p.descricao}</p>}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
                    <span className="font-head text-2xl">{reais(p.preco)}</span>
                    {qtd === 0 ? (
                      <button type="button" className="botao" onClick={() => mudar(p.id, 1)}>
                        Adicionar
                      </button>
                    ) : (
                      <Quantidade nome={p.nome} qtd={qtd} mudar={(q) => mudar(p.id, q)} />
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <aside id="carrinho" className="quadro scroll-mt-24 lg:sticky lg:top-24">
          <h2 className="font-head text-2xl">Seu pedido</h2>

          {linhas.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Seu carrinho está vazio. Adicione um produto para continuar.</p>
          ) : (
            <form onSubmit={fazerPedido} className="mt-4 flex flex-col gap-4">
              <ul className="divide-y divide-line">
                {linhas.map((l) => (
                  <li key={l.id} className="flex flex-col gap-2 py-3">
                    <div className="flex justify-between gap-3 text-[15px]">
                      <span className="min-w-0 break-words">{l.nome}</span>
                      <span className="whitespace-nowrap">{reais(l.preco * l.qtd)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <Quantidade nome={l.nome} qtd={l.qtd} mudar={(q) => mudar(l.id, q)} />
                      <button type="button" className="text-sm text-muted underline" onClick={() => mudar(l.id, 0)}>
                        Tirar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex items-baseline justify-between border-t border-line pt-4">
                <span className="text-muted">Total</span>
                <span className="font-head text-3xl">{reais(total)}</span>
              </div>

              <div>
                <label className="rotulo" htmlFor="loja-nome">Seu nome</label>
                <input id="loja-nome" className="campo" required maxLength={120} autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} />
              </div>
              <div>
                <label className="rotulo" htmlFor="loja-fone">WhatsApp</label>
                <input id="loja-fone" className="campo" type="tel" inputMode="tel" maxLength={30} autoComplete="tel" placeholder="(00) 00000-0000" value={fone} onChange={(e) => setFone(e.target.value)} />
              </div>
              <div>
                <label className="rotulo" htmlFor="loja-email">E-mail</label>
                <input id="loja-email" className="campo" type="email" maxLength={160} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <label className="rotulo" htmlFor="loja-obs">Observação</label>
                <textarea id="loja-obs" className="campo !min-h-[80px]" maxLength={1000} value={obs} onChange={(e) => setObs(e.target.value)} />
              </div>

              {erro && (
                <div role="alert" className="rounded-xl border border-[#e7c4c0] px-4 py-3 text-sm text-[#b3261e]">
                  {erro}
                </div>
              )}

              <button type="submit" className="botao w-full !py-3 text-[15px]" disabled={enviando}>
                {enviando ? "Enviando pedido..." : "Fazer pedido"}
              </button>
              <p className="text-xs text-muted">
                {temPix
                  ? `Na próxima tela aparece o código Pix para pagar direto para ${nomeEstudio}. O estúdio confirma o pagamento e libera o seu pedido.`
                  : `Depois do pedido, o pagamento é combinado direto com ${nomeEstudio}.`}
              </p>
            </form>
          )}
        </aside>
      </div>

      {pecas > 0 && (
        <a
          href="#carrinho"
          className="fixed inset-x-4 bottom-4 z-40 flex items-center justify-between rounded-full bg-ink px-6 py-3.5 text-[15px] font-medium text-bg lg:hidden"
        >
          <span>
            Ver pedido · {pecas} {pecas === 1 ? "item" : "itens"}
          </span>
          <span>{reais(total)}</span>
        </a>
      )}
    </div>
  );
}

function Quantidade({ nome, qtd, mudar }: { nome: string; qtd: number; mudar: (q: number) => void }) {
  return (
    <div className="inline-flex items-center rounded-full border border-line">
      <button type="button" aria-label={`Diminuir ${nome}`} className="h-10 w-10 text-lg" onClick={() => mudar(qtd - 1)}>
        −
      </button>
      <span className="min-w-6 text-center text-[15px]" aria-live="polite">
        {qtd}
      </span>
      <button type="button" aria-label={`Aumentar ${nome}`} className="h-10 w-10 text-lg disabled:opacity-40" disabled={qtd >= 99} onClick={() => mudar(qtd + 1)}>
        +
      </button>
    </div>
  );
}
