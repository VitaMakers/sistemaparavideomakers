"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { linkWhats, reais } from "@/lib/formato";
import { urlMidia } from "@/lib/midia";
import { montarZip, salvarBlob, type ArquivoZip } from "@/lib/zip";
import { copiar, quando } from "./comum";

export type PedidoPublico = {
  status: string;
  total: number;
  criado_em: string;
  pago_em: string | null;
  nome: string | null;
  codigo: string;
  estudio: {
    nome: string;
    slug: string;
    logo: string | null;
    whatsapp: string | null;
    pix_chave: string | null;
    pix_nome: string | null;
    pix_cidade: string | null;
  };
  itens: { descricao: string; preco: number; qtd: number; mini: string | null; arquivo: string | null }[];
};

export default function PedidoCliente({ pedido, pix, qr }: { pedido: PedidoPublico; pix: string; qr: string }) {
  const router = useRouter();
  const [atualizando, iniciar] = useTransition();
  const [copiado, setCopiado] = useState(false);
  const [baixando, setBaixando] = useState<string | null>(null);
  const [progresso, setProgresso] = useState("");
  const [erro, setErro] = useState("");
  const [endereco, setEndereco] = useState("");

  useEffect(() => setEndereco(window.location.href), []);

  const est = pedido.estudio;
  const primeiroNome = pedido.nome?.trim().split(/\s+/)[0];
  const arquivos = pedido.itens.filter((i) => !!i.arquivo);
  const semArquivo = pedido.itens.filter((i) => !i.arquivo);

  async function copiarPix() {
    if (await copiar(pix)) {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } else {
      setErro("Não deu para copiar sozinho. Toque no código, selecione tudo e copie.");
    }
  }

  async function buscar(chave: string): Promise<Blob> {
    const r = await fetch(urlMidia(chave));
    if (!r.ok) throw new Error("download");
    return r.blob();
  }

  async function baixarUm(indice: number) {
    const item = arquivos[indice];
    if (!item?.arquivo || baixando) return;
    setBaixando(`um-${indice}`);
    setErro("");
    try {
      salvarBlob(await buscar(item.arquivo), item.descricao);
    } catch {
      setErro("Não foi possível baixar este arquivo. Tente de novo.");
    }
    setBaixando(null);
  }

  async function baixarTudo() {
    if (baixando) return;
    setBaixando("tudo");
    setErro("");
    try {
      const lista: ArquivoZip[] = [];
      for (let i = 0; i < arquivos.length; i++) {
        setProgresso(`Baixando ${i + 1} de ${arquivos.length}...`);
        const blob = await buscar(arquivos[i].arquivo as string);
        lista.push({ nome: arquivos[i].descricao, dados: new Uint8Array(await blob.arrayBuffer()) });
      }
      setProgresso("Montando o arquivo...");
      salvarBlob(montarZip(lista), `pedido-${pedido.codigo}.zip`);
    } catch {
      setErro("Não foi possível baixar tudo de uma vez. Tente de novo ou baixe os arquivos um por um.");
    }
    setProgresso("");
    setBaixando(null);
  }

  const avisoPaguei = `Olá! Fiz o Pix do pedido ${pedido.codigo}, no valor de ${reais(pedido.total)}${
    pedido.nome ? `, em nome de ${pedido.nome}` : ""
  }.${endereco ? ` Link do pedido: ${endereco}` : ""}`;
  const avisoCombinar = `Olá! Fiz o pedido ${pedido.codigo}, no valor de ${reais(pedido.total)}${
    pedido.nome ? `, em nome de ${pedido.nome}` : ""
  }. Como faço o pagamento?${endereco ? ` Link do pedido: ${endereco}` : ""}`;
  const avisoDuvida = `Olá! Tenho uma dúvida sobre o pedido ${pedido.codigo}.${endereco ? ` Link do pedido: ${endereco}` : ""}`;

  const situacao =
    pedido.status === "pago"
      ? { rotulo: "Pago", classe: "etiqueta ok" }
      : pedido.status === "pendente"
        ? { rotulo: "Aguardando pagamento", classe: "etiqueta alerta" }
        : { rotulo: "Cancelado", classe: "etiqueta" };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <span className={situacao.classe}>{situacao.rotulo}</span>
          <span className="text-sm text-muted">Feito em {quando(pedido.criado_em)}</span>
        </div>
        <h1 className="mt-4 font-head text-4xl leading-none md:text-5xl">
          {pedido.status === "pago" ? (
            <>Pagamento <span className="fat">confirmado.</span></>
          ) : pedido.status === "pendente" ? (
            <>{primeiroNome ? `${primeiroNome}, falta` : "Falta"} só o <span className="fat">Pix.</span></>
          ) : (
            <>Pedido <span className="fat">cancelado.</span></>
          )}
        </h1>
      </div>

      {pedido.status === "pendente" && pix && (
        <section className="quadro flex flex-col gap-5">
          <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
            {qr && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qr}
                alt="Código QR do Pix deste pedido"
                width={220}
                height={220}
                className="mx-auto h-[220px] w-[220px] rounded-xl border border-line bg-white p-2"
              />
            )}
            <div className="flex flex-col gap-3">
              <div>
                <div className="rotulo">Valor</div>
                <div className="font-head text-4xl">{reais(pedido.total)}</div>
              </div>
              <div>
                <div className="rotulo">Quem recebe</div>
                <div className="text-[15px]">{est.pix_nome || est.nome}</div>
              </div>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
                <li>Abra o aplicativo do seu banco e escolha pagar com Pix.</li>
                <li>Aponte a câmera para o código ou use o Pix copia e cola.</li>
                <li>Confira o valor e o nome de quem recebe antes de confirmar.</li>
              </ol>
            </div>
          </div>

          <div>
            <label className="rotulo" htmlFor="pix-codigo">Pix copia e cola</label>
            <textarea
              id="pix-codigo"
              readOnly
              value={pix}
              onFocus={(e) => e.currentTarget.select()}
              className="campo !min-h-[84px] break-all font-mono !text-[12.5px]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="botao" onClick={copiarPix}>
              {copiado ? "Código copiado" : "Copiar código Pix"}
            </button>
            {est.whatsapp && (
              <a href={linkWhats(est.whatsapp, avisoPaguei)} target="_blank" rel="noreferrer" className="botao claro">
                Já paguei — avisar pelo WhatsApp
              </a>
            )}
          </div>
          <p className="border-t border-line pt-4 text-sm text-muted">
            O Pix vai direto para a conta de {est.nome}. A confirmação não é automática: o estúdio confere o
            pagamento e libera o seu pedido. Depois de pagar, guarde o comprovante e volte a esta página para
            acompanhar.
          </p>
        </section>
      )}

      {pedido.status === "pendente" && !pix && (
        <section className="quadro flex flex-col gap-4">
          <div>
            <div className="rotulo">Valor</div>
            <div className="font-head text-4xl">{reais(pedido.total)}</div>
          </div>
          <p className="text-[15px]">
            Seu pedido foi recebido. {est.nome} ainda não tem o Pix disponível por aqui, então o pagamento é
            combinado direto com o estúdio. Informe o código do pedido: <strong className="font-medium">{pedido.codigo}</strong>.
          </p>
          {est.whatsapp ? (
            <div>
              <a href={linkWhats(est.whatsapp, avisoCombinar)} target="_blank" rel="noreferrer" className="botao">
                Combinar o pagamento pelo WhatsApp
              </a>
            </div>
          ) : (
            <p className="text-sm text-muted">Fale com o estúdio pelo contato que você já tem.</p>
          )}
          <p className="text-sm text-muted">O estúdio confirma o pagamento e libera o seu pedido.</p>
        </section>
      )}

      {pedido.status === "pago" && (
        <section className="quadro flex flex-col gap-4">
          <p className="text-[15px]">
            {est.nome} confirmou o pagamento{pedido.pago_em ? ` em ${quando(pedido.pago_em)}` : ""}. Obrigado!
          </p>
          {arquivos.length > 0 ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <div className="text-[15px] font-medium">
                  {arquivos.length === 1 ? "Seu arquivo está liberado" : `Seus ${arquivos.length} arquivos estão liberados`}
                </div>
                {arquivos.length > 1 && (
                  <button type="button" className="botao" disabled={!!baixando} onClick={baixarTudo}>
                    {baixando === "tudo" ? progresso || "Preparando..." : "Baixar tudo (.zip)"}
                  </button>
                )}
              </div>
              <ul className="divide-y divide-line">
                {arquivos.map((i, n) => (
                  <li key={n} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {i.mini && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={urlMidia(i.mini)} alt="" className="h-14 w-14 flex-none rounded-xl object-cover" loading="lazy" />
                      )}
                      <span className="min-w-0 break-all text-sm">{i.descricao}</span>
                    </div>
                    <button type="button" className="botao claro !px-4 !py-2 text-[13px]" disabled={!!baixando} onClick={() => baixarUm(n)}>
                      {baixando === `um-${n}` ? "Baixando..." : "Baixar"}
                    </button>
                  </li>
                ))}
              </ul>
              {semArquivo.length > 0 && (
                <p className="text-sm text-muted">Os outros itens do pedido são combinados direto com o estúdio.</p>
              )}
            </>
          ) : (
            <p className="text-sm text-muted">
              Agora é com {est.nome}: o estúdio dá andamento ao seu pedido e fala com você sobre a entrega.
            </p>
          )}
          {est.whatsapp && (
            <div>
              <a href={linkWhats(est.whatsapp, avisoDuvida)} target="_blank" rel="noreferrer" className="botao claro">
                Falar com o estúdio pelo WhatsApp
              </a>
            </div>
          )}
        </section>
      )}

      {pedido.status !== "pago" && pedido.status !== "pendente" && (
        <section className="quadro flex flex-col gap-4">
          <p className="text-[15px]">
            Este pedido foi cancelado e não precisa mais ser pago. Se você já fez o Pix ou acha que houve um
            engano, fale com {est.nome}.
          </p>
          {est.whatsapp && (
            <div>
              <a href={linkWhats(est.whatsapp, avisoDuvida)} target="_blank" rel="noreferrer" className="botao claro">
                Falar com o estúdio pelo WhatsApp
              </a>
            </div>
          )}
        </section>
      )}

      {erro && (
        <div role="alert" className="rounded-xl border border-[#e7c4c0] px-4 py-3 text-sm text-[#b3261e]">
          {erro}
        </div>
      )}

      <section className="quadro">
        <h2 className="font-head text-2xl">Itens do pedido</h2>
        <ul className="mt-3 divide-y divide-line">
          {pedido.itens.map((i, n) => (
            <li key={n} className="flex items-center justify-between gap-3 py-3">
              <div className="flex min-w-0 items-center gap-3">
                {i.mini && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={urlMidia(i.mini)} alt="" className="h-14 w-14 flex-none rounded-xl object-cover" loading="lazy" />
                )}
                <span className="min-w-0 break-words text-[15px]">
                  {i.qtd > 1 ? `${i.qtd} × ` : ""}
                  {i.descricao}
                </span>
              </div>
              <span className="whitespace-nowrap text-muted">{reais(i.preco * i.qtd)}</span>
            </li>
          ))}
        </ul>
        <div className="flex items-baseline justify-between border-t border-line pt-4">
          <span className="text-muted">Total</span>
          <span className="font-head text-3xl">{reais(pedido.total)}</span>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="botao claro" disabled={atualizando} onClick={() => iniciar(() => router.refresh())}>
          {atualizando ? "Atualizando..." : "Atualizar situação"}
        </button>
        <span className="text-sm text-muted">Guarde o endereço desta página para acompanhar o pedido.</span>
      </div>
    </div>
  );
}
