/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const url = (c: string) => `${SUPABASE_URL}/storage/v1/object/public/media/${c}`;
const serif = "var(--font-head), 'Bodoni Moda', serif";

type Foto = { id: string; chave_original: string; tipo: string };

const SERVICOS = [
  { rotulo: "foto", titulo: "Fotografia", texto: "Ensaios, casamentos e eventos. Entrega em galeria com favoritos e download." },
  { rotulo: "filme", titulo: "Filme", texto: "Filme completo, teaser e cortes. O vídeo toca dentro da própria galeria." },
  { rotulo: "story", titulo: "Stories", texto: "Vertical, no mesmo dia do evento, pronto para enviar no WhatsApp." },
];

export default async function SitePublico({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: estudio } = await supabase
    .from("tenants")
    .select("id, nome, slug")
    .eq("slug", slug)
    .single();

  if (!estudio) notFound();

  const { data: fotosRaw } = await supabase
    .from("assets")
    .select("id, chave_original, tipo")
    .eq("tenant_id", estudio.id)
    .eq("tipo", "image")
    .order("criado_em", { ascending: false })
    .limit(13);

  const fotos = (fotosRaw ?? []) as Foto[];
  const nome = estudio.nome ?? "Estúdio";
  const capa = fotos[0];
  const grade = fotos.slice(1, 10);

  return (
    <main style={{ background: "#ECE8DF", color: "#171512", fontFamily: "var(--font-body), system-ui, sans-serif" }}>
      {/* ===== NAV ===== */}
      <nav style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 14, padding: "22px clamp(20px,5vw,56px)" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ width: 30, height: 30, borderRadius: 99, border: "1px solid #171512", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: serif, fontStyle: "italic", fontSize: 16 }}>
            {nome.trim().charAt(0).toUpperCase()}
          </span>
          <span style={{ fontSize: 12, letterSpacing: "0.26em", textTransform: "uppercase", fontWeight: 600 }}>{nome}</span>
        </span>
        <span style={{ display: "flex", flexWrap: "wrap", gap: 24, fontSize: 13, color: "#4A463F" }}>
          <a href="#portfolio">Portfólio</a>
          <a href="#servicos">O que faço</a>
          <a href="#sobre">Sobre</a>
          <a href="#contato">Contato</a>
        </span>
        <a href="#contato" style={{ background: "#171512", color: "#fff", fontSize: 13, fontWeight: 500, padding: "11px 20px", borderRadius: 99 }}>
          Fazer um orçamento
        </a>
      </nav>

      {/* ===== HERO: nome gigante sobre a foto ===== */}
      <header style={{ position: "relative", margin: "0 clamp(12px,3vw,24px)", borderRadius: 26, overflow: "hidden", minHeight: "min(78vh, 720px)", display: "flex", alignItems: "flex-end", background: "#22382C" }}>
        {capa && (
          <img src={url(capa.chave_original)} alt={nome} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        )}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(18,16,12,0.15) 0%, rgba(18,16,12,0.15) 40%, rgba(18,16,12,0.72) 100%)" }} />
        <div style={{ position: "relative", width: "100%", padding: "clamp(24px,5vw,56px)", color: "#F5F3EE" }}>
          <div style={{ fontSize: 11, letterSpacing: "0.24em", textTransform: "uppercase", color: "#E4DED1", marginBottom: 14 }}>
            Foto · Filme · Stories
          </div>
          <h1 style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: "clamp(56px, 14vw, 180px)", lineHeight: 0.9, letterSpacing: "-0.01em" }}>
            {nome}
          </h1>
          <p style={{ margin: "18px 0 0", fontSize: "clamp(16px,2.2vw,22px)", maxWidth: 520, color: "#F1EDE4" }}>
            Histórias que ficam, entregues <span style={{ fontFamily: serif, fontStyle: "italic" }}>à altura</span> do seu dia.
          </p>
        </div>
      </header>

      {/* ===== MANIFESTO ===== */}
      <section style={{ padding: "clamp(56px,9vw,120px) clamp(20px,6vw,80px)", maxWidth: 1000 }}>
        <p style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: "clamp(26px,4vw,44px)", lineHeight: 1.22, letterSpacing: "-0.01em" }}>
          Cada história tem um jeito de ser contada. Eu começo <span style={{ fontStyle: "italic", color: "#8A6F3F" }}>ouvindo a sua</span>, fotografo sem pressa e entrego as imagens que vão ficar <span style={{ fontStyle: "italic", color: "#8A6F3F" }}>para sempre</span>.
        </p>
      </section>

      {/* ===== PORTFÓLIO ===== */}
      <section id="portfolio" style={{ padding: "0 clamp(12px,3vw,24px) clamp(40px,6vw,72px)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 16, padding: "0 clamp(8px,3vw,32px) 24px" }}>
          <h2 style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: "clamp(34px,6vw,64px)", lineHeight: 1 }}>
            O <span style={{ fontStyle: "italic" }}>trabalho</span>
          </h2>
          <span style={{ fontSize: 13, color: "#5F5A51", maxWidth: 320 }}>Uma seleção de ensaios e coberturas recentes.</span>
        </div>

        {grade.length === 0 ? (
          <div style={{ margin: "0 clamp(8px,3vw,32px)", border: "1px dashed #C9C2B4", borderRadius: 20, padding: "72px 24px", textAlign: "center", color: "#5F5A51" }}>
            <div style={{ fontFamily: serif, fontSize: 24, color: "#171512" }}>O portfólio está sendo montado</div>
            <p style={{ margin: "8px auto 0", maxWidth: 360, fontSize: 14 }}>Publique uma galeria no painel e as fotos aparecem aqui automaticamente.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "clamp(8px,1.4vw,16px)", margin: "0 clamp(8px,3vw,32px)" }}>
            {grade.map((f, i) => (
              <div key={f.id} style={{ position: "relative", borderRadius: 16, overflow: "hidden", gridRow: i % 5 === 0 ? "span 2" : "span 1", minHeight: i % 5 === 0 ? 420 : 240, background: "#ded7c9" }}>
                <img src={url(f.chave_original)} alt="" loading="lazy" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ===== SERVIÇOS ===== */}
      <section id="servicos" style={{ background: "#F5F3EE", padding: "clamp(56px,8vw,104px) clamp(20px,6vw,80px)" }}>
        <h2 style={{ margin: "0 0 clamp(32px,5vw,56px)", fontFamily: serif, fontWeight: 500, fontSize: "clamp(32px,5vw,52px)", lineHeight: 1.04, maxWidth: 680 }}>
          Por onde você quer <span style={{ fontStyle: "italic" }}>começar?</span>
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px,1fr))", gap: 1, background: "#D9D3C6", border: "1px solid #D9D3C6" }}>
          {SERVICOS.map((s) => (
            <div key={s.titulo} style={{ background: "#F5F3EE", padding: "34px 28px", display: "flex", flexDirection: "column", gap: 12 }}>
              <span style={{ fontFamily: serif, fontStyle: "italic", fontSize: 20, color: "#8A6F3F" }}>{s.rotulo}</span>
              <h3 style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: 28 }}>{s.titulo}</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "#4A463F" }}>{s.texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== SOBRE ===== */}
      <section id="sobre" style={{ display: "flex", flexWrap: "wrap", gap: "clamp(24px,4vw,56px)", padding: "clamp(56px,8vw,104px) clamp(20px,6vw,80px)", alignItems: "center" }}>
        <div style={{ flex: "1 1 300px", minWidth: 0, position: "relative", aspectRatio: "4 / 5", borderRadius: 20, overflow: "hidden", background: "#ded7c9", maxWidth: 420 }}>
          {fotos[Math.min(10, fotos.length - 1)] && (
            <img src={url(fotos[Math.min(10, fotos.length - 1)].chave_original)} alt={nome} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          )}
        </div>
        <div style={{ flex: "1 1 360px", minWidth: 0, display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: "#8A6F3F" }}>Quem está atrás da câmera</div>
          <h2 style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: "clamp(30px,4.5vw,48px)", lineHeight: 1.08 }}>
            Prazer, aqui é a <span style={{ fontStyle: "italic" }}>{nome}</span>
          </h2>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.65, color: "#4A463F", maxWidth: 480 }}>
            Fotografo gente de verdade em momentos de verdade. Gosto de luz natural, de silêncio antes do &ldquo;sim&rdquo; e de entregar um material que você vai querer rever daqui a vinte anos.
          </p>
        </div>
      </section>

      {/* ===== CONTATO ===== */}
      <section id="contato" style={{ background: "#171512", color: "#F5F3EE", borderRadius: 26, margin: "0 clamp(12px,3vw,24px) clamp(12px,3vw,24px)", padding: "clamp(64px,9vw,120px) clamp(20px,6vw,80px)", display: "flex", flexDirection: "column", alignItems: "center", gap: 24, textAlign: "center" }}>
        <div style={{ fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: "#D8CBAE" }}>Vamos conversar</div>
        <h2 style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: "clamp(36px,6vw,64px)", lineHeight: 1.03, maxWidth: 720 }}>
          Me conta sobre o seu <span style={{ fontStyle: "italic" }}>dia</span>
        </h2>
        <p style={{ margin: 0, fontSize: 15, color: "#D5CFC2", maxWidth: 440 }}>
          Responde no WhatsApp as datas, o lugar e o que você sonha. Eu te mando um orçamento sem compromisso.
        </p>
        <a href="#" style={{ background: "#F5F3EE", color: "#171512", fontSize: 15, fontWeight: 500, padding: "16px 28px", borderRadius: 99 }}>
          Chamar no WhatsApp
        </a>
      </section>

      {/* ===== RODAPÉ ===== */}
      <footer style={{ padding: "clamp(40px,6vw,72px) clamp(20px,6vw,80px)", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
        <span style={{ fontFamily: serif, fontSize: "clamp(40px,8vw,88px)", lineHeight: 1 }}>{nome}</span>
        <span style={{ fontSize: 12, color: "#8E887B" }}>
          Feito com <Link href="/" style={{ color: "#171512", textDecoration: "none" }}>Luma</Link>
        </span>
      </footer>
    </main>
  );
}
