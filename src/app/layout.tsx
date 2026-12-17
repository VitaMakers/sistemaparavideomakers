import type { Metadata } from "next";
import { Fraunces, DM_Sans, Outfit } from "next/font/google";
import "./globals.css";

// Serifa encorpada e editorial (estilo "Tona") — usada no site público.
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  axes: ["opsz", "SOFT", "WONK"],
  style: ["normal"], // o itálico é a forma reta inclinada pelo navegador
});

// Sem serifa geométrica do site público.
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-site", display: "swap" });

// Sem serifa geométrica e leve — usada no dashboard e no financeiro.
const outfit = Outfit({ subsets: ["latin"], variable: "--font-dash", display: "swap" });

export const metadata: Metadata = {
  title: "Tona — entrega de mídia para criadores",
  description:
    "Galerias de cliente, site e venda de fotos e vídeos. Feito para fotógrafos, videomakers e storymakers no Brasil.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <head>
        {/* Acelera o carregamento das fontes das galerias (Google Fonts) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className={`${fraunces.variable} ${dmSans.variable} ${outfit.variable} font-body antialiased`}>
        {children}
      </body>
    </html>
  );
}
