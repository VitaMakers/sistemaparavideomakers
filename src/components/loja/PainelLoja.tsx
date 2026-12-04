"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import { createClient } from "@/lib/supabase/client";
import { linkWhats, paraCentavos, reais } from "@/lib/formato";
import { urlMidia } from "@/lib/midia";
import { SITUACAO, TIPOS_PRODUTO, copiar, quando, rotuloTipo } from "./comum";

export type ProdutoLoja = {
  id: string;
  nome: string;
  descricao: string | null;
  preco_centavos: number;
  tipo: string;
  ativo: boolean;
  imagem_chave: string | null;
  ordem: number;
};

export type PedidoLoja = {
  id: string;
  token: string;
  status: string;
  total_centavos: number;
  cliente_nome: string | null;
  cliente_email: string | null;
  cliente_whatsapp: string | null;
  observacao: string | null;
  gallery_id: string | null;
  criado_em: string;
  pago_em: string | null;
  order_items: { id: string; descricao: string; preco_centavos: number; quantidade: number }[] | null;
};

type EstudioLoja = { id: string; slug: string; nome: string; temPix: boolean };

type Filtro = "todos" | "pendente" | "pago" | "cancelado" | "parados";

const DOIS_DIAS = 2 * 24 * 60 * 60 * 1000;

type Rascunho = {
  id: string | null;
  nome: string;
  descricao: string;
  preco: string;
  tipo: string;
  ordem: string;
  ativo: boolean;
  imagem_chave: string | null;
};

