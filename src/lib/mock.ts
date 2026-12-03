// Dados de exemplo para a galeria (serão substituídos pelo Supabase).
export type MockAsset = {
  id: string;
  codigo: string;
  tipo: "image" | "video";
  grad: string; // stand-in visual enquanto não há storage
};

export type MockGallery = {
  slug: string;
  titulo: string;
  estudio: string;
  data: string;
  totalFotos: number;
  totalVideos: number;
  assets: MockAsset[];
};

const grads = [
  "linear-gradient(135deg,#8aa0b6,#c3d1dd)",
  "linear-gradient(135deg,#d6a07e,#eccab0)",
  "linear-gradient(135deg,#8fb3a9,#c6ddd5)",
  "linear-gradient(135deg,#a79bc0,#d3cae2)",
  "linear-gradient(135deg,#c2b184,#e4d8b8)",
  "linear-gradient(135deg,#90a0b4,#c0ccd8)",
  "linear-gradient(135deg,#cf9183,#ecc3ba)",
  "linear-gradient(135deg,#8fb6ab,#c3ddd4)",
  "linear-gradient(135deg,#9fb0c4,#cfd9e4)",
  "linear-gradient(135deg,#c9a07e,#e8ccae)",
  "linear-gradient(135deg,#7f9e95,#b7d2c9)",
  "linear-gradient(135deg,#b0a3c6,#dad2e8)",
  "linear-gradient(135deg,#bfae7f,#e0d4ad)",
  "linear-gradient(135deg,#879ab0,#bcc8d6)",
  "linear-gradient(135deg,#caa08f,#e8cabf)",
  "linear-gradient(135deg,#86b0a5,#bddaccf)".replace("ccf", "cf"),
];

export const mockGallery: MockGallery = {
  slug: "marina-e-teo",
  titulo: "Casamento Marina & Téo",
  estudio: "Estúdio Luz",
  data: "25 nov 2026",
  totalFotos: 320,
  totalVideos: 12,
  assets: Array.from({ length: 16 }, (_, i) => ({
    id: `a${i + 1}`,
    codigo: String(i + 1).padStart(4, "0"),
    tipo: i % 7 === 6 ? "video" : "image",
    grad: grads[i % grads.length],
  })),
};
