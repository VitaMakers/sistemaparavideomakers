import type { Metadata } from "next";
import { Bodoni_Moda, Hanken_Grotesk, Fraunces, DM_Sans } from "next/font/google";
import "./globals.css";

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  variable: "--font-head",
  display: "swap",
});

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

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

export const metadata: Metadata = {
  title: "Luma — entrega de mídia para criadores",
  description:
    "Galerias de cliente, site e venda de fotos e vídeos. Feito para fotógrafos, videomakers e storymakers no Brasil.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className={`${bodoni.variable} ${hanken.variable} ${fraunces.variable} ${dmSans.variable} font-body antialiased`}>
        {children}
      </body>
    </html>
  );
}
