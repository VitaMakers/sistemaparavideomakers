"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { paraCentavos, reais, dataCurta } from "@/lib/formato";

// Soma `n` meses a uma data ISO, mantendo o dia (ajusta p/ o último dia do mês).
function somaMeses(iso: string, n: number): string {
  const [a, m, d] = iso.split("-").map(Number);
  const base = new Date(a, m - 1 + n, 1);
  const ultimoDia = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const dia = String(Math.min(d, ultimoDia)).padStart(2, "0");
  const mes = String(base.getMonth() + 1).padStart(2, "0");
  return `${base.getFullYear()}-${mes}-${dia}`;
}

// Divide `total` centavos em `n` parcelas; a última absorve a sobra de centavos.
function dividirParcelas(total: number, n: number): number[] {
  const base = Math.floor(total / n);
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? total - base * (n - 1) : base));
}

const OPCOES_PARCELAS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 18, 24];

export type Categoria = { id: string; nome: string; tipo: string; grupo: string | null; cor: string };
export type Contato = { id: string; nome: string; tipo: string };

export type LancamentoEdit = {
  id: string;
  descricao: string;
  valor_centavos: number;
  vencimento: string;
  categoria_id: string | null;
  contato_id: string | null;
  recorrente: boolean;
  pago: boolean;
  pago_em: string | null;
  observacao: string | null;
};

const hoje = () => new Date().toISOString().slice(0, 10);
const centavosParaCampo = (c: number) => (c / 100).toFixed(2).replace(".", ",");

