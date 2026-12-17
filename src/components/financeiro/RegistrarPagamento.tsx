"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { reais, dataCurta, paraCentavos } from "@/lib/formato";

const hoje = () => new Date().toISOString().slice(0, 10);
const centavosParaCampo = (c: number) => (c / 100).toFixed(2).replace(".", ",");

type Pagamento = {
  id: string;
  valor_centavos: number;
  data: string;
  forma: string | null;
  observacao: string | null;
};

const FORMAS = ["Pix", "Dinheiro", "Cartão", "Transferência", "Boleto", "Outro"];

export default function RegistrarPagamento({
  tenantId,
  lancamento,
  tipo,
  aoFechar,
}: {
  tenantId: string;
  lancamento: { id: string; descricao: string; valor_centavos: number; pago: boolean };
  tipo: "receita" | "despesa";
  aoFechar: () => void;
}) {
  const router = useRouter();
  const ehReceita = tipo === "receita";
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  const [carregando, setCarregando] = useState(true);

  // Se foi quitado pelo atalho "marcar recebido" (sem pagamentos lançados),
  // conta o valor cheio para o resumo não ficar incoerente.
  const somaPag = pagamentos.reduce((n, p) => n + p.valor_centavos, 0);
  const recebido = Math.max(somaPag, lancamento.pago ? lancamento.valor_centavos : 0);
  const falta = Math.max(0, lancamento.valor_centavos - recebido);

  const [valor, setValor] = useState("");
  const [data, setData] = useState(hoje());
  const [forma, setForma] = useState("");
  const [observacao, setObservacao] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    const { data: rows } = await createClient()
      .from("fin_pagamentos")
      .select("id, valor_centavos, data, forma, observacao")
      .eq("lancamento_id", lancamento.id)
      .order("data", { ascending: true })
      .order("criado_em", { ascending: true });
    setPagamentos((rows ?? []) as Pagamento[]);
    setCarregando(false);
  }, [lancamento.id]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Sempre que a lista muda, pré-preenche o campo com o que ainda falta.
  useEffect(() => {
    if (!carregando) setValor(falta > 0 ? centavosParaCampo(falta) : "");
  }, [carregando, falta]);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const centavos = paraCentavos(valor);
    if (centavos <= 0) return setErro("Informe um valor maior que zero.");
    if (!data) return setErro("Escolha a data do pagamento.");
    setOcupado(true);
    setErro("");
    const { error } = await createClient().from("fin_pagamentos").insert({
      tenant_id: tenantId,
      lancamento_id: lancamento.id,
      valor_centavos: centavos,
      data,
      forma: forma || null,
      observacao: observacao.trim() || null,
    });
    setOcupado(false);
    if (error) {
      setErro("Não foi possível registrar. Tente de novo.");
      return;
    }
    setObservacao("");
    setForma("");
    await carregar();
    router.refresh();
  }

  async function excluirPagamento(id: string) {
    setOcupado(true);
    const { error } = await createClient().from("fin_pagamentos").delete().eq("id", id);
    setOcupado(false);
    if (!error) {
      await carregar();
      router.refresh();
    }
  }

  const quitado = falta <= 0 && lancamento.valor_centavos > 0;
  const rotuloReceb = ehReceita ? "Recebido" : "Pago";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={aoFechar}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-panel p-6 shadow-xl sm:rounded-3xl md:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-head text-2xl">Pagamentos</h2>
            <p className="mt-1 text-sm text-muted">{lancamento.descricao}</p>
          </div>
          <button type="button" onClick={aoFechar} aria-label="Fechar" className="text-2xl leading-none text-muted hover:text-ink">
            ×
          </button>
        </div>

        {/* Resumo */}
        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          <div className="quadro py-3">
            <div className="text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-muted">Total</div>
            <div className="mt-1 text-lg font-semibold">{reais(lancamento.valor_centavos)}</div>
          </div>
          <div className="quadro py-3">
            <div className="text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-muted">{rotuloReceb}</div>
            <div className="mt-1 text-lg font-semibold" style={{ color: "#2f6a4f" }}>{reais(recebido)}</div>
          </div>
          <div className="quadro py-3">
            <div className="text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-muted">Falta</div>
            <div className="mt-1 text-lg font-semibold" style={{ color: falta > 0 ? "#a0453a" : "#2f6a4f" }}>
              {reais(falta)}
            </div>
          </div>
        </div>
        {quitado && (
          <div className="mt-3 rounded-full bg-[#e4efe8] px-4 py-1.5 text-center text-sm font-medium text-[#2f6a4f]">
            ✓ Quitado
          </div>
        )}

        {/* Lista de pagamentos já registrados */}
        {!carregando && pagamentos.length > 0 && (
          <div className="mt-5">
            <div className="rotulo mb-2">Pagamentos registrados</div>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
              {pagamentos.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <div>
                    <span className="font-medium">{reais(p.valor_centavos)}</span>
                    <span className="text-muted"> · {dataCurta(p.data)}</span>
                    {p.forma && <span className="text-muted"> · {p.forma}</span>}
                    {p.observacao && <div className="text-xs text-muted">{p.observacao}</div>}
                  </div>
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => excluirPagamento(p.id)}
                    className="shrink-0 text-xs text-[#b3261e] hover:underline"
                  >
                    Excluir
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Registrar novo pagamento (some quando já está quitado) */}
        {quitado ? (
          <div className="mt-6 flex justify-end">
            <button type="button" className="botao claro" onClick={aoFechar}>Fechar</button>
          </div>
        ) : (
        <form onSubmit={salvar} className="mt-6 flex flex-col gap-4">
          <div className="rotulo">Registrar {ehReceita ? "pagamento recebido" : "pagamento feito"}</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="rotulo" htmlFor="p-valor">Valor (R$)</label>
              <input
                id="p-valor"
                className="campo"
                inputMode="decimal"
                placeholder="0,00"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
              />
              {falta > 0 && (
                <button
                  type="button"
                  className="mt-1.5 text-xs text-accent hover:underline"
                  onClick={() => setValor(centavosParaCampo(falta))}
                >
                  Preencher o que falta ({reais(falta)})
                </button>
              )}
            </div>
            <div>
              <label className="rotulo" htmlFor="p-data">Data</label>
              <input id="p-data" type="date" className="campo" value={data} onChange={(e) => setData(e.target.value)} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="rotulo" htmlFor="p-forma">Forma (opcional)</label>
              <select id="p-forma" className="campo" value={forma} onChange={(e) => setForma(e.target.value)}>
                <option value="">—</option>
                {FORMAS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="rotulo" htmlFor="p-obs">Observação (opcional)</label>
              <input id="p-obs" className="campo" maxLength={160} value={observacao} onChange={(e) => setObservacao(e.target.value)} />
            </div>
          </div>

          {erro && <p className="text-sm text-[#b3261e]">{erro}</p>}

          <div className="mt-1 flex gap-2">
            <button className="botao" disabled={ocupado} style={{ background: "#2f6a4f" }}>
              {ocupado ? "Salvando…" : "Registrar pagamento"}
            </button>
            <button type="button" className="botao claro" onClick={aoFechar}>Fechar</button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
