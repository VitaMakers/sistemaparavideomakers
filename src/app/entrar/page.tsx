"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function EntrarPage() {
  const router = useRouter();
  const supabase = createClient();
  const [modo, setModo] = useState<"entrar" | "criar">("entrar");
  const [estudio, setEstudio] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setCarregando(true);
    try {
      if (modo === "criar") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: senha,
          options: { data: { estudio } },
        });
        if (error) throw error;
        if (data.session) {
          router.push("/app");
          router.refresh();
        } else {
          setMsg("Conta criada! Confirme seu e-mail para entrar (ou desative a confirmação no Supabase).");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
        router.push("/app");
        router.refresh();
      }
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Algo deu errado.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-5">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2.5">
          <span className="relative block h-8 w-8 rounded-full bg-accent">
            <span className="absolute inset-[9px] rounded-full bg-bg" />
          </span>
          <span className="font-head text-xl font-semibold">Luma</span>
        </Link>

        <div className="rounded-2xl border border-line bg-panel p-6">
          <div className="mb-5 flex rounded-xl bg-panel-2 p-1 text-sm">
            {(["entrar", "criar"] as const).map((m) => (
              <button
                key={m}
                onClick={() => { setModo(m); setMsg(null); }}
                className={`flex-1 rounded-lg px-3 py-2 font-medium transition ${
                  modo === m ? "bg-panel text-ink shadow-sm" : "text-muted"
                }`}
              >
                {m === "entrar" ? "Entrar" : "Criar conta"}
              </button>
            ))}
          </div>

          <form onSubmit={enviar} className="flex flex-col gap-3">
            {modo === "criar" && (
              <Campo label="Nome do estúdio" value={estudio} onChange={setEstudio} placeholder="Estúdio Luz" required />
            )}
            <Campo label="E-mail" type="email" value={email} onChange={setEmail} placeholder="voce@email.com" required />
            <Campo label="Senha" type="password" value={senha} onChange={setSenha} placeholder="mínimo 6 caracteres" required />

            {msg && <p className="rounded-lg bg-accent-soft px-3 py-2 text-xs text-accent">{msg}</p>}

            <button
              type="submit"
              disabled={carregando}
              className="mt-1 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {carregando ? "..." : modo === "entrar" ? "Entrar" : "Criar meu estúdio"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

function Campo({
  label, value, onChange, type = "text", placeholder, required,
}: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-muted">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="rounded-xl border border-line bg-panel-2 px-3 py-2.5 text-sm outline-none focus:border-accent"
      />
    </label>
  );
}
