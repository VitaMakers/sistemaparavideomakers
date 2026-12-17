"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { urlMidia } from "@/lib/midia";
import { dataCurta, linkWhats, reais } from "@/lib/formato";
import { montarZip, salvarBlob, type ArquivoZip } from "@/lib/zip";
import { MARCA } from "@/lib/marca";
import Lightbox from "./Lightbox";
import Slideshow from "./Slideshow";
import { FONTES_GALERIA, type FonteGaleria } from "./projeto/tipos";

export type ItemGaleria = {
  id: string;
  tipo: "image" | "video";
  nome: string;
  w: number | null;
  h: number | null;
  pasta: string | null;
  ver: string;
  mini: string;
  orig: string | null;
};

export type DadosGaleria = {
  estado: "ok" | "senha" | "expirada" | "nao_encontrada";
  erro?: boolean;
  titulo: string;
  estudio: string;
  estudio_slug: string;
  logo: string | null;
  whatsapp?: string | null;
  // só quando estado = ok
  dono?: boolean;
  publicada?: boolean;
  slug?: string;
  tipo?: "entrega" | "selecao" | "venda";
  cliente?: string | null;
  mensagem?: string | null;
  musica?: string | null;
  download?: boolean;
  marca?: boolean;
  limite?: number | null;
  preco?: number | null;
  estilo?: {
    capa?: string;
    capa_cel?: string;
    capa_tipo?: string;
    capa_video_id?: string;
    grade?: string;
    grade_cols?: number;
    grade_cel?: string;
    exibir_pastas?: string;
    fundo?: string;
    fonte?: string;
    titulo_tam?: string;
    titulo_pos?: string;
    capa_topo?: string;
    data_ensaio?: string | null;
    espacamento?: string;
    mostrar_compartilhar?: boolean;
    mostrar_cartao?: boolean;
    mostrar_nome_capa?: boolean;
    avaliacao_msg?: string | null;
    avaliacao_pos_download?: boolean;
    pedir_telefone?: boolean;
    pedir_infos?: boolean;
    comentarios?: boolean;
  };
  pedir_email?: boolean;
  avaliacoes?: boolean;
  expira_em?: string | null;
  capa?: string | null;
  instagram?: string | null;
  tem_pix?: boolean;
  pastas?: { id: string; nome: string }[];
  itens?: ItemGaleria[];
  favoritos?: string[];
  recados?: Record<string, string> | null;
  visitante?: { nome: string | null; email: string | null; enviada_em: string | null } | null;
};

const ESCURO = {
  "--bg": "#141210",
  "--panel": "#1e1b17",
  "--panel-2": "#26231e",
  "--line": "#322e28",
  "--ink": "#f3efe7",
  "--muted": "#b2aa9c",
  "--faint": "#7c766b",
  "--accent-soft": "#2c241d",
} as React.CSSProperties;

function guardado(chave: string): string | null {
  try {
    return window.localStorage.getItem(chave);
  } catch {
    return null;
  }
}
function guardar(chave: string, valor: string) {
  try {
    window.localStorage.setItem(chave, valor);
  } catch {
    /* navegador sem armazenamento: segue sem lembrar */
  }
}

// Identidade anônima deste navegador, para lembrar as favoritas.
function idVisitante(): string {
  let v = guardado("tona_visitante");
  if (!v) {
    v = crypto.randomUUID();
    guardar("tona_visitante", v);
  }
  return v;
}

