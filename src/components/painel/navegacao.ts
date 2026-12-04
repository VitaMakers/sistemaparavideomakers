// Agrupa as seções do painel em poucos grupos no topo, com sub-abas dentro de
// cada grupo. Reduz a barra principal de nove itens para quatro.

export type SubItem = { href: string; label: string };
export type Grupo = {
  chave: string;
  label: string;
  href: string;
  rotas: string[];
  subs: SubItem[];
};

export const GRUPOS: Grupo[] = [
  {
    chave: "inicio",
    label: "Dashboard",
    href: "/app",
    rotas: ["/app"],
    subs: [],
  },
  {
    chave: "galerias",
    label: "Galerias",
    href: "/app/galerias",
    rotas: ["/app/galerias", "/app/projeto", "/app/analises", "/app/lixeira"],
    subs: [
      { href: "/app/galerias", label: "Galerias" },
      { href: "/app/analises", label: "Análises" },
      { href: "/app/lixeira", label: "Lixeira" },
    ],
  },
  {
    chave: "site",
    label: "Site",
    href: "/app/site",
    rotas: ["/app/site", "/app/historias", "/app/cartao", "/app/avaliacoes", "/app/loja"],
    subs: [
      { href: "/app/site", label: "Site" },
      { href: "/app/historias", label: "Histórias" },
      { href: "/app/cartao", label: "Cartão" },
      { href: "/app/avaliacoes", label: "Avaliações" },
      { href: "/app/loja", label: "Loja" },
    ],
  },
  {
    chave: "agenda",
    label: "Agenda",
    href: "/app/agenda",
    rotas: ["/app/agenda"],
    subs: [],
  },
  {
    chave: "financeiro",
    label: "Financeiro",
    href: "/app/financeiro",
    rotas: ["/app/financeiro"],
    subs: [
      { href: "/app/financeiro", label: "Visão geral" },
      { href: "/app/financeiro/pipeline", label: "Pipeline" },
      { href: "/app/financeiro/receber", label: "A Receber" },
      { href: "/app/financeiro/pagar", label: "A Pagar" },
    ],
  },
  {
    chave: "ajustes",
    label: "Ajustes",
    href: "/app/ajustes",
    rotas: ["/app/ajustes", "/app/ajuda"],
    subs: [],
  },
];

function casa(pathname: string, rota: string) {
  if (rota === "/app") return pathname === "/app";
  return pathname === rota || pathname.startsWith(rota + "/");
}

// Grupo da rota atual: o de rota mais específica que casa com o caminho.
export function grupoAtivo(pathname: string): Grupo | null {
  let achado: Grupo | null = null;
  let melhor = -1;
  for (const g of GRUPOS) {
    for (const r of g.rotas) {
      if (casa(pathname, r) && r.length > melhor) {
        melhor = r.length;
        achado = g;
      }
    }
  }
  return achado;
}

export function subAtivo(pathname: string, href: string) {
  return casa(pathname, href);
}
