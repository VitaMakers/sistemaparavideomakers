"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { SITE_CSS } from "@/lib/siteCss";
import { MARCA } from "@/lib/marca";

function traduzir(m: string) {
  if (/invalid login credentials/i.test(m)) return "E-mail ou senha incorretos.";
  if (/already registered/i.test(m)) return "Já existe uma conta com esse e-mail. Use a aba Entrar.";
  if (/at least 6/i.test(m)) return "A senha precisa ter pelo menos 6 caracteres.";
  if (/email not confirmed/i.test(m)) return "Confirme seu e-mail antes de entrar.";
  if (/rate limit|too many/i.test(m)) return "Muitas tentativas. Espere um pouco e tente de novo.";
  return "Não foi possível concluir. Tente de novo.";
}

export default function EntrarPage() {
  const router = useRouter();
  const supabase = createClient();
  const [modo, setModo] = useState<"entrar" | "criar">("entrar");
  const [estudio, setEstudio] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  // Quem vem do campo "Nome do seu estúdio" da página inicial já cai em "Criar conta".
  useEffect(() => {
    const nome = new URLSearchParams(window.location.search).get("estudio");
    if (nome) { setEstudio(nome); setModo("criar"); }
  }, []);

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
          setMsg("Conta criada. Confirme pelo link que enviamos ao seu e-mail e depois entre.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
        router.push("/app");
        router.refresh();
      }
    } catch (err: unknown) {
      setMsg(traduzir(err instanceof Error ? err.message : ""));
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="st ent">
      <style dangerouslySetInnerHTML={{ __html: SITE_CSS }} />
      <section className="lado">
        <Link href="/" className="fat" style={{ fontSize: 34, lineHeight: 1 }}>{MARCA}</Link>
        <div className="caixa">
          <span className="olho">{modo === "entrar" ? "Bem-vindo de volta" : "Mais que uma galeria"}</span>
          <h1>
            {modo === "entrar" ? <>Entre no seu <span className="fat">estúdio.</span></> : <>Crie o seu <span className="fat">estúdio.</span></>}
          </h1>
          <p className="sub">
            {modo === "entrar"
              ? "Suas galerias, fotos e vídeos estão onde você deixou."
              : "Dê um nome ao estúdio e monte a primeira galeria em seguida."}
          </p>

          <div className="abas">
            {(["entrar", "criar"] as const).map((m) => (
              <button key={m} type="button" onClick={() => { setModo(m); setMsg(null); }} className={modo === m ? "on" : ""}>
                {m === "entrar" ? "Entrar" : "Criar conta"}
              </button>
            ))}
          </div>

          <form onSubmit={enviar}>
            {modo === "criar" && (
              <Campo label="Nome do estúdio" value={estudio} onChange={setEstudio} placeholder="Estúdio Luz" required />
            )}
            <Campo label="E-mail" type="email" value={email} onChange={setEmail} placeholder="voce@email.com" required />
            <Campo label="Senha" type="password" value={senha} onChange={setSenha} placeholder="mínimo 6 caracteres" required />

            {msg && <p className="aviso">{msg}</p>}

            <button type="submit" disabled={carregando} className="pill">
              {carregando ? "Aguarde…" : modo === "entrar" ? "Entrar" : "Criar meu estúdio"}
              <i>↗</i>
            </button>
          </form>
        </div>
        <span className="volta"><Link href="/">Voltar para o início</Link></span>
      </section>
      <aside className="foto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/home/galeria-entardecer.jpg" alt="" />
        <p>Seu trabalho, entregue <span className="fat">à altura.</span></p>
      </aside>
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
    <label>
      {label}
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} required={required} />
    </label>
  );
}
