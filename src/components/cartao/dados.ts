// Forma dos dados do cartão de visita e limpeza do que vem do banco.

export type LinkExtra = { titulo: string; url: string };

export type CartaoExtra = {
  cargo: string;
  telefone: string;
  links: LinkExtra[];
  mostrar: { site: boolean; portfolio: boolean; loja: boolean; avaliacoes: boolean };
};

export type DadosCartao = {
  nome: string;
  slug: string;
  logo: string | null;
  bio: string | null;
  cidade: string | null;
  email: string | null;
  whatsapp: string | null;
  instagram: string | null;
  facebook: string | null;
  youtube: string | null;
  tiktok: string | null;
  extra: CartaoExtra;
};

// Só aceita endereços que começam com http:// ou https://
export function urlSegura(url: string | null | undefined): string {
  const u = (url ?? "").trim();
  if (!/^https?:\/\//i.test(u)) return "";
  try {
    const p = new URL(u);
    return p.protocol === "http:" || p.protocol === "https:" ? p.toString() : "";
  } catch {
    return "";
  }
}

// Aceita "usuario", "@usuario" ou o endereço completo e devolve o endereço do perfil.
export function urlRede(rede: "instagram" | "facebook" | "youtube" | "tiktok", valor: string | null | undefined): string {
  const v = (valor ?? "").trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return urlSegura(v);
  if (/^[a-z]+:/i.test(v)) return "";
  if (/^(www\.)?(instagram|facebook|fb|youtube|youtu|tiktok)\.[a-z.]+\//i.test(v)) return urlSegura(`https://${v}`);
  const usuario = encodeURIComponent(v.replace(/^@/, "").replace(/\s+/g, ""));
  if (!usuario) return "";
  if (rede === "instagram") return `https://instagram.com/${usuario}`;
  if (rede === "facebook") return `https://facebook.com/${usuario}`;
  if (rede === "youtube") return `https://youtube.com/@${usuario}`;
  return `https://tiktok.com/@${usuario}`;
}

export function lerCartao(bruto: unknown): CartaoExtra {
  const c = (bruto && typeof bruto === "object" ? bruto : {}) as Record<string, unknown>;
  const m = (c.mostrar && typeof c.mostrar === "object" ? c.mostrar : {}) as Record<string, unknown>;
  const links = Array.isArray(c.links)
    ? c.links
        .map((l) => {
          const o = (l && typeof l === "object" ? l : {}) as Record<string, unknown>;
          return { titulo: typeof o.titulo === "string" ? o.titulo : "", url: typeof o.url === "string" ? o.url : "" };
        })
        .slice(0, 20)
    : [];
  return {
    cargo: typeof c.cargo === "string" ? c.cargo : "",
    telefone: typeof c.telefone === "string" ? c.telefone : "",
    links,
    mostrar: {
      site: m.site !== false,
      portfolio: m.portfolio === true,
      loja: m.loja === true,
      avaliacoes: m.avaliacoes === true,
    },
  };
}
