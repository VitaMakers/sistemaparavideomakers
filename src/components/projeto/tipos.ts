import { urlMidia } from "@/lib/midia";

export type Midia = {
  id: string;
  project_id: string;
  nome_arquivo: string;
  tipo: "image" | "video";
  chave_original: string;
  chave_preview: string | null;
  chave_thumb: string | null;
  pasta_id: string | null;
  tamanho_bytes: number;
  excluido_em: string | null;
};

export type Pasta = { id: string; nome: string };

export type FonteGaleria =
  | "elegante"
  | "universal"
  | "moderna"
  | "classica"
  | "decorativa"
  | "leve";

export type Estilo = {
  capa?: "cheia" | "lado" | "classica" | "simples";
  capa_cel?: "cheia" | "classica" | "simples";
  // Mídia da capa: foto (padrão) ou um vídeo da própria galeria.
  capa_tipo?: "imagem" | "video";
  capa_video_id?: string | null;
  // Layout das fotos no computador:
  // colunas (masonry) · linhas (justificado) · grade (quadrados iguais) · cinema (uma coluna grande).
  grade?: "colunas" | "linhas" | "grade" | "cinema";
  // Número de colunas no computador (vale para Colunas e Grade).
  grade_cols?: 2 | 3 | 4;
  // Densidade no celular: pequeno (2 colunas), grande (1 coluna) ou contato (3 colunas).
  grade_cel?: "pequeno" | "grande" | "contato";
  // Como as pastas aparecem: individual (uma por vez), em sequência (uma após a outra),
  // capa (cada pasta vira um cartão com foto) ou acordeão (seções que abrem/fecham).
  exibir_pastas?: "individual" | "sequencia" | "capa" | "acordeao";
  fundo?: "claro" | "escuro";
  fonte?: FonteGaleria;
  titulo_tam?: "pequeno" | "medio" | "grande";
  // Posição do título sobre a capa "cheia": centro ou lateral (embaixo à esquerda).
  titulo_pos?: "centro" | "lateral";
  // O que aparece em cima do título na capa: nome do estúdio, a data do ensaio ou nada.
  capa_topo?: "estudio" | "data" | "nada";
  espacamento?: "pequeno" | "medio" | "grande";
  // Ajustes extras guardados no mesmo JSON (sem precisar de colunas novas).
  mostrar_compartilhar?: boolean;
  mostrar_cartao?: boolean;
  mostrar_nome_capa?: boolean;
  nome_favoritos?: string | null;
  data_ensaio?: string | null;
  email_cliente?: string | null;
  comentarios?: boolean;
  pedir_telefone?: boolean;
  pedir_infos?: boolean;
  avaliacao_msg?: string | null;
  avaliacao_pos_download?: boolean;
};

export type Galeria = {
  id: string;
  slug: string;
  publicada: boolean;
  tipo: "entrega" | "selecao" | "venda";
  tem_senha: boolean;
  download_liberado: boolean;
  marca_dagua: boolean;
  expira_em: string | null;
  mensagem: string | null;
  limite_selecao: number | null;
  preco_foto_centavos: number | null;
  capa_asset_id: string | null;
  estilo: Estilo;
  no_portfolio: boolean;
  pedir_email: boolean;
  avaliacoes_ativas: boolean;
  musica_url: string | null;
  visualizacoes: number;
};

export type Visitante = {
  visitante: string | null;
  nome: string | null;
  email: string | null;
  whatsapp: string | null;
  infos: string | null;
  enviada_em: string | null;
};

export type Escolha = {
  id: string;
  visitante: string | null;
  comentario: string | null;
  nome_arquivo: string;
  mini: string;
  video: boolean;
};

// Fontes que o fotógrafo pode escolher para a capa/galeria do cliente.
// `css` é a família aplicada (sobrescreve --font-site na raiz da galeria);
// `link` é a folha do Google Fonts carregada só quando a fonte é usada.
export const FONTES_GALERIA: Record<
  FonteGaleria,
  { rotulo: string; amostra: string; css: string; link?: string }
> = {
  elegante: {
    rotulo: "Elegante",
    amostra: "refinement",
    css: "var(--font-display), Georgia, serif",
  },
  universal: {
    rotulo: "Universal",
    amostra: "neutral",
    css: "var(--font-site), ui-sans-serif, system-ui, sans-serif",
  },
  moderna: {
    rotulo: "Moderna",
    amostra: "minimalistic",
    css: "'Montserrat', ui-sans-serif, system-ui, sans-serif",
    link: "https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap",
  },
  classica: {
    rotulo: "Clássica",
    amostra: "tradition",
    css: "'Playfair Display', Georgia, serif",
    link: "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&display=swap",
  },
  decorativa: {
    rotulo: "Decorativa",
    amostra: "expressive",
    css: "'Abril Fatface', Georgia, serif",
    link: "https://fonts.googleapis.com/css2?family=Abril+Fatface&display=swap",
  },
  leve: {
    rotulo: "Leve",
    amostra: "friendly",
    css: "'Josefin Sans', ui-sans-serif, system-ui, sans-serif",
    link: "https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@300;400;500;600&display=swap",
  },
};

export const FONTES_ORDEM: FonteGaleria[] = [
  "elegante",
  "universal",
  "moderna",
  "classica",
  "decorativa",
  "leve",
];

// Endereço da versão pequena de uma mídia, para as grades do painel.
export function miniatura(m: {
  chave_thumb: string | null;
  chave_preview: string | null;
  chave_original: string;
}): string {
  return urlMidia(m.chave_thumb ?? m.chave_preview ?? m.chave_original);
}

export const COLUNAS_MIDIA =
  "id, project_id, nome_arquivo, tipo, chave_original, chave_preview, chave_thumb, pasta_id, tamanho_bytes, excluido_em";