export default function PainelLoja({
  estudio,
  produtos,
  pedidos,
}: {
  estudio: EstudioLoja;
  produtos: ProdutoLoja[];
  pedidos: PedidoLoja[];
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [aba, setAba] = useState<"pedidos" | "produtos">("pedidos");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [aberto, setAberto] = useState<string | null>(null);
  const [rascunho, setRascunho] = useState<Rascunho | null>(null);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [copiado, setCopiado] = useState("");
  const [origem, setOrigem] = useState("");
  const [agora, setAgora] = useState<number | null>(null);

  useEffect(() => {
    setOrigem(window.location.origin);
    setAgora(Date.now());
  }, []);

  const parado = (p: PedidoLoja) =>
    p.status === "pendente" && agora !== null && agora - new Date(p.criado_em).getTime() > DOIS_DIAS;

  const pagos = pedidos.filter((p) => p.status === "pago");
  const pendentes = pedidos.filter((p) => p.status === "pendente");
  const cancelados = pedidos.filter((p) => p.status === "cancelado" || p.status === "reembolsado");
  const parados = pedidos.filter(parado);
  const soma = (l: PedidoLoja[]) => l.reduce((n, p) => n + p.total_centavos, 0);

  const filtros: { id: Filtro; rotulo: string; lista: PedidoLoja[] }[] = [
    { id: "todos", rotulo: "Todos", lista: pedidos },
    { id: "pendente", rotulo: "Aguardando pagamento", lista: pendentes },
    { id: "pago", rotulo: "Pagos", lista: pagos },
    { id: "cancelado", rotulo: "Cancelados", lista: cancelados },
    { id: "parados", rotulo: "Parados há mais de 2 dias", lista: parados },
  ];
  const visiveis = filtros.find((f) => f.id === filtro)?.lista ?? pedidos;

  const enderecoLoja = `${origem}/${estudio.slug}/loja`;
  const linkPedido = (p: PedidoLoja) => `${origem}/pedido/${p.token}`;
  const codigo = (p: PedidoLoja) => p.token.slice(0, 8).toUpperCase();

  async function copiarTexto(texto: string, marca: string) {
    if (await copiar(texto)) {
      setCopiado(marca);
      setTimeout(() => setCopiado((m) => (m === marca ? "" : m)), 2000);
    }
  }

  // ---------- Pedidos ----------
  async function mudarPedido(p: PedidoLoja, status: "pago" | "cancelado" | "pendente") {
    if (status === "cancelado" && !window.confirm(`Cancelar o pedido ${codigo(p)}?`)) return;
    setOcupado(true);
    setErro("");
    const { error } = await supabase
      .from("orders")
      .update({ status, pago_em: status === "pago" ? new Date().toISOString() : null })
      .eq("id", p.id);
    setOcupado(false);
    if (error) {
      setErro("Não foi possível atualizar o pedido. Tente de novo.");
      return;
    }
    router.refresh();
  }

  function mensagemWhats(p: PedidoLoja): string {
    const nome = p.cliente_nome?.trim().split(/\s+/)[0];
    const oi = nome ? `Olá, ${nome}!` : "Olá!";
    const link = linkPedido(p);
    if (p.status === "pago") {
      return `${oi} Aqui é do ${estudio.nome}. Confirmamos o pagamento do seu pedido ${codigo(p)}. Você acompanha tudo por aqui: ${link}`;
    }
    if (p.status === "pendente" && parado(p)) {
      return `${oi} Aqui é do ${estudio.nome}. Passando para lembrar do seu pedido ${codigo(p)}, de ${reais(p.total_centavos)}, que ainda está aguardando o pagamento. Dá para pagar por Pix neste link: ${link} — qualquer dúvida, é só responder esta mensagem.`;
    }
    if (p.status === "pendente") {
      return `${oi} Aqui é do ${estudio.nome}. Recebemos o seu pedido ${codigo(p)}, de ${reais(p.total_centavos)}. O pagamento por Pix é feito neste link: ${link}`;
    }
    return `${oi} Aqui é do ${estudio.nome}, sobre o seu pedido ${codigo(p)}: ${link}`;
  }

  // ---------- Produtos ----------
  function novoProduto() {
    const maior = produtos.reduce((n, p) => Math.max(n, p.ordem), 0);
    setArquivo(null);
    setErro("");
    setAba("produtos");
    setRascunho({
      id: null,
      nome: "",
      descricao: "",
      preco: "",
      tipo: "foto_digital",
      ordem: String(produtos.length ? maior + 1 : 1),
      ativo: true,
      imagem_chave: null,
    });
  }

  function editarProduto(p: ProdutoLoja) {
    setArquivo(null);
    setErro("");
    setRascunho({
      id: p.id,
      nome: p.nome,
      descricao: p.descricao ?? "",
      preco: (p.preco_centavos / 100).toFixed(2).replace(".", ","),
      tipo: p.tipo,
      ordem: String(p.ordem),
      ativo: p.ativo,
      imagem_chave: p.imagem_chave,
    });
  }

  // Apaga uma imagem guardada e desconta o espaço usado.
  async function apagarImagem(chave: string) {
    const corte = chave.lastIndexOf("/");
    const pasta = chave.slice(0, corte);
    const nome = chave.slice(corte + 1);
    const { data } = await supabase.storage.from("media").list(pasta, { search: nome });
    const bytes = Number(data?.find((f) => f.name === nome)?.metadata?.size ?? 0);
    const { error } = await supabase.storage.from("media").remove([chave]);
    if (!error && bytes > 0) {
      await supabase.rpc("bump_tenant_storage", { p_tenant: estudio.id, p_delta: -bytes });
    }
  }

  async function salvarProduto(e: React.FormEvent) {
    e.preventDefault();
    if (!rascunho) return;
    const nome = rascunho.nome.trim();
    const preco = paraCentavos(rascunho.preco);
    if (!nome) return setErro("Dê um nome ao produto.");
    if (preco <= 0) return setErro("Informe o preço, por exemplo 150,00.");
    if (arquivo && !arquivo.type.startsWith("image/")) return setErro("A imagem precisa ser uma foto (JPG, PNG ou WebP).");

    setOcupado(true);
    setErro("");
    let imagem = rascunho.imagem_chave;
    const antiga = produtos.find((p) => p.id === rascunho.id)?.imagem_chave ?? null;

    if (arquivo) {
      const ext = (arquivo.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const caminho = `${estudio.id}/loja/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("media").upload(caminho, arquivo, { contentType: arquivo.type });
      if (error) {
        setOcupado(false);
        return setErro("Não foi possível enviar a imagem. Tente de novo.");
      }
      await supabase.rpc("bump_tenant_storage", { p_tenant: estudio.id, p_delta: arquivo.size });
      imagem = caminho;
    }

    const dados = {
      nome,
      descricao: rascunho.descricao.trim() || null,
      preco_centavos: preco,
      tipo: rascunho.tipo,
      ordem: Number.parseInt(rascunho.ordem, 10) || 0,
      ativo: rascunho.ativo,
      imagem_chave: imagem,
    };
    const { error } = rascunho.id
      ? await supabase.from("products").update(dados).eq("id", rascunho.id)
      : await supabase.from("products").insert({ ...dados, tenant_id: estudio.id });

    if (error) {
      // Não deixa imagem solta se o produto não foi salvo.
      if (arquivo && imagem) await apagarImagem(imagem);
      setOcupado(false);
      return setErro("Não foi possível salvar o produto. Tente de novo.");
    }
    if (antiga && antiga !== imagem) await apagarImagem(antiga);
    setOcupado(false);
    setRascunho(null);
    setArquivo(null);
    router.refresh();
  }

  async function alternarProduto(p: ProdutoLoja) {
    setErro("");
    const { error } = await supabase.from("products").update({ ativo: !p.ativo }).eq("id", p.id);
    if (error) setErro("Não foi possível atualizar o produto.");
    router.refresh();
  }

  async function apagarProduto(p: ProdutoLoja) {
    if (!window.confirm(`Apagar "${p.nome}"? Os pedidos já feitos continuam guardados.`)) return;
    setOcupado(true);
    setErro("");
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) {
      setOcupado(false);
      return setErro("Não foi possível apagar o produto.");
    }
    if (p.imagem_chave) await apagarImagem(p.imagem_chave);
    setOcupado(false);
    if (rascunho?.id === p.id) setRascunho(null);
    router.refresh();
  }

  const previa = useMemo(() => (arquivo ? URL.createObjectURL(arquivo) : ""), [arquivo]);
  useEffect(() => () => { if (previa) URL.revokeObjectURL(previa); }, [previa]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Loja"
        titulo="Vendas e pedidos"
        acao={
          <button type="button" className="pilula" onClick={novoProduto}>
            Novo produto<i>↗</i>
          </button>
        }
      />

      {!estudio.temPix && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-accent bg-accent-soft px-6 py-5">
          <div className="max-w-2xl text-sm text-ink">
            <strong className="font-medium">Falta cadastrar a sua chave Pix.</strong> Sem ela, quem compra não
            consegue pagar: o pedido é criado, mas a página de pagamento fica sem o código Pix.
          </div>
          <Link href="/app/ajustes" className="botao">
            Cadastrar chave Pix
          </Link>
        </div>
      )}

      <div className="quadro flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="olho">Endereço da sua loja</div>
            <div className="mt-2 break-all text-[15px]">{origem ? enderecoLoja : `/${estudio.slug}/loja`}</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="botao claro" onClick={() => copiarTexto(enderecoLoja, "loja")}>
              {copiado === "loja" ? "Copiado" : "Copiar endereço"}
            </button>
            <a href={`/${estudio.slug}/loja`} target="_blank" rel="noreferrer" className="botao claro">
              Abrir loja
            </a>
          </div>
        </div>
        <p className="border-t border-line pt-4 text-sm text-muted">
          O pagamento é por Pix direto na sua conta, sem intermediário e sem taxa. Por isso o sistema não sabe
          sozinho quando o dinheiro caiu: confira no aplicativo do seu banco e marque o pedido como pago aqui.
          {" "}Só depois disso o comprador vê a confirmação e, quando comprou fotos de uma galeria, consegue baixar os arquivos.
        </p>
      </div>

      {pedidos.length > 0 && (
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
          <div className="bg-panel px-6 py-5">
            <div className="font-head text-3xl md:text-4xl">{reais(soma(pagos))}</div>
            <div className="mt-1 text-xs uppercase tracking-[0.08em] text-muted">
              Recebido · {pagos.length} {pagos.length === 1 ? "pedido pago" : "pedidos pagos"}
            </div>
          </div>
          <div className="bg-panel px-6 py-5">
            <div className="font-head text-3xl md:text-4xl">{reais(soma(pendentes))}</div>
            <div className="mt-1 text-xs uppercase tracking-[0.08em] text-muted">
              Aguardando · {pendentes.length} {pendentes.length === 1 ? "pedido" : "pedidos"}
            </div>
          </div>
          <div className="bg-panel px-6 py-5">
            <div className="font-head text-3xl md:text-4xl">{pedidos.length}</div>
            <div className="mt-1 text-xs uppercase tracking-[0.08em] text-muted">
              {pedidos.length === 1 ? "Pedido no total" : "Pedidos no total"}
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-2 border-b border-line">
        {(
          [
            { id: "pedidos", rotulo: `Pedidos (${pedidos.length})` },
            { id: "produtos", rotulo: `Produtos (${produtos.length})` },
          ] as const
        ).map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setAba(a.id)}
            className={`-mb-px border-b-2 px-3 py-3 text-[15px] font-medium ${
              aba === a.id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      {erro && !rascunho && (
        <div role="alert" className="rounded-xl border border-[#e7c4c0] px-4 py-3 text-sm text-[#b3261e]">
          {erro}
        </div>
      )}

      {aba === "pedidos" && (
        <section className="flex flex-col gap-4">
          {pedidos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-panel-2 px-6 py-12 text-center text-sm text-muted">
              Nenhum pedido ainda. Quando alguém comprar pela sua loja ou comprar fotos de uma galeria, o pedido
              aparece aqui.
              {produtos.length === 0 && (
                <div className="mt-5">
                  <button type="button" className="botao" onClick={novoProduto}>
                    Cadastrar o primeiro produto
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
                {filtros.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFiltro(f.id)}
                    className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ${
                      filtro === f.id ? "bg-ink text-bg" : "bg-panel-2 text-muted hover:text-ink"
                    }`}
                  >
                    {f.rotulo} · {f.lista.length}
                  </button>
                ))}
              </div>
              {filtro === "parados" && (
                <p className="text-sm text-muted">
                  Pedidos feitos há mais de dois dias e ainda sem pagamento. Vale mandar um lembrete pelo WhatsApp.
                </p>
              )}

              {visiveis.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-panel-2 px-6 py-10 text-center text-sm text-muted">
                  Nenhum pedido nesta situação.
                </div>
              ) : (
                <ul className="flex flex-col gap-3">
                  {visiveis.map((p) => {
                    const sit = SITUACAO[p.status] ?? { rotulo: p.status, classe: "etiqueta" };
                    const itens = p.order_items ?? [];
                    const ab = aberto === p.id;
                    return (
                      <li key={p.id} className="overflow-hidden rounded-2xl border border-line bg-panel">
                        <button
                          type="button"
                          onClick={() => setAberto(ab ? null : p.id)}
                          aria-expanded={ab}
                          className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4 text-left"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-[15px] font-medium">{p.cliente_nome || "Sem nome"}</div>
                            <div className="mt-0.5 text-sm text-muted">
                              Pedido {codigo(p)} · {quando(p.criado_em)}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {parado(p) && <span className="etiqueta">Parado há mais de 2 dias</span>}
                            <span className={sit.classe}>{sit.rotulo}</span>
                            <span className="font-head text-xl">{reais(p.total_centavos)}</span>
                          </div>
                        </button>

                        {ab && (
                          <div className="flex flex-col gap-5 border-t border-line px-5 py-5">
                            <div className="grid gap-5 md:grid-cols-2">
                              <div>
                                <div className="rotulo">Itens</div>
                                {itens.length === 0 ? (
                                  <p className="text-sm text-muted">Este pedido não tem itens.</p>
                                ) : (
                                  <ul className="divide-y divide-line text-sm">
                                    {itens.map((i) => (
                                      <li key={i.id} className="flex justify-between gap-3 py-2">
                                        <span className="min-w-0 break-words">
                                          {i.quantidade > 1 ? `${i.quantidade} × ` : ""}
                                          {i.descricao}
                                        </span>
                                        <span className="whitespace-nowrap text-muted">
                                          {reais(i.preco_centavos * i.quantidade)}
                                        </span>
                                      </li>
                                    ))}
                                    <li className="flex justify-between gap-3 py-2 font-medium">
                                      <span>Total</span>
                                      <span>{reais(p.total_centavos)}</span>
                                    </li>
                                  </ul>
                                )}
                                <p className="mt-2 text-xs text-faint">
                                  {p.gallery_id ? "Fotos compradas em uma galeria." : "Pedido feito pela loja do site."}
                                </p>
                              </div>
                              <div className="flex flex-col gap-3 text-sm">
                                <div>
                                  <div className="rotulo">Cliente</div>
                                  <div>{p.cliente_nome || "Sem nome"}</div>
                                  {p.cliente_email && <div className="break-all text-muted">{p.cliente_email}</div>}
                                  {p.cliente_whatsapp && <div className="text-muted">{p.cliente_whatsapp}</div>}
                                  {!p.cliente_email && !p.cliente_whatsapp && (
                                    <div className="text-muted">Não deixou e-mail nem WhatsApp.</div>
                                  )}
                                </div>
                                {p.observacao && (
                                  <div>
                                    <div className="rotulo">Observação do cliente</div>
                                    <div className="whitespace-pre-wrap">{p.observacao}</div>
                                  </div>
                                )}
                                {p.pago_em && (
                                  <div>
                                    <div className="rotulo">Marcado como pago em</div>
                                    <div>{quando(p.pago_em)}</div>
                                  </div>
                                )}
                                <div>
                                  <div className="rotulo">Link do pedido (o cliente paga e acompanha por aqui)</div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="min-w-0 break-all text-muted">{linkPedido(p)}</span>
                                    <button
                                      type="button"
                                      className="botao claro !px-4 !py-1.5 text-[13px]"
                                      onClick={() => copiarTexto(linkPedido(p), p.id)}
                                    >
                                      {copiado === p.id ? "Copiado" : "Copiar"}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-2 border-t border-line pt-4">
                              {p.status === "pendente" && (
                                <button type="button" className="botao" disabled={ocupado} onClick={() => mudarPedido(p, "pago")}>
                                  Marcar como pago
                                </button>
                              )}
                              <a href={linkWhats(p.cliente_whatsapp, mensagemWhats(p))} target="_blank" rel="noreferrer" className="botao claro">
                                {parado(p) ? "Lembrar pelo WhatsApp" : "Chamar no WhatsApp"}
                              </a>
                              {p.status !== "pendente" && (
                                <button type="button" className="botao claro" disabled={ocupado} onClick={() => mudarPedido(p, "pendente")}>
                                  Reabrir
                                </button>
                              )}
                              {p.status !== "cancelado" && p.status !== "reembolsado" && (
                                <button type="button" className="botao perigo" disabled={ocupado} onClick={() => mudarPedido(p, "cancelado")}>
                                  Cancelar
                                </button>
                              )}
                            </div>
                            {p.status === "pendente" && (
                              <p className="text-xs text-faint">
                                Marque como pago só depois de ver o Pix na sua conta.
                                {!p.cliente_whatsapp && " Este cliente não deixou WhatsApp: o botão abre o aplicativo para você escolher o contato."}
                              </p>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </section>
      )}

      {aba === "produtos" && (
        <section className="flex flex-col gap-4">
          {produtos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-panel-2 px-6 py-12 text-center text-sm text-muted">
              Você ainda não tem produtos. Cadastre o que quer vender na loja do seu site: arquivos digitais,
              serviços ou produtos impressos.
              <div className="mt-5">
                <button type="button" className="botao" onClick={novoProduto}>
                  Cadastrar o primeiro produto
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {produtos.map((p) => (
                <div key={p.id} className={`flex flex-col overflow-hidden rounded-2xl border border-line bg-panel ${p.ativo ? "" : "opacity-70"}`}>
                  <div className="aspect-[4/3] bg-panel-2">
                    {p.imagem_chave ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={urlMidia(p.imagem_chave)} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-faint">Sem imagem</div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="break-words font-head text-xl">{p.nome}</div>
                        <div className="mt-0.5 text-sm text-muted">{rotuloTipo(p.tipo)}</div>
                      </div>
                      <div className="whitespace-nowrap font-head text-xl">{reais(p.preco_centavos)}</div>
                    </div>
                    {p.descricao && <p className="line-clamp-3 text-sm text-muted">{p.descricao}</p>}
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                      <label className="flex items-center gap-2 text-sm text-muted">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={p.ativo}
                          aria-label={p.ativo ? "Tirar da loja" : "Colocar na loja"}
                          className="chave"
                          onClick={() => alternarProduto(p)}
                        />
                        {p.ativo ? "Na loja" : "Fora da loja"}
                      </label>
                      <div className="flex gap-2">
                        <button type="button" className="botao claro !px-4 !py-1.5 text-[13px]" onClick={() => editarProduto(p)}>
                          Editar
                        </button>
                        <button type="button" className="botao perigo !px-4 !py-1.5 text-[13px]" disabled={ocupado} onClick={() => apagarProduto(p)}>
                          Apagar
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {rascunho && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget && !ocupado) setRascunho(null);
          }}
        >
          <form
            onSubmit={salvarProduto}
            role="dialog"
            aria-modal="true"
            aria-label={rascunho.id ? "Editar produto" : "Novo produto"}
            className="flex max-h-[92dvh] w-full max-w-xl flex-col gap-4 overflow-y-auto rounded-t-[24px] bg-panel p-6 sm:rounded-[24px]"
          >
            <h2 className="font-head text-2xl">{rascunho.id ? "Editar produto" : "Novo produto"}</h2>

            <div>
              <label className="rotulo" htmlFor="prod-nome">Nome</label>
              <input
                id="prod-nome"
                className="campo"
                value={rascunho.nome}
                maxLength={120}
                autoFocus
                onChange={(e) => setRascunho({ ...rascunho, nome: e.target.value })}
              />
            </div>

            <div>
              <label className="rotulo" htmlFor="prod-desc">Descrição</label>
              <textarea
                id="prod-desc"
                className="campo"
                value={rascunho.descricao}
                maxLength={1000}
                placeholder="O que está incluído, prazo de entrega, tamanho..."
                onChange={(e) => setRascunho({ ...rascunho, descricao: e.target.value })}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="rotulo" htmlFor="prod-preco">Preço (R$)</label>
                <input
                  id="prod-preco"
                  className="campo"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={rascunho.preco}
                  onChange={(e) => setRascunho({ ...rascunho, preco: e.target.value })}
                />
              </div>
              <div>
                <label className="rotulo" htmlFor="prod-tipo">Tipo</label>
                <select
                  id="prod-tipo"
                  className="campo"
                  value={rascunho.tipo}
                  onChange={(e) => setRascunho({ ...rascunho, tipo: e.target.value })}
                >
                  {TIPOS_PRODUTO.map((t) => (
                    <option key={t.valor} value={t.valor}>
                      {t.rotulo}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="rotulo">Imagem</span>
              <div className="flex flex-wrap items-center gap-4">
                {(previa || rascunho.imagem_chave) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previa || urlMidia(rascunho.imagem_chave)}
                    alt=""
                    className="h-20 w-28 rounded-xl border border-line object-cover"
                  />
                )}
                <label className="botao claro cursor-pointer">
                  {previa || rascunho.imagem_chave ? "Trocar imagem" : "Escolher imagem"}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
                  />
                </label>
                {(previa || rascunho.imagem_chave) && (
                  <button
                    type="button"
                    className="text-sm text-muted underline"
                    onClick={() => {
                      setArquivo(null);
                      setRascunho({ ...rascunho, imagem_chave: null });
                    }}
                  >
                    Tirar imagem
                  </button>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="rotulo" htmlFor="prod-ordem">Posição na loja</label>
                <input
                  id="prod-ordem"
                  className="campo"
                  type="number"
                  min={0}
                  step={1}
                  value={rascunho.ordem}
                  onChange={(e) => setRascunho({ ...rascunho, ordem: e.target.value })}
                />
                <p className="mt-1 text-xs text-faint">Número menor aparece primeiro.</p>
              </div>
              <div className="flex items-center gap-3 sm:pt-6">
                <button
                  type="button"
                  role="switch"
                  aria-checked={rascunho.ativo}
                  aria-label="Mostrar na loja"
                  className="chave"
                  onClick={() => setRascunho({ ...rascunho, ativo: !rascunho.ativo })}
                />
                <span className="text-sm">{rascunho.ativo ? "Aparece na loja" : "Fica guardado, fora da loja"}</span>
              </div>
            </div>

            {erro && (
              <div role="alert" className="rounded-xl border border-[#e7c4c0] px-4 py-3 text-sm text-[#b3261e]">
                {erro}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button type="button" className="botao claro" disabled={ocupado} onClick={() => setRascunho(null)}>
                Voltar
              </button>
              <button type="submit" className="botao" disabled={ocupado}>
                {ocupado ? "Salvando..." : "Salvar produto"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
