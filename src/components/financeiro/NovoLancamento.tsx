"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { paraCentavos } from "@/lib/formato";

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
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const cats = categorias.filter((c) => c.tipo === tipo);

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

    const competencia = `${vencimento.slice(0, 7)}-01`;
    const campos = {
      tenant_id: tenantId,
      tipo,
      descricao: descricao.trim(),
      valor_centavos: centavos,
      vencimento,
      competencia,
      categoria_id: categoriaId || null,
      contato_id: contatoId,
      recorrente,
      pago,
      pago_em: pago ? (editar?.pago_em ?? hoje()) : null,
      observacao: observacao.trim() || null,
    };

    const resposta = editar
      ? await supabase.from("fin_lancamentos").update(campos).eq("id", editar.id)
      : await supabase.from("fin_lancamentos").insert(campos);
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

          <div>
            <label className="rotulo" htmlFor="l-obs">Observação (opcional)</label>
            <input id="l-obs" className="campo" maxLength={240} value={observacao} onChange={(e) => setObservacao(e.target.value)} />
          </div>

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

          {erro && <p className="text-sm text-[#b3261e]">{erro}</p>}

          <div className="mt-2 flex gap-2">
            <button className="botao" disabled={ocupado}>
              {ocupado ? "Salvando…" : editar ? "Salvar" : "Adicionar"}
            </button>
            <button type="button" className="botao claro" onClick={aoFechar}>Cancelar</button>
          </div>
        </form>
      </div>
    </div>
  );
}
