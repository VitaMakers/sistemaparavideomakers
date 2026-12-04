"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import UploadArea from "@/components/UploadArea";
import { createClient } from "@/lib/supabase/client";
import { garantirGaleria } from "./galeria";
import { miniatura, type Midia, type Pasta } from "./tipos";

// "todas" mostra tudo; "sem" mostra o que não está em nenhuma pasta.
type Filtro = "todas" | "sem" | string;

export default function Midias({
  tenantId,
  projectId,
  midias,
  pastas,
  capaId,
}: {
  tenantId: string;
  projectId: string;
  midias: Midia[];
  pastas: Pasta[];
  capaId: string | null;
}) {
  const router = useRouter();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [novaPasta, setNovaPasta] = useState<string | null>(null);
  const [renomear, setRenomear] = useState<string | null>(null);
  const [destino, setDestino] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; erro?: boolean } | null>(null);

  const [filtroEscolhido, setFiltro] = useState<Filtro>("todas");
  const pastaAtiva = pastas.find((p) => p.id === filtroEscolhido) ?? null;
  // Se a pasta do filtro não existe (foi apagada), mostra todas.
  const filtro: Filtro =
    filtroEscolhido === "todas" || filtroEscolhido === "sem" || pastaAtiva ? filtroEscolhido : "todas";

  // Tira da seleção o que já não existe na grade.
  useEffect(() => {
    setSel((s) => {
      const ids = new Set(midias.map((m) => m.id));
      const novo = new Set([...s].filter((id) => ids.has(id)));
      return novo.size === s.size ? s : novo;
    });
  }, [midias]);

  const contagem = useMemo(() => {
    const c = new Map<string, number>();
    for (const m of midias) {
      const k = m.pasta_id ?? "sem";
      c.set(k, (c.get(k) ?? 0) + 1);
    }
    return c;
  }, [midias]);

  const visiveis = useMemo(
    () =>
      midias.filter((m) =>
        filtro === "todas" ? true : filtro === "sem" ? !m.pasta_id : m.pasta_id === filtro,
      ),
    [midias, filtro],
  );

  const selecionadas = midias.filter((m) => sel.has(m.id));
  const todasMarcadas = visiveis.length > 0 && visiveis.every((m) => sel.has(m.id));

  function alternar(id: string) {
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function marcarTodas() {
    setSel((s) => {
      const n = new Set(s);
      for (const m of visiveis) {
        if (todasMarcadas) n.delete(m.id);
        else n.add(m.id);
      }
      return n;
    });
  }

  async function executar(acao: () => Promise<string | null>, sucesso: string) {
    setOcupado(true);
    setAviso(null);
    const falha = await acao();
    setOcupado(false);
    setAviso(falha ? { texto: falha, erro: true } : { texto: sucesso });
    router.refresh();
    return !falha;
  }

  async function criarPasta(e: React.FormEvent) {
    e.preventDefault();
    const nome = (novaPasta ?? "").trim();
    if (!nome) return;
    let criada: string | null = null;
    const ok = await executar(async () => {
      const { data, error } = await createClient()
        .from("pastas")
        .insert({ tenant_id: tenantId, project_id: projectId, nome, ordem: pastas.length })
        .select("id")
        .single();
      criada = (data as { id: string } | null)?.id ?? null;
      return error ? "Não foi possível criar a pasta. Tente de novo." : null;
    }, "Pasta criada.");
    if (ok) {
      setNovaPasta(null);
      if (criada) setFiltro(criada);
    }
  }

  async function salvarNomePasta(e: React.FormEvent) {
    e.preventDefault();
    const nome = (renomear ?? "").trim();
    if (!nome || !pastaAtiva) return;
    const ok = await executar(async () => {
      const { error } = await createClient().from("pastas").update({ nome }).eq("id", pastaAtiva.id);
      return error ? "Não foi possível mudar o nome da pasta." : null;
    }, "Nome da pasta alterado.");
    if (ok) setRenomear(null);
  }

  async function apagarPasta() {
    if (!pastaAtiva) return;
    if (
      !window.confirm(
        `Apagar a pasta "${pastaAtiva.nome}"? As fotos e vídeos dela continuam na galeria, fora de pasta.`,
      )
    )
      return;
    await executar(async () => {
      const { error } = await createClient().from("pastas").delete().eq("id", pastaAtiva.id);
      return error ? "Não foi possível apagar a pasta." : null;
    }, "Pasta apagada.");
  }

  async function mover() {
    if (!destino || !sel.size) return;
    const pasta_id = destino === "sem" ? null : destino;
    const ok = await executar(async () => {
      const { error } = await createClient()
        .from("assets")
        .update({ pasta_id })
        .in("id", [...sel]);
      return error ? "Não foi possível mover. Tente de novo." : null;
    }, sel.size === 1 ? "1 item movido." : `${sel.size} itens movidos.`);
    if (ok) {
      setSel(new Set());
      setDestino("");
    }
  }

  async function usarComoCapa() {
    const m = selecionadas[0];
    if (!m) return;
    const ok = await executar(async () => {
      const supabase = createClient();
      const g = await garantirGaleria(supabase, tenantId, projectId);
      if (!g) return "Não foi possível definir a capa. Tente de novo.";
      const { error } = await supabase
        .from("galleries")
        .update({ capa_asset_id: m.id })
        .eq("id", g.id);
      return error ? "Não foi possível definir a capa. Tente de novo." : null;
    }, "Capa definida.");
    if (ok) setSel(new Set());
  }

  async function paraLixeira() {
    const n = sel.size;
    if (!n) return;
    if (
      !window.confirm(
        n === 1
          ? "Mandar este item para a lixeira? Ele some da galeria do cliente e pode ser restaurado depois."
          : `Mandar ${n} itens para a lixeira? Eles somem da galeria do cliente e podem ser restaurados depois.`,
      )
    )
      return;
    const ok = await executar(async () => {
      const { error } = await createClient()
        .from("assets")
        .update({ excluido_em: new Date().toISOString() })
        .in("id", [...sel]);
      return error ? "Não foi possível mandar para a lixeira. Tente de novo." : null;
    }, n === 1 ? "1 item foi para a lixeira." : `${n} itens foram para a lixeira.`);
    if (ok) setSel(new Set());
  }

  const chip = (ativo: boolean) =>
    `rounded-full px-4 py-2 text-sm transition ${
      ativo ? "bg-ink text-bg" : "bg-panel-2 text-ink hover:bg-line"
    }`;

  const podeCapa = selecionadas.length === 1 && selecionadas[0].tipo === "image";

  return (
    <section className="mt-12">
      <h2 className="font-head text-3xl">
        Fotos e <span className="fat">vídeos.</span>
      </h2>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button type="button" className={chip(filtro === "todas")} onClick={() => setFiltro("todas")}>
          Todas ({midias.length})
        </button>
        {pastas.map((p) => (
          <button
            key={p.id}
            type="button"
            className={chip(filtro === p.id)}
            onClick={() => {
              setFiltro(p.id);
              setRenomear(null);
            }}
          >
            {p.nome} ({contagem.get(p.id) ?? 0})
          </button>
        ))}
        {pastas.length > 0 && (
          <button type="button" className={chip(filtro === "sem")} onClick={() => setFiltro("sem")}>
            Sem pasta ({contagem.get("sem") ?? 0})
          </button>
        )}
        {novaPasta === null ? (
          <button
            type="button"
            className="rounded-full px-4 py-2 text-sm ring-1 ring-inset ring-line hover:ring-ink"
            onClick={() => setNovaPasta("")}
          >
            Nova pasta
          </button>
        ) : (
          <form onSubmit={criarPasta} className="flex flex-wrap items-center gap-2">
            <input
              className="campo w-48"
              autoFocus
              required
              maxLength={60}
              placeholder="Nome da pasta"
              aria-label="Nome da pasta"
              value={novaPasta}
              onChange={(e) => setNovaPasta(e.target.value)}
            />
            <button className="botao" disabled={ocupado}>
              Criar
            </button>
            <button type="button" className="botao claro" onClick={() => setNovaPasta(null)}>
              Cancelar
            </button>
          </form>
        )}
      </div>

      {pastaAtiva && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          {renomear === null ? (
            <>
              <span className="text-muted">Pasta: {pastaAtiva.nome}</span>
              <button
                type="button"
                className="border-b border-line pb-0.5 hover:border-ink"
                onClick={() => setRenomear(pastaAtiva.nome)}
              >
                Renomear pasta
              </button>
              <button
                type="button"
                className="border-b border-line pb-0.5 text-red-700 hover:border-red-700"
                disabled={ocupado}
                onClick={apagarPasta}
              >
                Apagar pasta
              </button>
            </>
          ) : (
            <form onSubmit={salvarNomePasta} className="flex flex-wrap items-center gap-2">
              <input
                className="campo w-56"
                autoFocus
                required
                maxLength={60}
                aria-label="Novo nome da pasta"
                value={renomear}
                onChange={(e) => setRenomear(e.target.value)}
              />
              <button className="botao" disabled={ocupado}>
                Salvar
              </button>
              <button type="button" className="botao claro" onClick={() => setRenomear(null)}>
                Cancelar
              </button>
            </form>
          )}
        </div>
      )}

      <div className="mt-6">
        <UploadArea projectId={projectId} tenantId={tenantId} pastaId={pastaAtiva?.id ?? null} />
        {pastaAtiva && (
          <p className="mt-2 text-sm text-muted">
            O que você enviar agora entra na pasta {pastaAtiva.nome}.
          </p>
        )}
      </div>

      {aviso && (
        <p
          className={`mt-4 text-sm ${aviso.erro ? "text-red-700" : "text-muted"}`}
          role={aviso.erro ? "alert" : "status"}
        >
          {aviso.texto}
        </p>
      )}

      {midias.length === 0 ? (
        <p className="mt-6 text-sm text-muted">
          Nenhuma mídia ainda. Arraste fotos e vídeos na área acima para enviar.
        </p>
      ) : visiveis.length === 0 ? (
        <p className="mt-6 text-sm text-muted">
          {filtro === "sem" ? "Todos os itens estão em pastas." : "Esta pasta está vazia."}
        </p>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <button
              type="button"
              className="border-b border-line pb-0.5 hover:border-ink"
              onClick={marcarTodas}
            >
              {todasMarcadas ? "Desmarcar todas" : "Selecionar todas"}
            </button>
            <span className="text-muted">Toque nos itens para selecionar.</span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {visiveis.map((m) => {
              const marcado = sel.has(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={marcado}
                  title={m.nome_arquivo}
                  onClick={() => alternar(m.id)}
                  className={`group relative aspect-square overflow-hidden rounded-xl bg-panel-2 text-left ${
                    marcado ? "ring-2 ring-ink ring-offset-2 ring-offset-bg" : ""
                  }`}
                >
                  {m.tipo === "video" ? (
                    <>
                      <video
                        src={miniatura(m)}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                      <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-black/60 px-2.5 py-0.5 text-[0.7rem] text-white">
                        Vídeo
                      </span>
                    </>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={miniatura(m)}
                      alt={m.nome_arquivo}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                  {m.id === capaId && (
                    <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-bg/90 px-2.5 py-0.5 text-[0.7rem] text-ink">
                      Capa
                    </span>
                  )}
                  <span
                    aria-hidden
                    className={`pointer-events-none absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border text-xs ${
                      marcado
                        ? "border-ink bg-ink text-bg"
                        : "border-white bg-black/25 text-transparent"
                    }`}
                  >
                    ✓
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {sel.size > 0 && (
        <div className="sticky bottom-3 z-20 mt-6 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-panel px-4 py-3 shadow-sm">
          <span className="mr-1 text-sm font-medium">
            {sel.size === 1 ? "1 selecionado" : `${sel.size} selecionados`}
          </span>
          {pastas.length > 0 && (
            <>
              <select
                className="campo !w-auto !py-2 text-sm"
                aria-label="Mover para a pasta"
                value={destino}
                onChange={(e) => setDestino(e.target.value)}
              >
                <option value="">Mover para…</option>
                {pastas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
                <option value="sem">Tirar da pasta</option>
              </select>
              <button type="button" className="botao" disabled={!destino || ocupado} onClick={mover}>
                Mover
              </button>
            </>
          )}
          {podeCapa && (
            <button type="button" className="botao claro" disabled={ocupado} onClick={usarComoCapa}>
              Usar como capa
            </button>
          )}
          <button type="button" className="botao perigo" disabled={ocupado} onClick={paraLixeira}>
            Mandar para a lixeira
          </button>
          <button
            type="button"
            className="ml-auto border-b border-line pb-0.5 text-sm hover:border-ink"
            onClick={() => setSel(new Set())}
          >
            Limpar seleção
          </button>
        </div>
      )}
    </section>
  );
}