export default function NovoLancamento({
  tenantId,
  tipo,
  categorias,
  contatos,
  editar,
  aoFechar,
}: {
  tenantId: string;
  tipo: "receita" | "despesa";
  categorias: Categoria[];
  contatos: Contato[];
  editar?: LancamentoEdit;
  aoFechar: () => void;
}) {
  const router = useRouter();
  const ehReceita = tipo === "receita";
  const contatoInicial = editar?.contato_id
    ? (contatos.find((c) => c.id === editar.contato_id)?.nome ?? "")
    : "";

  const [descricao, setDescricao] = useState(editar?.descricao ?? "");
  const [valor, setValor] = useState(editar ? centavosParaCampo(editar.valor_centavos) : "");
  const [vencimento, setVencimento] = useState(editar?.vencimento ?? hoje());
  const [categoriaId, setCategoriaId] = useState(editar?.categoria_id ?? "");
  const [contato, setContato] = useState(contatoInicial);
  const [recorrente, setRecorrente] = useState(editar?.recorrente ?? false);
  const [pago, setPago] = useState(editar?.pago ?? false);
  const [observacao, setObservacao] = useState(editar?.observacao ?? "");
  const [parcelas, setParcelas] = useState(1);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const cats = categorias.filter((c) => c.tipo === tipo);
  const parcelando = !editar && parcelas > 1;
  // Prévia da divisão (só p/ mostrar; o cálculo real acontece ao salvar).
  const centavosPrevia = paraCentavos(valor);
  const valoresPrevia = parcelando && centavosPrevia > 0 ? dividirParcelas(centavosPrevia, parcelas) : [];
  const parcelaDesigual = valoresPrevia.length > 1 && valoresPrevia[0] !== valoresPrevia[valoresPrevia.length - 1];

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const centavos = paraCentavos(valor);
    if (!descricao.trim()) return setErro("Dê um nome ao lançamento.");
    if (centavos <= 0) return setErro("Informe um valor maior que zero.");
    if (!vencimento) return setErro("Escolha a data de vencimento.");
    setOcupado(true);
    setErro("");
    const supabase = createClient();

    // Contato (cliente/fornecedor): usa o existente ou cria um novo.
    let contatoId: string | null = null;
    const nomeContato = contato.trim();
    if (nomeContato) {
      const achado = contatos.find((c) => c.nome.toLowerCase() === nomeContato.toLowerCase());
      if (achado) contatoId = achado.id;
      else {
        const { data } = await supabase
          .from("fin_contatos")
          .insert({ tenant_id: tenantId, nome: nomeContato, tipo: ehReceita ? "cliente" : "fornecedor" })
          .select("id")
          .single();
        contatoId = data?.id ?? null;
      }
    }

    const base = {
      tenant_id: tenantId,
      tipo,
      descricao: descricao.trim(),
      categoria_id: categoriaId || null,
      contato_id: contatoId,
      observacao: observacao.trim() || null,
    };

    let resposta;
    if (parcelando) {
      // Divide em N lançamentos mensais (cada parcela em aberto, com seu vencimento).
      const valores = dividirParcelas(centavos, parcelas);
      const grupo = crypto.randomUUID();
      const linhas = valores.map((v, i) => {
        const venc = somaMeses(vencimento, i);
        return {
          ...base,
          valor_centavos: v,
          vencimento: venc,
          competencia: `${venc.slice(0, 7)}-01`,
          recorrente: false,
          pago: false,
          pago_em: null,
          parcela_grupo: grupo,
          parcela_num: i + 1,
          parcela_total: parcelas,
        };
      });
      resposta = await supabase.from("fin_lancamentos").insert(linhas);
    } else {
      const campos = {
        ...base,
        valor_centavos: centavos,
        vencimento,
        competencia: `${vencimento.slice(0, 7)}-01`,
        recorrente,
        pago,
        pago_em: pago ? (editar?.pago_em ?? hoje()) : null,
      };
      resposta = editar
        ? await supabase.from("fin_lancamentos").update(campos).eq("id", editar.id)
        : await supabase.from("fin_lancamentos").insert(campos);
    }
    setOcupado(false);
    if (resposta.error) {
      setErro("Não foi possível salvar. Tente de novo.");
      return;
    }
    router.refresh();
    aoFechar();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={aoFechar}>
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-panel p-6 shadow-xl sm:rounded-3xl md:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-head text-2xl">
            {editar ? "Editar" : ehReceita ? "Nova entrada" : "Nova saída"}
          </h2>
          <button type="button" onClick={aoFechar} aria-label="Fechar" className="text-2xl leading-none text-muted hover:text-ink">
            ×
          </button>
        </div>
        <p className="mt-1 text-sm text-muted">
          {ehReceita ? "Dinheiro que você tem a receber." : "Conta ou despesa que você tem a pagar."}
        </p>

        <form onSubmit={salvar} className="mt-6 flex flex-col gap-4">
          <div>
            <label className="rotulo" htmlFor="l-desc">Descrição</label>
            <input
              id="l-desc"
              className="campo"
              autoFocus
              maxLength={160}
              placeholder={ehReceita ? "Ex.: Casamento Marina & Léo" : "Ex.: Salário · Assinatura Adobe"}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="rotulo" htmlFor="l-valor">Valor (R$)</label>
              <input
                id="l-valor"
                className="campo"
                inputMode="decimal"
                placeholder="0,00"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
              />
            </div>
            <div>
              <label className="rotulo" htmlFor="l-venc">Vencimento</label>
              <input id="l-venc" type="date" className="campo" value={vencimento} onChange={(e) => setVencimento(e.target.value)} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="rotulo" htmlFor="l-cat">Categoria</label>
              <select id="l-cat" className="campo" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
                <option value="">Sem categoria</option>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.grupo ? `${c.grupo === "fixa" ? "Fixa" : "Variável"} · ${c.nome}` : c.nome}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="rotulo" htmlFor="l-contato">{ehReceita ? "Cliente" : "Fornecedor"} (opcional)</label>
              <input
                id="l-contato"
                className="campo"
                list="contatos-lista"
                maxLength={120}
                placeholder={ehReceita ? "Nome do cliente" : "Nome do fornecedor"}
                value={contato}
                onChange={(e) => setContato(e.target.value)}
              />
              <datalist id="contatos-lista">
                {contatos.filter((c) => c.tipo === (ehReceita ? "cliente" : "fornecedor")).map((c) => (
                  <option key={c.id} value={c.nome} />
                ))}
              </datalist>
            </div>
          </div>

          {!editar && (
            <div>
              <label className="rotulo" htmlFor="l-parc">Parcelar</label>
              <select
                id="l-parc"
                className="campo"
                value={parcelas}
                onChange={(e) => setParcelas(Number(e.target.value))}
              >
                {OPCOES_PARCELAS.map((n) => (
                  <option key={n} value={n}>
                    {n === 1 ? "À vista (1x)" : `${n}x`}
                  </option>
                ))}
              </select>
              {parcelando && (
                <p className="mt-1.5 text-xs text-muted">
                  {valoresPrevia.length > 0 ? (
                    <>
                      {parcelas}× de <strong className="text-ink">{reais(valoresPrevia[0])}</strong>
                      {parcelaDesigual && <> · última {reais(valoresPrevia[valoresPrevia.length - 1])}</>}
                      {" "}· 1ª em {dataCurta(vencimento)}, uma a cada mês.
                    </>
                  ) : (
                    <>Informe o valor total acima para dividir em {parcelas} parcelas.</>
                  )}
                </p>
              )}
            </div>
          )}

          <div>
            <label className="rotulo" htmlFor="l-obs">Observação (opcional)</label>
            <input id="l-obs" className="campo" maxLength={240} value={observacao} onChange={(e) => setObservacao(e.target.value)} />
          </div>

          {!parcelando && (
            <div className="flex flex-wrap gap-5 pt-1">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={pago} onChange={(e) => setPago(e.target.checked)} />
                {ehReceita ? "Já recebido" : "Já pago"}
              </label>
              {ehReceita && (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={recorrente} onChange={(e) => setRecorrente(e.target.checked)} />
                  Recorrente (todo mês)
                </label>
              )}
            </div>
          )}

          {erro && <p className="text-sm text-[#b3261e]">{erro}</p>}

          <div className="mt-2 flex gap-2">
            <button className="botao" disabled={ocupado}>
              {ocupado ? "Salvando…" : editar ? "Salvar" : parcelando ? `Adicionar ${parcelas} parcelas` : "Adicionar"}
            </button>
            <button type="button" className="botao claro" onClick={aoFechar}>Cancelar</button>
          </div>
        </form>
      </div>
    </div>
  );
}
