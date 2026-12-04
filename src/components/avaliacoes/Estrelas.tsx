"use client";

import { useRef } from "react";

const CAMINHO = "M12 2l2.9 6.3 6.9.7-5.1 4.6 1.4 6.8L12 17.8 5.9 20.4l1.4-6.8L2.2 9l6.9-.7z";
const NOMES = ["1 estrela", "2 estrelas", "3 estrelas", "4 estrelas", "5 estrelas"];

// Estrelas só para ler.
export function Estrelas({ nota, tamanho = 16 }: { nota: number; tamanho?: number }) {
  return (
    <span className="inline-flex gap-0.5 text-accent" role="img" aria-label={`${nota} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width={tamanho} height={tamanho} viewBox="0 0 24 24" fill={i <= nota ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d={CAMINHO} />
        </svg>
      ))}
    </span>
  );
}

// Estrelas para escolher a nota: clique, toque ou setas do teclado.
export function EscolherNota({
  valor,
  aoMudar,
  rotulo = "Nota",
  tamanho = 36,
}: {
  valor: number; // 0 = ainda sem nota
  aoMudar: (n: number) => void;
  rotulo?: string;
  tamanho?: number;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function escolher(n: number) {
    const v = Math.min(5, Math.max(1, n));
    aoMudar(v);
    refs.current[v - 1]?.focus();
  }

  function tecla(e: React.KeyboardEvent, n: number) {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      escolher(n + 1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      escolher(n - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      escolher(1);
    } else if (e.key === "End") {
      e.preventDefault();
      escolher(5);
    }
  }

  return (
    <div role="radiogroup" aria-label={rotulo} className="inline-flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          ref={(el) => {
            refs.current[n - 1] = el;
          }}
          type="button"
          role="radio"
          aria-checked={valor === n}
          aria-label={NOMES[n - 1]}
          tabIndex={valor === n || (valor === 0 && n === 1) ? 0 : -1}
          onClick={() => aoMudar(n)}
          onKeyDown={(e) => tecla(e, n)}
          className="rounded-lg p-1 text-accent outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ink"
        >
          <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill={n <= valor ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <path d={CAMINHO} />
          </svg>
        </button>
      ))}
    </div>
  );
}
