"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { dataHora, linkWhats } from "@/lib/formato";

export type Mensagem = {
  id: string;
  nome: string;
  email: string | null;
  whatsapp: string | null;
  texto: string;
  lida: boolean;
  criado_em: string;
};

export default function MensagensCliente({ mensagens, estudioNome }: { mensagens: Mensagem[]; estudioNome: string }) {
  const router = useRouter();
  const [lista, setLista] = useState(mensagens);
  const [soNovas, setSoNovas] = useState(false);
  const [pronto, setPronto] = useState(false); // datas no horário do aparelho
  const [erro, setErro] = useState("");

  useEffect(() => setLista(mensagens), [mensagens]);
  useEffect(() => setPronto(true), []);

  const novas = lista.filter((m) => !m.lida).length;
  const visiveis = soNovas ? lista.filter((m) => !m.lida) : lista;

  async function marcar(id: string, lida: boolean) {
    setErro("");
    setLista((l) => l.map((m) => (m.id === id ? { ...m, lida } : m)));
    const { error } = await createClient().from("mensagens").update({ lida }).eq("id", id);
    if (error) {
      setErro("Não foi possível atualizar a mensagem. Tente de novo.");
      setLista(mensagens);
      return;
    }
    router.refresh();
  }

  async function marcarTodas() {
    setErro("");
    setLista((l) => l.map((m) => ({ ...m, lida: true })));
    const { error } = await createClient().from("mensagens").update({ lida: true }).eq("lida", false);
    if (error) {
      setErro("Não foi possível atualizar as mensagens. Tente de novo.");
      setLista(mensagens);
      return;
    }
    router.refresh();
  }

  async function apagar(m: Mensagem) {
    if (!confirm(`Apagar a mensagem de ${m.nome}? Não dá para desfazer.`)) return;
    setErro("");
    const { error } = await createClient().from("mensagens").delete().eq("id", m.id);
    if (error) return setErro("Não foi possível apagar a mensagem. Tente de novo.");
    setLista((l) => l.filter((x) => x.id !== m.id));
    router.refresh();
  }

  if (lista.length === 0) {
    return (
      <div className="mt-10 rounded-2xl bg-panel-2 px-6 py-16 text-center">
        <div className="font-head text-3xl md:text-4xl">
          Nenhuma mensagem <span className="fat">ainda.</span>
        </div>
        <p className="mx-auto mt-4 max-w-md text-muted">
          Quando alguém escrever pelo formulário de contato do seu site, a mensagem chega aqui e você recebe um aviso
          no sininho.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button type="button" className={soNovas ? "botao claro" : "botao"} aria-pressed={!soNovas} onClick={() => setSoNovas(false)}>
            Todas ({lista.length})
          </button>
          <button type="button" className={soNovas ? "botao" : "botao claro"} aria-pressed={soNovas} onClick={() => setSoNovas(true)}>
            Não lidas ({novas})
          </button>
        </div>
        {novas > 0 && (
          <button type="button" className="botao claro" onClick={marcarTodas}>
            Marcar todas como lidas
          </button>
        )}
      </div>

      {erro && (
        <p role="alert" className="mt-4 text-sm text-[#b3261e]">
          {erro}
        </p>
      )}

      {visiveis.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-panel-2 px-6 py-10 text-center text-muted">Você já leu todas as mensagens.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {visiveis.map((m) => {
            const primeiroNome = m.nome.trim().split(" ")[0];
            const resposta = `Olá, ${primeiroNome}! Aqui é do ${estudioNome}. Recebi sua mensagem pelo site.`;
            return (
              <li key={m.id} className={`quadro ${m.lida ? "" : "!border-ink"}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-head text-xl">{m.nome}</span>
                      {!m.lida && <span className="etiqueta alerta">Nova</span>}
                    </div>
                    <div className="mt-1 break-words text-sm text-muted">
                      {[pronto ? dataHora(m.criado_em) : "", m.email, m.whatsapp].filter(Boolean).join(" · ")}
                    </div>
                  </div>
                </div>
                <p className="mt-4 whitespace-pre-wrap break-words leading-relaxed">{m.texto}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {m.whatsapp && (
                    <a href={linkWhats(m.whatsapp, resposta)} target="_blank" rel="noreferrer" className="botao" onClick={() => !m.lida && marcar(m.id, true)}>
                      Responder no WhatsApp
                    </a>
                  )}
                  {m.email && (
                    <a
                      href={`mailto:${m.email}?subject=${encodeURIComponent(`Sua mensagem para ${estudioNome}`)}&body=${encodeURIComponent(`${resposta}\n\n`)}`}
                      className={m.whatsapp ? "botao claro" : "botao"}
                      onClick={() => !m.lida && marcar(m.id, true)}
                    >
                      Responder por e-mail
                    </a>
                  )}
                  <button type="button" className="botao claro" onClick={() => marcar(m.id, !m.lida)}>
                    {m.lida ? "Marcar como não lida" : "Marcar como lida"}
                  </button>
                  <button type="button" className="botao perigo" onClick={() => apagar(m)}>
                    Apagar
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