function Coracao({ cheio }: { cheio: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>
      <path
        d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.4 4.8 6.6 4.8c2.1 0 3.6 1.2 5.4 3.3 1.8-2.1 3.3-3.3 5.4-3.3 3.2 0 5.2 3.1 3.9 6.5-1.8 4.6-9.3 9.2-9.3 9.2z"
        fill={cheio ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function GalleryClient({ slug, inicial }: { slug: string; inicial: DadosGaleria }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [dados, setDados] = useState<DadosGaleria>(inicial);
  const [senha, setSenha] = useState<string | null>(null);
  const [campoSenha, setCampoSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const visitante = useRef<string>("");

  const [favoritos, setFavoritos] = useState<Set<string>>(new Set(inicial.favoritos ?? []));
  const [recados, setRecados] = useState<Record<string, string>>({});
  const [pasta, setPasta] = useState<string | null>(null);
  const [soFavoritas, setSoFavoritas] = useState(false);
  // Acordeão das pastas: começa com a primeira pasta aberta.
  const [acAbertas, setAcAbertas] = useState<Set<string>>(
    () => new Set([inicial.pastas?.[0]?.id ?? "sem-pasta"]),
  );
  const alternarAc = (chave: string) =>
    setAcAbertas((prev) => {
      const n = new Set(prev);
      if (n.has(chave)) n.delete(chave);
      else n.add(chave);
      return n;
    });
  const [aberto, setAberto] = useState<number | null>(null);
  const [apresentar, setApresentar] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [baixando, setBaixando] = useState<string | null>(null);
  const [qualidade, setQualidade] = useState<"alta" | "web">("alta");
  const [janela, setJanela] = useState<null | "identificar" | "enviar" | "comprar">(null);
  const [quem, setQuem] = useState({ nome: "", email: "", whatsapp: "", infos: "" });
  const [enviando, setEnviando] = useState(false);
  const [enviadaEm, setEnviadaEm] = useState<string | null>(null);

  const avisar = useCallback((texto: string) => {
    setAviso(texto);
    window.setTimeout(() => setAviso((a) => (a === texto ? null : a)), 3500);
  }, []);

  const carregar = useCallback(
    async (s: string | null) => {
      setCarregando(true);
      const { data } = await supabase.rpc("galeria_abrir", {
        p_slug: slug,
        p_senha: s,
        p_visitante: visitante.current || null,
      });
      setCarregando(false);
      const d = data as DadosGaleria | null;
      if (!d) return;
      setDados(d);
      if (d.estado === "ok") {
        setFavoritos(new Set(d.favoritos ?? []));
        setRecados(d.recados ?? {});
        setEnviadaEm(d.visitante?.enviada_em ?? null);
        if (d.visitante?.nome || d.visitante?.email) {
          setQuem((q) => ({ ...q, nome: d.visitante?.nome ?? "", email: d.visitante?.email ?? "" }));
        }
        if (s) {
          try {
            window.sessionStorage.setItem(`tona_senha_${slug}`, s);
          } catch {
            /* sem armazenamento */
          }
        }
        if (
          (d.pedir_email || d.estilo?.pedir_telefone || d.estilo?.pedir_infos) &&
          !d.dono &&
          !d.visitante?.nome
        )
          setJanela("identificar");
      }
    },
    [slug, supabase],
  );

  // Ao abrir: recupera a identidade do navegador, a senha já digitada e conta a visita.
  useEffect(() => {
    visitante.current = idVisitante();
    let s: string | null = null;
    try {
      s = window.sessionStorage.getItem(`tona_senha_${slug}`);
    } catch {
      /* sem armazenamento */
    }
    setSenha(s);
    carregar(s);
    try {
      if (!window.sessionStorage.getItem(`tona_visto_${slug}`)) {
        window.sessionStorage.setItem(`tona_visto_${slug}`, "1");
        supabase.rpc("registrar_visita", { p_tipo: "galeria", p_slug: slug }).then(() => {});
      }
    } catch {
      /* sem armazenamento */
    }
  }, [carregar, slug, supabase]);

  const itens = useMemo(() => dados.itens ?? [], [dados.itens]);
  const visiveis = useMemo(
    () =>
      itens.filter(
        (i) => (pasta === null || i.pasta === pasta) && (!soFavoritas || favoritos.has(i.id)),
      ),
    [itens, pasta, soFavoritas, favoritos],
  );

  const venda = dados.tipo === "venda";
  const podeBaixar = !!dados.download;
  const total = favoritos.size;
  // Marca d'água: usa o logo do estúdio quando houver; senão, o nome em texto.
  const marcaAtiva = !!dados.marca && !podeBaixar;
  const marcaLogo = marcaAtiva && dados.logo ? urlMidia(dados.logo) : null;
  const marca = marcaAtiva && !dados.logo ? dados.estudio : null;

  // Download na resolução escolhida: "alta" = arquivo original; "web" = versão
  // reduzida (a mesma da visualização), boa para redes sociais. Só vale para fotos.
  const nomeWeb = (nome: string) => nome.replace(/\.[^.]+$/, "") + "-web.jpg";
  const alvoBaixar = useCallback(
    (item: ItemGaleria): { chave: string | null; nome: string } =>
      qualidade === "web" && item.tipo === "image"
        ? { chave: item.ver, nome: nomeWeb(item.nome) }
        : { chave: item.orig, nome: item.nome },
    [qualidade],
  );

  const favoritar = useCallback(
    async (id: string) => {
      const ligar = !favoritos.has(id);
      if (ligar && dados.limite && favoritos.size >= dados.limite) {
        avisar(`Você já escolheu as ${dados.limite} fotos combinadas. Tire uma para trocar.`);
        return;
      }
      setFavoritos((f) => {
        const n = new Set(f);
        if (ligar) n.add(id);
        else n.delete(id);
        return n;
      });
      const { data } = await supabase.rpc("galeria_favoritar", {
        p_slug: slug,
        p_senha: senha,
        p_visitante: visitante.current,
        p_asset: id,
        p_on: ligar,
      });
      const r = data as { ok: boolean; motivo?: string } | null;
      if (!r?.ok) {
        setFavoritos((f) => {
          const n = new Set(f);
          if (ligar) n.delete(id);
          else n.add(id);
          return n;
        });
        avisar(
          r?.motivo === "limite"
            ? "Você chegou ao limite de fotos desta galeria."
            : "Não deu para salvar. Confira sua internet e tente de novo.",
        );
      }
    },
    [avisar, dados.limite, favoritos, senha, slug, supabase],
  );

  const comentar = useCallback(
    async (id: string, texto: string) => {
      const { data } = await supabase.rpc("galeria_comentar", {
        p_slug: slug,
        p_senha: senha,
        p_visitante: visitante.current,
        p_asset: id,
        p_texto: texto,
      });
      if (data) {
        setRecados((r) => ({ ...r, [id]: texto.trim() }));
        avisar("Recado salvo.");
      } else avisar("Não deu para salvar o recado.");
    },
    [avisar, senha, slug, supabase],
  );

  // Depois de um download, leva o cliente até a avaliação (quando configurado).
  const talvezPedirAvaliacao = useCallback(() => {
    if (dados.dono || !dados.avaliacoes || dados.estilo?.avaliacao_pos_download !== true) return;
    setTimeout(() => {
      document.getElementById("avaliar")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 500);
  }, [dados.dono, dados.avaliacoes, dados.estilo]);

  const baixarUm = useCallback(
    async (item: ItemGaleria) => {
      const { chave, nome } = alvoBaixar(item);
      if (!chave) return;
      setBaixando(`Baixando ${nome}…`);
      try {
        const r = await fetch(urlMidia(chave));
        if (!r.ok) throw new Error();
        salvarBlob(await r.blob(), nome);
        talvezPedirAvaliacao();
      } catch {
        avisar("Não deu para baixar. Tente de novo.");
      }
      setBaixando(null);
    },
    [avisar, alvoBaixar, talvezPedirAvaliacao],
  );

  // Baixa vários arquivos em .zip. Galerias grandes saem em partes de ~400 MB
  // para não travar o navegador.
  const baixarVarios = useCallback(
    async (lista: ItemGaleria[], nomeBase: string) => {
      const alvo = lista
        .map((i) => alvoBaixar(i))
        .filter((a): a is { chave: string; nome: string } => !!a.chave);
      if (!alvo.length) return;
      const LIMITE = 400 * 1024 * 1024;
      let lote: ArquivoZip[] = [];
      let peso = 0;
      let parte = 1;
      let falhas = 0;
      const fechar = (ultimo: boolean) => {
        if (!lote.length) return;
        const sufixo = parte > 1 || !ultimo ? `-parte-${parte}` : "";
        salvarBlob(montarZip(lote), `${nomeBase}${sufixo}.zip`);
        parte++;
        lote = [];
        peso = 0;
      };
      for (let n = 0; n < alvo.length; n++) {
        setBaixando(`Preparando ${n + 1} de ${alvo.length}…`);
        try {
          const r = await fetch(urlMidia(alvo[n].chave));
          if (!r.ok) throw new Error();
          const dadosArq = new Uint8Array(await r.arrayBuffer());
          if (peso + dadosArq.length > LIMITE) fechar(false);
          lote.push({ nome: alvo[n].nome, dados: dadosArq });
          peso += dadosArq.length;
        } catch {
          falhas++;
        }
      }
      fechar(true);
      setBaixando(null);
      avisar(
        falhas
          ? `${falhas} arquivo(s) não baixaram. Tente de novo para pegar os que faltaram.`
          : "Download pronto.",
      );
      if (!falhas) talvezPedirAvaliacao();
    },
    [avisar, alvoBaixar, talvezPedirAvaliacao],
  );

  const identificar = useCallback(async () => {
    if (!quem.nome.trim()) return false;
    const { data } = await supabase.rpc("galeria_identificar", {
      p_slug: slug,
      p_senha: senha,
      p_visitante: visitante.current,
      p_nome: quem.nome,
      p_email: quem.email,
      p_whatsapp: quem.whatsapp,
      p_infos: quem.infos,
    });
    return !!data;
  }, [quem, senha, slug, supabase]);

  const enviarSelecao = useCallback(async () => {
    setEnviando(true);
    await identificar();
    const { data } = await supabase.rpc("galeria_enviar_selecao", {
      p_slug: slug,
      p_senha: senha,
      p_visitante: visitante.current,
    });
    setEnviando(false);
    if ((data as { ok: boolean } | null)?.ok) {
      setEnviadaEm(new Date().toISOString());
      setJanela(null);
      avisar(`Pronto. ${dados.estudio} já recebeu suas escolhas.`);
    } else avisar("Não deu para enviar. Tente de novo.");
  }, [avisar, dados.estudio, identificar, senha, slug, supabase]);

  const comprar = useCallback(async () => {
    setEnviando(true);
    const { data } = await supabase.rpc("pedido_criar", {
      p_estudio: dados.estudio_slug,
      p_nome: quem.nome,
      p_email: quem.email,
      p_whatsapp: quem.whatsapp,
      p_itens: [...favoritos].map((id) => ({ asset: id })),
      p_galeria: slug,
      p_senha: senha,
    });
    setEnviando(false);
    const r = data as { ok: boolean; token?: string } | null;
    if (r?.ok && r.token) router.push(`/pedido/${r.token}`);
    else avisar("Não deu para criar o pedido. Tente de novo.");
  }, [avisar, dados.estudio_slug, favoritos, quem, router, senha, slug, supabase]);

  const compartilhar = useCallback(async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: dados.titulo, url });
      else {
        await navigator.clipboard.writeText(url);
        avisar("Link copiado.");
      }
    } catch {
      /* a pessoa fechou o compartilhamento */
    }
  }, [avisar, dados.titulo]);

  const escuro = dados.estilo?.fundo === "escuro";
  const fonteSel =
    FONTES_GALERIA[(dados.estilo?.fonte ?? "universal") as FonteGaleria] ?? FONTES_GALERIA.universal;
  const estiloRaiz: React.CSSProperties = {
    ...(escuro ? ESCURO : {}),
    // Troca a fonte da galeria sobrescrevendo a variável usada por .font-head.
    // "universal" é a fonte nativa do app, então não sobrescreve (evita auto-referência).
    ...(dados.estilo?.fonte && dados.estilo.fonte !== "universal"
      ? ({ "--font-site": fonteSel.css } as React.CSSProperties)
      : {}),
  };

  // ---------- Telas de bloqueio ----------
  if (dados.estado === "senha" || dados.estado === "expirada") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-bg px-6 py-16 text-center text-ink">
        <div className="olho">{dados.estudio}</div>
        <h1 className="mt-4 max-w-xl font-head text-4xl leading-none md:text-6xl">{dados.titulo}</h1>
        {dados.estado === "expirada" ? (
          <>
            <p className="mt-6 max-w-sm text-muted">
              O prazo desta galeria terminou. Fale com {dados.estudio} para liberar o acesso de novo.
            </p>
            {dados.whatsapp && (
              <a
                className="pilula mt-7"
                href={linkWhats(dados.whatsapp, `Olá! O prazo da galeria "${dados.titulo}" terminou. Pode liberar de novo?`)}
                target="_blank"
                rel="noreferrer"
              >
                Chamar no WhatsApp<i>↗</i>
              </a>
            )}
          </>
        ) : (
          <form
            className="mt-8 flex w-full max-w-sm flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!campoSenha.trim()) return;
              setSenha(campoSenha.trim());
              carregar(campoSenha.trim());
            }}
          >
            <label htmlFor="senha" className="text-muted">
              Esta galeria é protegida. Digite a senha que você recebeu.
            </label>
            <input
              id="senha"
              type="password"
              autoFocus
              autoComplete="off"
              value={campoSenha}
              onChange={(e) => setCampoSenha(e.target.value)}
              className="campo text-center"
              placeholder="Senha"
            />
            {dados.erro && !carregando && (
              <p role="alert" className="text-sm text-red-700">
                Senha incorreta. Confira e tente de novo.
              </p>
            )}
            <button className="pilula justify-between" disabled={carregando}>
              {carregando ? "Abrindo…" : "Abrir galeria"}
              <i>↗</i>
            </button>
          </form>
        )}
      </main>
    );
  }

  const capa = dados.estilo?.capa ?? "cheia";
  const capaCel =
    dados.estilo?.capa_cel ?? (capa === "lado" ? "classica" : capa === "simples" ? "simples" : "cheia");
  // Capa em vídeo: busca o vídeo escolhido entre os itens da galeria.
  const capaVid =
    dados.estilo?.capa_tipo === "video"
      ? (dados.itens ?? []).find((i) => i.id === dados.estilo?.capa_video_id && i.tipo === "video") ?? null
      : null;
  const temCapaFoto = !!dados.capa || !!capaVid;
  // Topo da capa (acima do título): nome do estúdio, data do ensaio ou nada.
  const capaTopo =
    dados.estilo?.capa_topo ?? (dados.estilo?.mostrar_nome_capa === false ? "nada" : "estudio");
  const topoData = dataCurta(dados.estilo?.data_ensaio);
  const topoTexto = capaTopo === "data" ? topoData || null : capaTopo === "estudio" ? dados.estudio || null : null;
  const topoEhData = capaTopo === "data";
  const mostrarCompartilhar = dados.estilo?.mostrar_compartilhar !== false;
  const mostrarCartao = dados.estilo?.mostrar_cartao !== false;
  const pedirTel = dados.estilo?.pedir_telefone === true;
  const pedirInfos = dados.estilo?.pedir_infos === true;
  const comentariosAtivos = dados.estilo?.comentarios !== false;
  // Layout das fotos (replica os controles do editor)
  const gradeSel = dados.estilo?.grade;
  const layoutPc =
    gradeSel === "linhas" || gradeSel === "grade" || gradeSel === "cinema" ? gradeSel : "colunas";
  const gradeCols = dados.estilo?.grade_cols;
  const densCel =
    dados.estilo?.grade_cel === "grande"
      ? "grande"
      : dados.estilo?.grade_cel === "contato"
      ? "contato"
      : "pequeno";
  const exibirPastas =
    dados.estilo?.exibir_pastas === "sequencia"
      ? "sequencia"
      : dados.estilo?.exibir_pastas === "capa"
      ? "capa"
      : dados.estilo?.exibir_pastas === "acordeao"
      ? "acordeao"
      : "individual";
  const espacamento = dados.estilo?.espacamento ?? "medio";
  const gapPx = espacamento === "pequeno" ? 4 : espacamento === "grande" ? 20 : 12;
  const tamTitulo = dados.estilo?.titulo_tam ?? "medio";
  const TITULOS: Record<string, string> = {
    pequeno: "text-4xl md:text-6xl",
    medio: "text-5xl md:text-8xl",
    grande: "text-6xl md:text-9xl",
  };
  const classeTitulo = TITULOS[tamTitulo] ?? TITULOS.medio;
  const tituloPos = dados.estilo?.titulo_pos === "lateral" ? "lateral" : "centro";
  const rotulos: [string, string] = venda ? ["Quero esta", "Escolhida"] : ["Favoritar", "Favorita"];

  // Mídia da capa: vídeo (roda sozinho, sem som) ou foto. object-cover se ajusta
  // ao formato (desktop largo ou celular alto).
  function MidiaCapa({ className }: { className: string }) {
    if (capaVid) {
      return (
        <video
          src={urlMidia(capaVid.ver)}
          poster={urlMidia(capaVid.mini)}
          autoPlay
          loop
          muted
          playsInline
          className={className}
        />
      );
    }
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={urlMidia(dados.capa)} alt="" className={className} />;
  }

  // Linha acima do título (nome do estúdio, data ou nada).
  function TopoCapa({ sobreFoto }: { sobreFoto?: boolean }) {
    if (!topoTexto) return null;
    if (topoEhData) {
      return (
        <div className={`text-[13px] tracking-wide ${sobreFoto ? "text-white/85" : "text-muted"}`}>{topoTexto}</div>
      );
    }
    return sobreFoto ? (
      <div className="text-[12px] font-medium uppercase tracking-[0.24em] text-white/80">{topoTexto}</div>
    ) : (
      <div className="olho">{topoTexto}</div>
    );
  }

  // Monta a capa para um estilo dado (reaproveitada no desktop e no celular).
  function renderCapa(tipo: string) {
    if (tipo === "cheia" && temCapaFoto) {
      const centro = tituloPos === "centro";
      return (
        <header
          className={`relative flex min-h-[72vh] overflow-hidden ${
            centro ? "items-center justify-center" : "items-end"
          }`}
        >
          <MidiaCapa className="absolute inset-0 h-full w-full object-cover" />
          <div
            className={`absolute inset-0 ${
              centro ? "bg-black/35" : "bg-gradient-to-t from-black/70 via-black/10 to-black/20"
            }`}
          />
          <div
            className={`relative w-full px-6 text-white md:px-12 ${
              centro ? "py-16 text-center" : "pb-10 md:pb-14"
            }`}
          >
            <TopoCapa sobreFoto />
            <h1 className={`mt-3 font-head leading-[0.95] ${classeTitulo} ${centro ? "mx-auto max-w-5xl" : "max-w-4xl"}`}>
              {dados.titulo}
            </h1>
            {dados.cliente && <p className="mt-4 text-lg text-white/85">{dados.cliente}</p>}
          </div>
        </header>
      );
    }
    if (tipo === "lado" && temCapaFoto) {
      return (
        <header className="grid items-stretch md:grid-cols-2">
          <div className="flex flex-col justify-center px-6 py-14 md:px-12">
            <TopoCapa />
            <h1 className={`mt-4 font-head leading-[0.95] ${classeTitulo}`}>{dados.titulo}</h1>
            {dados.cliente && <p className="mt-4 text-lg text-muted">{dados.cliente}</p>}
          </div>
          <MidiaCapa className="h-[60vh] w-full object-cover md:h-[78vh]" />
        </header>
      );
    }
    if (tipo === "classica" && temCapaFoto) {
      return (
        <header className="px-6 pb-4 pt-14 text-center md:pt-20">
          <TopoCapa />
          <MidiaCapa className="mx-auto mt-6 max-h-[60vh] w-auto max-w-full rounded-xl object-contain shadow-sm" />
          <h1 className={`mx-auto mt-7 max-w-4xl font-head leading-[0.98] ${classeTitulo}`}>{dados.titulo}</h1>
          {dados.cliente && <p className="mt-3 text-lg text-muted">{dados.cliente}</p>}
        </header>
      );
    }
    return (
      <header className="px-6 pb-6 pt-16 text-center md:pt-24">
        <TopoCapa />
        <h1 className={`mx-auto mt-4 max-w-4xl font-head leading-[0.95] ${classeTitulo}`}>{dados.titulo}</h1>
        {dados.cliente && <p className="mt-4 text-lg text-muted">{dados.cliente}</p>}
      </header>
    );
  }

  // Posição de cada item dentro de `visiveis` (o lightbox navega por essa lista).
  const idxDe = new Map(visiveis.map((it, i) => [it.id, i]));

  function renderItem(item: ItemGaleria) {
    const fav = favoritos.has(item.id);
    const ar = item.w && item.h ? item.w / item.h : 1;
    const arCss = item.w && item.h ? `${item.w} / ${item.h}` : undefined;
    const estiloFig: React.CSSProperties =
      layoutPc === "linhas"
        ? { height: "var(--rowh)", flexGrow: ar, flexBasis: `calc(${ar} * var(--rowh))`, marginBottom: 0 }
        : layoutPc === "grade"
        ? { marginBottom: 0 } // célula quadrada do grid (aspect-square abaixo)
        : layoutPc === "cinema"
        ? { aspectRatio: arCss, marginBottom: 0 } // uma coluna; o espaçamento é o gap do container
        : { aspectRatio: arCss, marginBottom: gapPx };
    const i = idxDe.get(item.id) ?? 0;
    return (
      <figure
        key={item.id}
        className={`group relative overflow-hidden rounded-xl bg-panel-2 ${
          layoutPc === "colunas" ? "break-inside-avoid" : ""
        } ${layoutPc === "grade" ? "aspect-square" : ""}`}
        style={estiloFig}
      >
        <button onClick={() => setAberto(i)} aria-label={`Abrir ${item.nome}`} className="block h-full w-full">
          {item.tipo === "video" ? (
            <>
              <video
                src={`${urlMidia(item.ver)}#t=0.1`}
                muted
                playsInline
                preload="metadata"
                className={`w-full object-cover ${layoutPc === "colunas" ? "min-h-[160px]" : "h-full"}`}
              />
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/55 pl-1 text-white">▶</span>
              </span>
            </>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={urlMidia(item.mini)}
              alt={item.nome}
              loading="lazy"
              draggable={false}
              className="h-full w-full select-none object-cover transition duration-300 group-hover:scale-[1.02]"
            />
          )}
          {(marca || marcaLogo) && item.tipo === "image" && (
            <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden p-4">
              {marcaLogo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={marcaLogo}
                  alt=""
                  draggable={false}
                  className="max-h-[55%] max-w-[70%] -rotate-[18deg] select-none object-contain opacity-40"
                />
              ) : (
                <span className="fat -rotate-[18deg] whitespace-nowrap text-[clamp(16px,2.6vw,34px)] text-white/35 mix-blend-overlay">
                  {marca}
                </span>
              )}
            </span>
          )}
        </button>
        <button
          onClick={() => favoritar(item.id)}
          aria-pressed={fav}
          aria-label={fav ? `Tirar ${item.nome} das escolhidas` : `Escolher ${item.nome}`}
          className={`absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full backdrop-blur transition ${
            fav
              ? "bg-white text-[#a0694a]"
              : "bg-black/35 text-white opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
          }`}
        >
          <Coracao cheio={fav} />
        </button>
        {podeBaixar && item.orig && (
          <button
            onClick={() => baixarUm(item)}
            aria-label={`Baixar ${item.nome}`}
            className="absolute bottom-2 right-2 hidden h-10 items-center justify-center rounded-full bg-black/45 px-4 text-[13px] font-medium text-white backdrop-blur md:group-hover:flex"
          >
            Baixar
          </button>
        )}
      </figure>
    );
  }

  const rowhCel = densCel === "grande" ? "[--rowh:300px]" : densCel === "contato" ? "[--rowh:110px]" : "[--rowh:160px]";
  const colsCel = densCel === "grande" ? "columns-1" : densCel === "contato" ? "columns-3" : "columns-2";
  // Nº de colunas escolhido no editor (classes literais p/ o Tailwind incluir no build).
  const COLS_MASONRY: Record<number, string> = { 2: "lg:columns-2", 3: "lg:columns-3", 4: "lg:columns-4" };
  const COLS_GRID: Record<number, string> = { 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" };
  const gridCelBase = densCel === "grande" ? "grid-cols-1" : densCel === "contato" ? "grid-cols-3" : "grid-cols-2";

  function renderGrade(lista: ItemGaleria[]) {
    if (layoutPc === "linhas") {
      return (
        <div className={`flex flex-wrap ${rowhCel} md:[--rowh:260px]`} style={{ gap: gapPx }}>
          {lista.map(renderItem)}
          {/* evita que a última linha estique demais */}
          <span aria-hidden style={{ flexGrow: 10, flexBasis: 0 }} />
        </div>
      );
    }
    // Cinema: uma coluna grande, centralizada, com as fotos no formato original.
    if (layoutPc === "cinema") {
      return (
        <div className="mx-auto flex max-w-4xl flex-col" style={{ gap: gapPx }}>
          {lista.map(renderItem)}
        </div>
      );
    }
    // Grade uniforme: quadrados iguais num grid.
    if (layoutPc === "grade") {
      return (
        <div
          className={`grid ${gridCelBase} sm:grid-cols-3 ${COLS_GRID[gradeCols ?? 3]}`}
          style={{ gap: gapPx }}
        >
          {lista.map(renderItem)}
        </div>
      );
    }
    // Colunas (masonry).
    return (
      <div className={`${colsCel} sm:columns-3 ${COLS_MASONRY[gradeCols ?? 4]}`} style={{ columnGap: gapPx }}>
        {lista.map(renderItem)}
      </div>
    );
  }

  const temPastas = (dados.pastas?.length ?? 0) > 0;
  const emSequencia = exibirPastas === "sequencia" && pasta === null && !soFavoritas && temPastas;
  // Capa por pasta: na visão geral, cada pasta vira um cartão que abre ao clicar.
  const emCapasPastas = exibirPastas === "capa" && pasta === null && !soFavoritas && temPastas;
  // Acordeão: pastas empilhadas, cada uma abre/fecha ao clicar no título.
  const emAcordeao = exibirPastas === "acordeao" && pasta === null && !soFavoritas && temPastas;

  // Pastas (com "Outras fotos" no fim) que têm ao menos 1 item visível.
  function pastasComLista() {
    const semPasta = visiveis.some((i) => i.pasta === null);
    const base: { id: string | null; nome: string }[] = [
      ...(dados.pastas ?? []),
      ...(semPasta ? [{ id: null, nome: "Outras fotos" }] : []),
    ];
    return base
      .map((p) => ({ ...p, lista: visiveis.filter((i) => i.pasta === p.id) }))
      .filter((p) => p.lista.length > 0);
  }

  function renderAcordeao() {
    return (
      <div className="border-y border-line">
        {pastasComLista().map((p) => {
          const chave = p.id ?? "sem-pasta";
          const aberta = acAbertas.has(chave);
          return (
            <div key={chave} className="border-b border-line last:border-b-0">
              <button
                onClick={() => alternarAc(chave)}
                aria-expanded={aberta}
                className="flex w-full items-center justify-between gap-4 py-5 text-left transition hover:opacity-80"
              >
                <span className="font-head text-2xl md:text-3xl">{p.nome}</span>
                <span className="flex shrink-0 items-center gap-3 text-muted">
                  <span className="text-sm">
                    {p.lista.length} {p.lista.length === 1 ? "foto" : "fotos"}
                  </span>
                  <span
                    aria-hidden
                    className={`inline-block text-lg leading-none transition-transform duration-300 ${aberta ? "rotate-180" : ""}`}
                  >
                    ⌄
                  </span>
                </span>
              </button>
              {aberta && <div className="pb-9">{renderGrade(p.lista)}</div>}
            </div>
          );
        })}
      </div>
    );
  }

  // Lista de pastas (com "Outras fotos" no fim quando há fotos soltas) que têm ao menos 1 item.
  function pastasComCapa() {
    const semPasta = itens.some((i) => i.pasta === null);
    const base: { id: string | null; nome: string }[] = [
      ...(dados.pastas ?? []),
      ...(semPasta ? [{ id: null, nome: "Outras fotos" }] : []),
    ];
    return base
      .map((p) => {
        const lista = itens.filter((i) => i.pasta === p.id);
        return { ...p, capa: lista[0] ?? null, qtd: lista.length };
      })
      .filter((p) => p.qtd > 0);
  }

  function renderCapasPastas() {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" style={{ gap: gapPx }}>
        {pastasComCapa().map((p) => (
          <button
            key={p.id ?? "sem-pasta"}
            onClick={() => setPasta(p.id)}
            className="group relative block overflow-hidden rounded-xl bg-panel-2 text-left"
          >
            <div className="aspect-[4/3] w-full overflow-hidden">
              {p.capa && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={urlMidia(p.capa.mini)}
                  alt={p.nome}
                  loading="lazy"
                  draggable={false}
                  className="h-full w-full select-none object-cover transition duration-500 group-hover:scale-[1.04]"
                />
              )}
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 text-white">
              <div className="font-head text-xl leading-tight md:text-2xl">{p.nome}</div>
              <div className="mt-1 text-xs text-white/85">
                {p.qtd} {p.qtd === 1 ? "foto" : "fotos"}
              </div>
            </div>
          </button>
        ))}
      </div>
    );
  }

  return (
    <main
      className="min-h-screen bg-bg text-ink"
      style={estiloRaiz}
      onContextMenu={(e) => {
        if (!podeBaixar && (e.target as HTMLElement).tagName === "IMG") e.preventDefault();
      }}
    >
      {dados.dono && (
        <div className="flex flex-wrap items-center justify-center gap-x-3 bg-ink px-4 py-2 text-center text-[13px] text-bg">
          <span>
            Você está vendo como o cliente vê.
            {!dados.publicada && " Esta galeria ainda não foi publicada: só você consegue abrir."}
          </span>
          <Link href="/app" className="underline">
            Voltar ao painel
          </Link>
        </div>
      )}

      {fonteSel.link && (
        // eslint-disable-next-line @next/next/no-page-custom-font
        <link rel="stylesheet" href={fonteSel.link} precedence="high" />
      )}

      {/* ---------- Capa ---------- */}
      <div className="hidden md:block">{renderCapa(capa)}</div>
      <div className="md:hidden">{renderCapa(capaCel)}</div>

      {(dados.mensagem || dados.expira_em || venda) && (
        <section className="mx-auto max-w-2xl px-6 pt-10 text-center">
          {dados.mensagem && <p className="whitespace-pre-line text-lg leading-relaxed">{dados.mensagem}</p>}
          {venda && dados.preco ? (
            <p className="mt-4 text-muted">
              Escolha as fotos que quer comprar. Cada foto sai por {reais(dados.preco)} e o pagamento é por Pix.
            </p>
          ) : null}
          {dados.tipo === "selecao" && (
            <p className="mt-4 text-muted">
              Marque suas favoritas
              {dados.limite ? ` (até ${dados.limite})` : ""} e toque em “Enviar seleção” quando terminar.
            </p>
          )}
          {dados.expira_em && (
            <p className="mt-3 text-sm text-muted">Disponível até {dataCurta(dados.expira_em)}.</p>
          )}
        </section>
      )}

      {/* ---------- Barra de ações ---------- */}
      <div className="sticky top-0 z-20 mt-10 border-y border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 md:px-8">
          <nav aria-label="Pastas" className="-mx-1 flex max-w-full gap-1 overflow-x-auto no-scrollbar">
            {[{ id: null as string | null, nome: "Todas" }, ...(dados.pastas ?? [])].map((p) => {
              const on = pasta === p.id && !soFavoritas;
              return (
                <button
                  key={p.id ?? "todas"}
                  onClick={() => {
                    setPasta(p.id);
                    setSoFavoritas(false);
                  }}
                  aria-pressed={on}
                  className={`whitespace-nowrap rounded-full px-4 py-2 text-sm transition ${
                    on ? "bg-ink text-bg" : "text-muted hover:text-ink"
                  }`}
                >
                  {p.nome}
                </button>
              );
            })}
            <button
              onClick={() => setSoFavoritas((v) => !v)}
              aria-pressed={soFavoritas}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm transition ${
                soFavoritas ? "bg-ink text-bg" : "text-muted hover:text-ink"
              }`}
            >
              {venda ? "Escolhidas" : "Favoritas"} · {total}
            </button>
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            {podeBaixar && itens.length > 0 && (
              <>
                <div
                  className="flex items-center rounded-full border border-line p-0.5 text-xs"
                  role="group"
                  aria-label="Qualidade do download"
                >
                  <button
                    type="button"
                    onClick={() => setQualidade("alta")}
                    aria-pressed={qualidade === "alta"}
                    title="Arquivo original, em alta resolução"
                    className={`rounded-full px-3 py-1.5 transition ${qualidade === "alta" ? "bg-ink text-bg" : "text-muted hover:text-ink"}`}
                  >
                    Alta
                  </button>
                  <button
                    type="button"
                    onClick={() => setQualidade("web")}
                    aria-pressed={qualidade === "web"}
                    title="Versão menor, boa para redes sociais"
                    className={`rounded-full px-3 py-1.5 transition ${qualidade === "web" ? "bg-ink text-bg" : "text-muted hover:text-ink"}`}
                  >
                    Web
                  </button>
                </div>
                <button
                  className="botao claro"
                  disabled={!!baixando}
                  onClick={() => baixarVarios(visiveis, dados.titulo)}
                >
                  {soFavoritas ? "Baixar favoritas" : "Baixar tudo"}
                </button>
              </>
            )}
            {itens.some((i) => i.tipo === "image") && (
              <button className="botao claro" onClick={() => setApresentar(true)}>
                Apresentação
              </button>
            )}
            {mostrarCompartilhar && (
              <button className="botao claro" onClick={compartilhar}>
                Compartilhar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ---------- Grade ---------- */}
      <section className="mx-auto max-w-[1500px] px-3 py-6 md:px-8 md:py-8">
        {visiveis.length === 0 ? (
          <p className="py-24 text-center text-muted">
            {itens.length === 0
              ? "Ainda não há fotos nesta galeria."
              : soFavoritas
                ? "Você ainda não marcou nenhuma. Toque no coração das fotos de que mais gostar."
                : "Esta pasta está vazia."}
          </p>
        ) : emCapasPastas ? (
          renderCapasPastas()
        ) : emAcordeao ? (
          renderAcordeao()
        ) : emSequencia ? (
          <div className="space-y-12">
            {[...(dados.pastas ?? []), { id: null as string | null, nome: "Outras fotos" }].map((p) => {
              const lista = visiveis.filter((i) => i.pasta === p.id);
              if (!lista.length) return null;
              return (
                <div key={p.id ?? "sem-pasta"}>
                  <h3 className="mb-4 font-head text-2xl">{p.nome}</h3>
                  {renderGrade(lista)}
                </div>
              );
            })}
          </div>
        ) : (
          <>
            {/* Em "Capa por pasta", dentro de uma pasta, um atalho para voltar aos cartões. */}
            {exibirPastas === "capa" && pasta !== null && !soFavoritas && (
              <button
                onClick={() => setPasta(null)}
                className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted transition hover:text-ink"
              >
                <span aria-hidden>←</span> Todas as pastas
              </button>
            )}
            {renderGrade(visiveis)}
          </>
        )}
      </section>

      {dados.avaliacoes && !dados.dono && itens.length > 0 && (
        <div id="avaliar" className="scroll-mt-4">
          <Avaliar
            slug={slug}
            senha={senha}
            estudio={dados.estudio}
            nomeInicial={quem.nome}
            mensagem={dados.estilo?.avaliacao_msg ?? null}
          />
        </div>
      )}

      <footer className="border-t border-line px-6 py-12 text-center">
        {mostrarCartao && (
          <>
        <a href={`/${dados.estudio_slug}`} className="fat text-4xl">
          {dados.estudio}
        </a>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {dados.whatsapp && (
            <a
              className="botao"
              target="_blank"
              rel="noreferrer"
              href={linkWhats(dados.whatsapp, `Olá! Estou vendo a galeria "${dados.titulo}".`)}
            >
              Falar no WhatsApp
            </a>
          )}
          {dados.instagram && (
            <a
              className="botao claro"
              target="_blank"
              rel="noreferrer"
              href={`https://instagram.com/${dados.instagram.replace(/^@|^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/$/, "")}`}
            >
              Instagram
            </a>
          )}
        </div>
          </>
        )}
        <p className="mt-8 text-xs text-faint">Galeria feita com {MARCA}</p>
      </footer>

      {/* ---------- Barra de seleção / compra ---------- */}
      {total > 0 && (dados.tipo === "selecao" || venda) && !dados.dono && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-3">
          <div className="flex w-full max-w-xl items-center justify-between gap-3 rounded-full bg-ink py-2 pl-6 pr-2 text-bg shadow-lg">
            <span className="min-w-0 truncate text-sm">
              {venda
                ? `${total} ${total === 1 ? "foto" : "fotos"} · ${reais(total * (dados.preco ?? 0))}`
                : `${total}${dados.limite ? ` de ${dados.limite}` : ""} ${total === 1 ? "favorita" : "favoritas"}${
                    enviadaEm ? " · enviada" : ""
                  }`}
            </span>
            <button
              onClick={() => setJanela(venda ? "comprar" : "enviar")}
              className="rounded-full bg-bg px-5 py-2.5 text-sm font-medium text-ink"
            >
              {venda ? "Comprar" : enviadaEm ? "Enviar de novo" : "Enviar seleção"}
            </button>
          </div>
        </div>
      )}

      {/* ---------- Janela: quem é você / enviar / comprar ---------- */}
      {janela && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-janela"
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 p-3 sm:items-center"
        >
          <form
            className="quadro w-full max-w-md text-ink"
            style={estiloRaiz}
            onSubmit={async (e) => {
              e.preventDefault();
              if (janela === "identificar") {
                setEnviando(true);
                const ok = await identificar();
                setEnviando(false);
                if (ok) setJanela(null);
                else avisar("Não deu para salvar. Tente de novo.");
              } else if (janela === "enviar") enviarSelecao();
              else comprar();
            }}
          >
            <h2 id="titulo-janela" className="font-head text-3xl">
              {janela === "identificar" ? "Antes de ver," : janela === "enviar" ? "Enviar" : "Fechar"}{" "}
              <span className="fat">
                {janela === "identificar" ? "quem é você?" : janela === "enviar" ? "seleção." : "pedido."}
              </span>
            </h2>
            <p className="mt-2 text-sm text-muted">
              {janela === "identificar"
                ? `${dados.estudio} pede seu nome para liberar a galeria.`
                : janela === "enviar"
                  ? `${dados.estudio} vai receber suas ${total} favoritas com o seu nome.`
                  : `${total} ${total === 1 ? "foto" : "fotos"} · ${reais(total * (dados.preco ?? 0))}. Na próxima tela aparece o Pix para pagar.`}
            </p>
            <div className="mt-5 flex flex-col gap-3">
              <div>
                <label className="rotulo" htmlFor="q-nome">
                  Seu nome
                </label>
                <input
                  id="q-nome"
                  required
                  autoFocus
                  className="campo"
                  value={quem.nome}
                  autoComplete="name"
                  onChange={(e) => setQuem({ ...quem, nome: e.target.value })}
                />
              </div>
              <div>
                <label className="rotulo" htmlFor="q-email">
                  E-mail
                </label>
                <input
                  id="q-email"
                  type="email"
                  required={janela === "identificar" && !!dados.pedir_email}
                  className="campo"
                  value={quem.email}
                  autoComplete="email"
                  onChange={(e) => setQuem({ ...quem, email: e.target.value })}
                />
              </div>
              <div>
                <label className="rotulo" htmlFor="q-whats">
                  WhatsApp{pedirTel ? "" : " (opcional)"}
                </label>
                <input
                  id="q-whats"
                  type="tel"
                  required={pedirTel && janela === "identificar"}
                  className="campo"
                  value={quem.whatsapp}
                  autoComplete="tel"
                  onChange={(e) => setQuem({ ...quem, whatsapp: e.target.value })}
                />
              </div>
              {pedirInfos && (
                <div>
                  <label className="rotulo" htmlFor="q-infos">
                    Informações adicionais
                  </label>
                  <textarea
                    id="q-infos"
                    className="campo"
                    rows={3}
                    maxLength={500}
                    value={quem.infos}
                    onChange={(e) => setQuem({ ...quem, infos: e.target.value })}
                  />
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              {janela !== "identificar" && (
                <button type="button" className="botao claro" onClick={() => setJanela(null)}>
                  Voltar
                </button>
              )}
              <button className="botao" disabled={enviando}>
                {enviando
                  ? "Enviando…"
                  : janela === "identificar"
                    ? "Ver galeria"
                    : janela === "enviar"
                      ? "Enviar seleção"
                      : "Ir para o pagamento"}
              </button>
            </div>
          </form>
        </div>
      )}

      {(aviso || baixando) && (
        <div
          role="status"
          className="fixed left-1/2 top-4 z-[60] -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-sm text-bg shadow-lg"
        >
          {baixando ?? aviso}
        </div>
      )}

      {aberto !== null && visiveis[aberto] && (
        <Lightbox
          itens={visiveis}
          indice={aberto}
          aoMudar={setAberto}
          aoFechar={() => setAberto(null)}
          favoritos={favoritos}
          aoFavoritar={favoritar}
          podeBaixar={podeBaixar}
          aoBaixar={baixarUm}
          marca={marca}
          marcaLogo={marcaLogo}
          rotuloFavorita={rotulos}
          comentarios={recados}
          aoComentar={comentar}
          permitirComentario={comentariosAtivos}
        />
      )}

      {apresentar && (
        <Slideshow
          itens={visiveis.length ? visiveis : itens}
          aoFechar={() => setApresentar(false)}
          musica={dados.musica}
        />
      )}
    </main>
  );
}

