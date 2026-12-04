import type { CSSProperties } from "react";

// Paletas do site público. As variáveis são as mesmas do painel, então as
// classes prontas (.botao, .campo, .quadro, bg-bg, text-ink…) seguem o tema.
export type Paleta = {
  bg: string;
  panel: string;
  panel2: string;
  line: string;
  ink: string;
  muted: string;
  faint: string;
  accent: string;
  accentSoft: string;
};

export const TEMAS: Record<string, { nome: string; paleta: Paleta }> = {
  claro: {
    nome: "Claro",
    paleta: { bg: "#faf8f3", panel: "#ffffff", panel2: "#f1eee7", line: "#e4ded3", ink: "#1b1815", muted: "#7c756c", faint: "#a9a297", accent: "#a0694a", accentSoft: "#f3e6dc" },
  },
  escuro: {
    nome: "Escuro",
    paleta: { bg: "#141210", panel: "#1e1b17", panel2: "#26231e", line: "#353029", ink: "#f3efe7", muted: "#b2aa9c", faint: "#7c766b", accent: "#cfa184", accentSoft: "#30261f" },
  },
  areia: {
    nome: "Areia",
    paleta: { bg: "#efe7da", panel: "#f8f3ea", panel2: "#e5dbcb", line: "#d6cab6", ink: "#2a231c", muted: "#766b5d", faint: "#a39786", accent: "#8a5a3c", accentSoft: "#e2d0be" },
  },
  branco: {
    nome: "Branco",
    paleta: { bg: "#ffffff", panel: "#ffffff", panel2: "#f4f4f2", line: "#e6e6e3", ink: "#111111", muted: "#6b6b6b", faint: "#a3a3a3", accent: "#3d3d3d", accentSoft: "#efefec" },
  },
};

export const FONTES: Record<string, string> = {
  moderna: "Moderna",
  classica: "Clássica",
  mono: "Mono",
};

export function corValida(cor: string | null | undefined): string | null {
  const c = (cor ?? "").trim();
  return /^#[0-9a-f]{6}$/i.test(c) ? c : null;
}

export function paletaDoTema(tema: string | null | undefined): Paleta {
  return (TEMAS[tema ?? ""] ?? TEMAS.claro).paleta;
}

export function nomeDoTema(tema: string | null | undefined): string {
  return TEMAS[tema ?? ""] ? (tema as string) : "claro";
}

export function nomeDaFonte(fonte: string | null | undefined): string {
  return FONTES[fonte ?? ""] ? (fonte as string) : "moderna";
}

// Variáveis CSS para pôr no style do contêiner .sitio.
export function estiloDoTema(tema: string | null | undefined, cor: string | null | undefined): CSSProperties {
  const p = paletaDoTema(tema);
  const destaque = corValida(cor);
  return {
    "--bg": p.bg,
    "--panel": p.panel,
    "--panel-2": p.panel2,
    "--line": p.line,
    "--ink": p.ink,
    "--muted": p.muted,
    "--faint": p.faint,
    "--accent": destaque ?? p.accent,
    "--accent-soft": destaque ? `color-mix(in srgb, ${destaque} 16%, ${p.bg})` : p.accentSoft,
    "--warm": destaque ?? p.accent,
    colorScheme: nomeDoTema(tema) === "escuro" ? "dark" : "light",
  } as CSSProperties;
}

const MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace';

// Regras próprias do site: fundo, fontes dos títulos e algumas peças.
export const SITIO_CSS = `
.sitio{background:var(--bg);color:var(--ink);font-family:var(--font-site),system-ui,sans-serif}
.sitio a:not(.pilula):not(.botao){color:inherit}
.sitio[data-fonte="classica"] :is(h1,h2,h3,.font-head){font-family:var(--font-display),Georgia,serif;font-style:normal;font-weight:500;letter-spacing:-0.03em;font-variation-settings:"SOFT" 0,"WONK" 0,"opsz" 144}
.sitio[data-fonte="classica"] .fat{font-style:italic;font-weight:900;font-variation-settings:"SOFT" 100,"WONK" 0,"opsz" 144;letter-spacing:-0.02em}
.sitio[data-fonte="mono"] :is(h1,h2,h3,.font-head){font-family:${MONO};font-style:normal;font-weight:500;letter-spacing:-0.05em}
.sitio[data-fonte="mono"] .fat{font-family:${MONO};font-style:normal;font-weight:700;letter-spacing:-0.06em;font-variation-settings:normal}
.sitio .pilula.branca{background:#fff;color:#141210}
.sitio .pilula.branca>i{background:#141210;color:#fff}
.sitio .cartao-foto{position:relative;display:block;overflow:hidden;border-radius:24px;background:var(--panel-2)}
.sitio .cartao-foto>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .5s}
.sitio a.cartao-foto:hover>img{transform:scale(1.03)}
.sitio .sub{border-bottom:1.5px solid currentColor;padding-bottom:2px}
`;
