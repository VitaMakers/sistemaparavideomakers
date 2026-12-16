"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { paraCentavos } from "@/lib/formato";
import { garantirGaleria } from "./galeria";
import { miniatura, type Estilo, type Galeria, type Midia } from "./tipos";

type Campos = Omit<Galeria, "id" | "slug" | "publicada" | "tem_senha" | "visualizacoes">;

const PADRAO: Campos = {
  tipo: "entrega",
  download_liberado: true,
  marca_dagua: true,
  expira_em: null,
  mensagem: null,
  limite_selecao: null,
  preco_foto_centavos: null,
  capa_asset_id: null,
  estilo: {},
  no_portfolio: false,
  pedir_email: false,
  avaliacoes_ativas: true,
  musica_url: null,
};

// Data guardada -> valor do campo de data (no fuso do navegador).
function paraCampoData(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function precoTexto(centavos: number | null): string {
  return centavos ? (centavos / 100).toFixed(2).replace(".", ",") : "";
}

function Linha({
  titulo,
  ajuda,
  ligado,
  aoMudar,
}: {
  titulo: string;
  ajuda: string;
  ligado: boolean;
  aoMudar: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <div>
        <div className="font-medium">{titulo}</div>
        <div className="mt-0.5 text-sm text-muted">{ajuda}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={ligado}
        aria-label={titulo}
        className="chave"
        onClick={() => aoMudar(!ligado)}
      />
    </div>
  );
}

function Opcoes<T extends string>({
  rotulo,
  valor,
  opcoes,
  aoMudar,
}: {
  rotulo: string;
  valor: T;
  opcoes: { v: T; t: string }[];
  aoMudar: (v: T) => void;
}) {
  return (
    <div>
      <div className="rotulo">{rotulo}</div>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={rotulo}>
        {opcoes.map((o) => (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={valor === o.v}
            onClick={() => aoMudar(o.v)}
            className={`rounded-full px-4 py-2 text-sm transition ${
              valor === o.v ? "bg-ink text-bg" : "bg-panel-2 text-ink hover:bg-line"
            }`}
          >
            {o.t}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function AjustesGaleria({
  tenantId,
  projectId,
  galeria,
  capa,
  temPix,
}: {
  tenantId: string;
  projectId: string;
  galeria: Galeria | null;
  capa: Midia | null;
  temPix: boolean;
}) {
  const router = useRouter();
  const [f, setF] = useState<Campos>(() => ({ ...PADRAO, ...(galeria ?? {}) }));
  const [mensagem, setMensagem] = useState(galeria?.mensagem ?? "");
  const [musica, setMusica] = useState(galeria?.musica_url ?? "");
  const [limite, setLimite] = useState(galeria?.limite_selecao ? String(galeria.limite_selecao) : "");
  const [preco, setPreco] = useState(precoTexto(galeria?.preco_foto_centavos ?? null));
  const [senha, setSenha] = useState("");
  const [temSenha, setTemSenha] = useState(!!galeria?.tem_senha);
  const [estado, setEstado] = useState<{ texto: string; erro?: boolean } | null>(null);
  const [ocupadoSenha, setOcupadoSenha] = useState(false);

  // Grava na hora cada mudança. Se a galeria ainda não existe, cria (fora do ar).
  async function gravar(patch: Partial<Campos>) {
    const antes = f;
    setF((x) => ({ ...x, ...patch }));
    setEstado({ texto: "Salvando…" });
    const supabase = createClient();
    const g = await garantirGaleria(supabase, tenantId, projectId);
    const { error } = g
      ? await supabase.from("galleries").update(patch).eq("id", g.id)
      : { error: new Error("sem galeria") };
    if (error) {
      setF(antes);
      setEstado({ texto: "Não foi possível salvar. Tente de novo.", erro: true });
      return;
    }
    setEstado({ texto: "Alterações salvas." });
    router.refresh();
  }

  async function gravarSenha(nova: string) {
    setOcupadoSenha(true);
    setEstado({ texto: "Salvando…" });
    const supabase = createClient();
    const g = await garantirGaleria(supabase, tenantId, projectId);
    const { error } = g
      ? await supabase.rpc("galeria_definir_senha", { p_gallery: g.id, p_senha: nova })
      : { error: new Error("sem galeria") };
    setOcupadoSenha(false);
    if (error) {
      setEstado({ texto: "Não foi possível salvar a senha. Tente de novo.", erro: true });
      return;
    }
    setTemSenha(!!nova.trim());
    setSenha("");
    setEstado({ texto: nova.trim() ? "Senha definida." : "Senha removida." });
    router.refresh();
  }

  const estilo: Estilo = f.estilo ?? {};
  const mudarEstilo = (p: Estilo) => gravar({ estilo: { ...estilo, ...p } });

  return (
    <section className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-head text-3xl">
          Ajustes da <span className="fat">galeria.</span>
        </h2>
        <span
          className={`text-sm ${estado?.erro ? "text-red-700" : "text-muted"}`}
          role="status"
          aria-live="polite"
        >
          {estado?.texto ?? "Cada mudança é salva na hora."}
        </span>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="quadro">
          <div className="olho">Como o cliente usa</div>
          <div className="mt-4">
            <Opcoes
              rotulo="Tipo de galeria"
              valor={f.tipo}
              aoMudar={(tipo) => gravar({ tipo })}
              opcoes={[
                { v: "entrega", t: "Entrega" },
                { v: "selecao", t: "Seleção de favoritas" },
                { v: "venda", t: "Venda de fotos" },
              ]}
            />
            <p className="mt-2 text-sm text-muted">
              {f.tipo === "entrega"
                ? "O cliente vê e baixa o material pronto."
                : f.tipo === "selecao"
                  ? "O cliente escolhe as fotos preferidas e envia a escolha para você."
                  : "O cliente escolhe as fotos que quer comprar e paga por Pix."}
            </p>
          </div>

          {f.tipo === "selecao" && (
            <div className="mt-5">
              <label className="rotulo" htmlFor="aj-limite">
                Limite de favoritas (deixe vazio para não limitar)
              </label>
              <input
                id="aj-limite"
                className="campo max-w-[180px]"
                type="number"
                min={1}
                inputMode="numeric"
                value={limite}
                onChange={(e) => setLimite(e.target.value)}
                onBlur={() => {
                  const n = Math.floor(Number(limite));
                  const v = Number.isFinite(n) && n > 0 ? n : null;
                  setLimite(v ? String(v) : "");
                  if (v !== f.limite_selecao) gravar({ limite_selecao: v });
                }}
              />
            </div>
          )}

          {f.tipo === "venda" && (
            <div className="mt-5">
              <label className="rotulo" htmlFor="aj-preco">
                Preço por foto (R$)
              </label>
              <input
                id="aj-preco"
                className="campo max-w-[180px]"
                inputMode="decimal"
                placeholder="0,00"
                value={preco}
                onChange={(e) => setPreco(e.target.value)}
                onBlur={() => {
                  const c = paraCentavos(preco);
                  const v = c > 0 ? c : null;
                  setPreco(precoTexto(v));
                  if (v !== f.preco_foto_centavos) gravar({ preco_foto_centavos: v });
                }}
              />
              {!f.preco_foto_centavos && (
                <p className="mt-2 text-sm text-muted">Informe o preço para a venda funcionar.</p>
              )}
              {!temPix && (
                <p className="mt-3 rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">
                  Para receber os pagamentos você precisa cadastrar sua chave Pix em{" "}
                  <Link href="/app/ajustes" className="underline">
                    Ajustes
                  </Link>
                  .
                </p>
              )}
            </div>
          )}

          <div className="mt-5 divide-y divide-line border-t border-line">
            <Linha
              titulo="Download liberado"
              ajuda="O cliente pode baixar os arquivos."
              ligado={f.download_liberado}
              aoMudar={(v) => gravar({ download_liberado: v })}
            />
            <Linha
              titulo="Marca d'água"
              ajuda="Mostra a marca do estúdio sobre as fotos na galeria."
              ligado={f.marca_dagua}
              aoMudar={(v) => gravar({ marca_dagua: v })}
            />
            <Linha
              titulo="Pedir nome e e-mail"
              ajuda="O visitante se identifica antes de ver a galeria."
              ligado={f.pedir_email}
              aoMudar={(v) => gravar({ pedir_email: v })}
            />
            <Linha
              titulo="Permitir avaliação"
              ajuda="O cliente pode deixar uma nota e um comentário sobre o trabalho."
              ligado={f.avaliacoes_ativas}
              aoMudar={(v) => gravar({ avaliacoes_ativas: v })}
            />
            <Linha
              titulo="Mostrar no portfólio do site"
              ajuda="A galeria aparece no seu site para qualquer visitante."
              ligado={f.no_portfolio}
              aoMudar={(v) => gravar({ no_portfolio: v })}
            />
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <div className="quadro">
            <div className="olho">Acesso</div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="font-medium">Senha</span>
              <span className={`etiqueta ${temSenha ? "ok" : ""}`}>
                {temSenha ? "Com senha" : "Sem senha"}
              </span>
            </div>
            <form
              className="mt-3 flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (senha.trim()) gravarSenha(senha);
              }}
            >
              <input
                className="campo min-w-0 flex-1"
                type="text"
                autoComplete="off"
                maxLength={60}
                aria-label={temSenha ? "Nova senha" : "Senha da galeria"}
                placeholder={temSenha ? "Nova senha" : "Escolha uma senha"}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
              <button className="botao" disabled={ocupadoSenha || !senha.trim()}>
                {temSenha ? "Trocar senha" : "Definir senha"}
              </button>
              {temSenha && (
                <button
                  type="button"
                  className="botao claro"
                  disabled={ocupadoSenha}
                  onClick={() => gravarSenha("")}
                >
                  Tirar senha
                </button>
              )}
            </form>
            <p className="mt-2 text-sm text-muted">
              Por segurança, a senha salva não aparece aqui. Anote antes de definir.
            </p>

            <div className="mt-6">
              <label className="rotulo" htmlFor="aj-validade">
                Validade do link (opcional)
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  id="aj-validade"
                  className="campo max-w-[220px]"
                  type="date"
                  value={paraCampoData(f.expira_em)}
                  onChange={(e) =>
                    gravar({
                      expira_em: e.target.value
                        ? new Date(`${e.target.value}T23:59:59`).toISOString()
                        : null,
                    })
                  }
                />
                {f.expira_em && (
                  <button
                    type="button"
                    className="botao claro"
                    onClick={() => gravar({ expira_em: null })}
                  >
                    Sem validade
                  </button>
                )}
              </div>
              <p className="mt-2 text-sm text-muted">
                {f.expira_em
                  ? new Date(f.expira_em).getTime() < Date.now()
                    ? "Este link já venceu: o cliente não consegue mais abrir."
                    : "Depois desta data o cliente não consegue mais abrir o link."
                  : "Sem data, o link funciona enquanto a galeria estiver publicada."}
              </p>
            </div>
          </div>

          <div className="quadro">
            <div className="olho">Boas-vindas</div>
            <label className="rotulo mt-4" htmlFor="aj-mensagem">
              Mensagem que o cliente lê ao abrir a galeria
            </label>
            <textarea
              id="aj-mensagem"
              className="campo"
              maxLength={600}
              value={mensagem}
              onChange={(e) => setMensagem(e.target.value)}
              onBlur={() => {
                const v = mensagem.trim() || null;
                if (v !== (f.mensagem ?? null)) gravar({ mensagem: v });
              }}
            />

            <label className="rotulo mt-5" htmlFor="aj-musica">
              Música da apresentação (opcional)
            </label>
            <input
              id="aj-musica"
              className="campo"
              type="url"
              inputMode="url"
              placeholder="https://.../sua-musica.mp3"
              value={musica}
              onChange={(e) => setMusica(e.target.value)}
              onBlur={() => {
                const v = musica.trim() || null;
                if (v !== (f.musica_url ?? null)) gravar({ musica_url: v });
              }}
            />
            <p className="mt-2 text-sm text-muted">
              Link de um arquivo de áudio (.mp3) que toca durante a apresentação em tela cheia. Use apenas
              músicas que você tem direito de usar.
            </p>
          </div>
        </div>

        <div className="quadro lg:col-span-2">
          <div className="olho">Aparência</div>
          <div className="mt-4 grid gap-6 md:grid-cols-[220px_1fr]">
            <div>
              <div className="rotulo">Foto de capa</div>
              <div className="aspect-[4/3] overflow-hidden rounded-xl bg-panel-2">
                {capa ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={miniatura(capa)} alt="Capa da galeria" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center px-4 text-center text-sm text-faint">
                    Usando a primeira foto
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-muted">
                Para trocar, selecione uma foto na grade acima e toque em Usar como capa.
              </p>
              {f.capa_asset_id && (
                <button
                  type="button"
                  className="mt-2 border-b border-line pb-0.5 text-sm hover:border-ink"
                  onClick={() => gravar({ capa_asset_id: null })}
                >
                  Voltar a usar a primeira foto
                </button>
              )}
            </div>
            <div className="grid content-start gap-5">
              <Opcoes
                rotulo="Capa"
                valor={estilo.capa ?? "cheia"}
                aoMudar={(capa) => mudarEstilo({ capa })}
                opcoes={[
                  { v: "cheia", t: "Tela cheia" },
                  { v: "lado", t: "Foto ao lado do título" },
                  { v: "classica", t: "Clássica (foto centralizada)" },
                  { v: "simples", t: "Só o título" },
                ]}
              />
              <Opcoes
                rotulo="Grade de fotos"
                valor={estilo.grade ?? "mosaico"}
                aoMudar={(grade) => mudarEstilo({ grade })}
                opcoes={[
                  { v: "mosaico", t: "Mosaico" },
                  { v: "quadrada", t: "Quadrada" },
                  { v: "compacta", t: "Compacta" },
                ]}
              />
              <Opcoes
                rotulo="Fundo"
                valor={estilo.fundo ?? "claro"}
                aoMudar={(fundo) => mudarEstilo({ fundo })}
                opcoes={[
                  { v: "claro", t: "Claro" },
                  { v: "escuro", t: "Escuro" },
                ]}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