// Avaliação que o cliente deixa no fim da galeria.
function Avaliar({
  slug,
  senha,
  estudio,
  nomeInicial,
  mensagem,
}: {
  slug: string;
  senha: string | null;
  estudio: string;
  nomeInicial: string;
  mensagem: string | null;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [nota, setNota] = useState(0);
  const [nome, setNome] = useState("");
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState<"" | "enviando" | "ok" | "erro">("");

  useEffect(() => {
    if (nomeInicial) setNome((n) => n || nomeInicial);
  }, [nomeInicial]);

  if (estado === "ok") {
    return (
      <section className="mx-auto max-w-xl px-6 py-14 text-center">
        <h2 className="font-head text-3xl">
          Obrigado pela <span className="fat">avaliação.</span>
        </h2>
        <p className="mt-2 text-muted">{estudio} já recebeu.</p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-xl px-6 py-14">
      <h2 className="text-center font-head text-3xl md:text-4xl">
        Gostou do <span className="fat">resultado?</span>
      </h2>
      <p className="mt-2 text-center text-muted">
        {mensagem?.trim() ? mensagem : `Deixe uma avaliação para ${estudio}.`}
      </p>
      <form
        className="mt-6 flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!nota) return;
          setEstado("enviando");
          const { data } = await supabase.rpc("galeria_avaliar", {
            p_slug: slug,
            p_senha: senha,
            p_nome: nome,
            p_nota: nota,
            p_texto: texto,
          });
          setEstado(data ? "ok" : "erro");
        }}
      >
        <div role="radiogroup" aria-label="Nota de 1 a 5" className="flex justify-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={nota === n}
              aria-label={`${n} ${n === 1 ? "estrela" : "estrelas"}`}
              onClick={() => setNota(n)}
              className={`text-4xl leading-none transition ${n <= nota ? "text-accent" : "text-line"}`}
            >
              ★
            </button>
          ))}
        </div>
        <input
          className="campo"
          placeholder="Seu nome"
          aria-label="Seu nome"
          value={nome}
          required
          onChange={(e) => setNome(e.target.value)}
        />
        <textarea
          className="campo"
          placeholder="Conte como foi (opcional)"
          aria-label="Sua avaliação"
          value={texto}
          maxLength={1000}
          onChange={(e) => setTexto(e.target.value)}
        />
        {estado === "erro" && (
          <p role="alert" className="text-sm text-red-700">
            Não deu para enviar. Tente de novo.
          </p>
        )}
        <button className="botao self-center" disabled={!nota || estado === "enviando"}>
          {estado === "enviando" ? "Enviando…" : "Enviar avaliação"}
        </button>
      </form>
    </section>
  );
}
