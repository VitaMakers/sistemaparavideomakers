import { linkWhats } from "@/lib/formato";

// Os blocos que formam uma página do site. Ficam gravados em site_pages.blocos.
export type Bloco =
  | { id: string; tipo: "capa"; titulo: string; subtitulo: string; imagem: string | null; botao_texto: string; botao_link: string }
  | { id: string; tipo: "texto"; titulo: string; texto: string }
  | { id: string; tipo: "imagem"; imagem: string | null; legenda: string }
  | { id: string; tipo: "fotos"; imagens: string[] }
  | { id: string; tipo: "portfolio"; titulo: string }
  | { id: string; tipo: "video"; url: string }
  | { id: string; tipo: "botao"; texto: string; link: string }
  | { id: string; tipo: "depoimentos"; titulo: string }
  | { id: string; tipo: "contato"; titulo: string; texto: string }
  | { id: string; tipo: "blog"; titulo: string }
  | { id: string; tipo: "loja"; titulo: string }
  | { id: string; tipo: "divisor" }
  | { id: string; tipo: "espaco"; tamanho: "p" | "m" | "g" };

export type TipoDeBloco = Bloco["tipo"];

export const TIPOS_DE_BLOCO: { tipo: TipoDeBloco; nome: string; ajuda: string }[] = [
  { tipo: "capa", nome: "Capa", ajuda: "Título grande, com imagem de fundo e botão" },
  { tipo: "texto", nome: "Texto", ajuda: "Título e parágrafos" },
  { tipo: "imagem", nome: "Imagem", ajuda: "Uma imagem com legenda" },
  { tipo: "fotos", nome: "Grade de fotos", ajuda: "Várias imagens enviadas por você" },
  { tipo: "portfolio", nome: "Portfólio", ajuda: "Suas galerias marcadas para o portfólio" },
  { tipo: "video", nome: "Vídeo", ajuda: "Um vídeo do YouTube ou do Vimeo" },
  { tipo: "botao", nome: "Botão", ajuda: "Um botão que leva para outro lugar" },
  { tipo: "depoimentos", nome: "Depoimentos", ajuda: "Avaliações que você aprovou" },
  { tipo: "contato", nome: "Contato", ajuda: "Formulário de mensagem e WhatsApp" },
  { tipo: "blog", nome: "Blog", ajuda: "Os últimos posts publicados" },
  { tipo: "loja", nome: "Loja", ajuda: "Produtos à venda" },
  { tipo: "divisor", nome: "Linha", ajuda: "Uma linha fina separando as partes" },
  { tipo: "espaco", nome: "Espaço", ajuda: "Um respiro entre os blocos" },
];

export function nomeDoBloco(tipo: TipoDeBloco): string {
  return TIPOS_DE_BLOCO.find((t) => t.tipo === tipo)?.nome ?? tipo;
}

function novoId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

export function novoBloco(tipo: TipoDeBloco): Bloco {
  const id = novoId();
  switch (tipo) {
    case "capa": return { id, tipo, titulo: "", subtitulo: "", imagem: null, botao_texto: "", botao_link: "contato" };
    case "texto": return { id, tipo, titulo: "", texto: "" };
    case "imagem": return { id, tipo, imagem: null, legenda: "" };
    case "fotos": return { id, tipo, imagens: [] };
    case "portfolio": return { id, tipo, titulo: "Portfólio" };
    case "video": return { id, tipo, url: "" };
    case "botao": return { id, tipo, texto: "", link: "contato" };
    case "depoimentos": return { id, tipo, titulo: "Depoimentos" };
    case "contato": return { id, tipo, titulo: "Contato", texto: "" };
    case "blog": return { id, tipo, titulo: "Blog" };
    case "loja": return { id, tipo, titulo: "Loja" };
    case "divisor": return { id, tipo };
    case "espaco": return { id, tipo, tamanho: "m" };
  }
}

// Página inicial já montada: capa + portfólio + depoimentos + contato.
export function blocosDaInicial(nomeEstudio: string, bio: string | null): Bloco[] {
  const capa = novoBloco("capa");
  if (capa.tipo === "capa") {
    capa.titulo = nomeEstudio;
    capa.subtitulo = bio ?? "";
    capa.botao_texto = "Entrar em contato";
    capa.botao_link = "contato";
  }
  return [capa, novoBloco("portfolio"), novoBloco("depoimentos"), novoBloco("contato")];
}

const txt = (v: unknown, max = 4000): string => (typeof v === "string" ? v.slice(0, max) : "");
const chave = (v: unknown): string | null =>
  typeof v === "string" && /^[\w\-./]+$/.test(v) && !v.includes("..") ? v : null;

// Lê o que veio do banco e devolve só blocos bem formados.
export function lerBlocos(bruto: unknown): Bloco[] {
  if (!Array.isArray(bruto)) return [];
  const saida: Bloco[] = [];
  for (const item of bruto) {
    if (!item || typeof item !== "object") continue;
    const b = item as Record<string, unknown>;
    const id = txt(b.id, 80) || novoId();
    switch (b.tipo) {
      case "capa":
        saida.push({ id, tipo: "capa", titulo: txt(b.titulo, 200), subtitulo: txt(b.subtitulo, 600), imagem: chave(b.imagem), botao_texto: txt(b.botao_texto, 60), botao_link: txt(b.botao_link, 500) });
        break;
      case "texto":
        saida.push({ id, tipo: "texto", titulo: txt(b.titulo, 200), texto: txt(b.texto, 20000) });
        break;
      case "imagem":
        saida.push({ id, tipo: "imagem", imagem: chave(b.imagem), legenda: txt(b.legenda, 300) });
        break;
      case "fotos":
        saida.push({ id, tipo: "fotos", imagens: (Array.isArray(b.imagens) ? b.imagens : []).map(chave).filter((c): c is string => !!c).slice(0, 60) });
        break;
      case "video":
        saida.push({ id, tipo: "video", url: txt(b.url, 500) });
        break;
      case "botao":
        saida.push({ id, tipo: "botao", texto: txt(b.texto, 60), link: txt(b.link, 500) });
        break;
      case "contato":
        saida.push({ id, tipo: "contato", titulo: txt(b.titulo, 200), texto: txt(b.texto, 1000) });
        break;
      case "portfolio":
      case "depoimentos":
      case "blog":
      case "loja":
        saida.push({ id, tipo: b.tipo, titulo: txt(b.titulo, 200) });
        break;
      case "divisor":
        saida.push({ id, tipo: "divisor" });
        break;
      case "espaco":
        saida.push({ id, tipo: "espaco", tamanho: b.tamanho === "p" || b.tamanho === "g" ? b.tamanho : "m" });
        break;
    }
  }
  return saida;
}

// Destinos prontos para botões (o dono escolhe numa lista, sem digitar endereço).
export const DESTINOS: { valor: string; nome: string }[] = [
  { valor: "contato", nome: "Página de contato" },
  { valor: "portfolio", nome: "Portfólio" },
  { valor: "blog", nome: "Blog" },
  { valor: "loja", nome: "Loja" },
  { valor: "whatsapp", nome: "WhatsApp do estúdio" },
  { valor: "inicio", nome: "Página inicial" },
];

// Transforma o destino escolhido num endereço seguro. Devolve null se não servir.
export function resolverLink(
  link: string,
  estudio: { slug: string; nome: string; whatsapp: string | null },
  base = `/${estudio.slug}`,
): { href: string; externo: boolean } | null {
  const l = link.trim();
  if (!l) return null;
  if (l === "inicio") return { href: base || "/", externo: false };
  if (l === "contato" || l === "portfolio" || l === "blog" || l === "loja") return { href: `${base}/${l}`, externo: false };
  if (l === "whatsapp") {
    if (!estudio.whatsapp) return { href: `${base}/contato`, externo: false };
    return { href: linkWhats(estudio.whatsapp, `Olá! Vi o site de ${estudio.nome} e quero conversar.`), externo: true };
  }
  if (l.startsWith("p:")) return { href: `${base}/p/${encodeURIComponent(l.slice(2))}`, externo: false };
  if (/^https?:\/\//i.test(l)) return { href: l, externo: true };
  if (/^(mailto:|tel:)/i.test(l)) return { href: l, externo: false };
  // endereço digitado sem o começo, como "meusite.com.br/pagina"
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(l)) return { href: `https://${l}`, externo: true };
  return null;
}

// Link do YouTube ou do Vimeo -> endereço para incorporar. Outros domínios não entram.
export function embedDeVideo(url: string): string | null {
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, "").toLowerCase();
  const idYt = (id: string | null | undefined) => (id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null);
  if (host === "youtu.be") return idYt(u.pathname.split("/")[1]);
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") return idYt(u.searchParams.get("v"));
    const m = u.pathname.match(/^\/(shorts|embed|live)\/([\w-]+)/);
    return m ? idYt(m[2]) : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = u.pathname.match(/(\d{6,12})/);
    return m ? `https://player.vimeo.com/video/${m[1]}` : null;
  }
  return null;
}

// Texto simples -> parágrafos (linhas em branco separam; quebra simples vira nova linha).
export function paragrafos(texto: string): string[] {
  return texto.replace(/\r/g, "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
}
