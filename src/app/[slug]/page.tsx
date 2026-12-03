/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const u = (c: string) => `${SUPABASE_URL}/storage/v1/object/public/media/${c}`;

const ACCENT = "var(--font-display), 'Fraunces', Georgia, serif"; // serifa encorpada (só acento)
const SANS = "var(--font-body), system-ui, sans-serif"; // base
const BG = "#F3F0E9";
const INK = "#1A1713";
const TERRA = "#A8603F";
const MUTED = "#6B6358";
const LINE = "#DCD6C9";

type Foto = { id: string; chave_original: string; tipo: string };

const CATEGORIAS = ["ensaios", "casamentos", "retratos"];
const INCLUSO = [
  "Galeria online com a sua marca",
  "Favoritos, download e compartilhar",
  "Vídeo tocando dentro da galeria",
  "Link pronto pro WhatsApp",
];

export default async function SitePublico({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: estudio } = await supabase
    .from("tenants").select("id, nome, slug").eq("slug", slug).single();
  if (!estudio) notFound();

  const { data: fotosRaw } = await supabase
    .from("assets").select("id, chave_original, tipo")
    .eq("tenant_id", estudio.id).eq("tipo", "image")
    .order("criado_em", { ascending: false }).limit(16);

  const fotos = (fotosRaw ?? []) as Foto[];
  const nome = (estudio.nome ?? "Estúdio").trim();
  const capa = fotos[0];
  const bento = fotos.slice(1, 7);
  const servicoFotos = fotos.slice(7, 10);
  const sobreFoto = fotos[Math.min(10, Math.max(0, fotos.length - 1))];
  const redondas = fotos.slice(1, 4);

  const Pill = ({ children, href = "#contato", dark = true }: { children: React.ReactNode; href?: string; dark?: boolean }) => (
    <a href={href} style={{ display: "inline-flex", alignItems: "center", gap: 10, background: dark ? INK : BG, color: dark ? BG : INK, fontFamily: SANS, fontSize: 14, fontWeight: 500, padding: "13px 10px 13px 22px", borderRadius: 99 }}>
      {children}
      <span style={{ width: 30, height: 30, borderRadius: 99, background: dark ? BG : INK, color: dark ? INK : BG, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>↗</span>
    </a>
  );

  return (
    <main style={{ background: BG, color: INK, fontFamily: SANS }}>
      {/* ===== NAV ===== */}
      <nav style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 14, padding: "22px clamp(20px,5vw,56px)" }}>
        <span style={{ fontFamily: ACCENT, fontWeight: 700, fontSize: 24 }}>{nome}</span>
        <span style={{ display: "flex", flexWrap: "wrap", gap: 26, fontSize: 14, color: INK }}>
          <a href="#portfolio">Portfólio</a><a href="#servicos">O que faço</a><a href="#sobre">Sobre</a><a href="#contato">Contato</a>
        </span>
        <Pill href="#contato">Agendar ensaio</Pill>
      </nav>

      {/* ===== HERO ===== */}
      <header style={{ position: "relative", padding: "clamp(20px,3vw,40px) clamp(20px,5vw,56px) clamp(32px,4vw,56px)" }}>
        <div style={{ maxWidth: 440, fontFamily: SANS, fontWeight: 600, fontSize: "clamp(22px,3vw,30px)", lineHeight: 1.18, letterSpacing: "-0.01em" }}>
          Fotografia e filme para o seu dia, do começo <span style={{ fontFamily: ACCENT, fontStyle: "italic", fontWeight: 600, color: TERRA }}>ao resultado</span>.
        </div>

        {/* palco: nome gigante + foto sobreposta */}
        <div style={{ position: "relative", textAlign: "center", margin: "clamp(8px,2vw,24px) 0 0" }}>
          <h1 style={{ margin: 0, fontFamily: ACCENT, fontWeight: 700, fontSize: "clamp(72px,19vw,260px)", lineHeight: 0.82, letterSpacing: "-0.03em", wordBreak: "break-word" }}>{nome}</h1>
          {capa && (
            <img src={u(capa.chave_original)} alt={nome} style={{ position: "relative", zIndex: 2, marginTop: "clamp(-72px,-6vw,-32px)", width: "clamp(240px,33vw,440px)", aspectRatio: "3 / 4", objectFit: "cover", borderRadius: 20 }} />
          )}
        </div>

        {/* rodapé do hero: texto + CTA | card flutuante */}
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 20, marginTop: "clamp(20px,3vw,32px)" }}>
          <div style={{ maxWidth: 360, display: "flex", flexDirection: "column", gap: 18 }}>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: MUTED }}>Ensaios, casamentos e eventos entregues numa galeria online com a sua marca.</p>
            <div><Pill href="#contato">Agendar ensaio</Pill></div>
          </div>
          {bento[0] && (
            <div style={{ display: "flex", alignItems: "center", gap: 14, background: "#FBFAF7", border: `1px solid ${LINE}`, borderRadius: 18, padding: 12, maxWidth: 340 }}>
              <img src={u(bento[0].chave_original)} alt="" style={{ width: 64, height: 64, borderRadius: 12, objectFit: "cover" }} />
              <div>
                <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                  <span style={{ fontSize: 11, border: `1px solid ${LINE}`, borderRadius: 99, padding: "2px 9px" }}>Foto + vídeo</span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Entrega em galeria online</div>
                <div style={{ fontSize: 13, color: MUTED }}>favoritos e download</div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* ===== MANIFESTO (sans + acento serifa itálico) ===== */}
      <section style={{ padding: "clamp(48px,8vw,104px) clamp(20px,6vw,80px)" }}>
        <p style={{ margin: 0, maxWidth: 1040, fontFamily: SANS, fontWeight: 600, fontSize: "clamp(26px,4vw,46px)", lineHeight: 1.22, letterSpacing: "-0.01em" }}>
          Cada história tem um jeito de ser contada.
          {redondas[0] && <img src={u(redondas[0].chave_original)} alt="" style={{ display: "inline-block", width: "1.6em", height: "1.1em", objectFit: "cover", borderRadius: 99, verticalAlign: "middle", margin: "0 0.2em" }} />}
          Começo ouvindo a sua, fotografo sem pressa
          {redondas[1] && <img src={u(redondas[1].chave_original)} alt="" style={{ display: "inline-block", width: "1.6em", height: "1.1em", objectFit: "cover", borderRadius: 99, verticalAlign: "middle", margin: "0 0.2em" }} />}
          e entrego imagens que você vai querer rever <span style={{ fontFamily: ACCENT, fontStyle: "italic", fontWeight: 600, color: TERRA }}>para sempre.</span>
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 28, marginTop: "clamp(36px,5vw,56px)", borderTop: `1px solid ${LINE}`, paddingTop: 32 }}>
          {[["Galeria com a sua marca", "O cliente abre num link bonito, com o seu nome."], ["Favoritos e download", "Ele escolhe as melhores e baixa quando liberar."], ["Pix e WhatsApp", "Pagamento na hora e aviso direto, sem complicação."]].map(([t, d]) => (
            <div key={t}>
              <div style={{ fontWeight: 600, fontSize: 16 }}>{t}</div>
              <div style={{ fontSize: 14, color: MUTED, marginTop: 6, lineHeight: 1.55 }}>{d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== PORTFÓLIO (bento + rótulos itálicos) ===== */}
      <section id="portfolio" style={{ padding: "clamp(16px,3vw,40px) clamp(20px,5vw,56px) clamp(48px,6vw,80px)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 16, marginBottom: 28 }}>
          <h2 style={{ margin: 0, fontFamily: SANS, fontWeight: 700, fontSize: "clamp(34px,5.5vw,60px)", lineHeight: 1, letterSpacing: "-0.01em" }}>
            O trabalho que <span style={{ fontFamily: ACCENT, fontStyle: "italic", fontWeight: 600 }}>fica.</span>
          </h2>
          <span style={{ fontSize: 14, color: MUTED, maxWidth: 340, lineHeight: 1.5 }}>Uma seleção dos ensaios e coberturas mais recentes.</span>
        </div>

        {bento.length === 0 ? (
          <div style={{ border: `1px dashed ${LINE}`, borderRadius: 20, padding: "72px 24px", textAlign: "center", color: MUTED }}>
            <div style={{ fontFamily: ACCENT, fontStyle: "italic", fontSize: 26, color: INK }}>O portfólio está sendo montado</div>
            <p style={{ margin: "8px auto 0", maxWidth: 360, fontSize: 14 }}>Publique uma galeria no painel e as fotos aparecem aqui.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gridAutoRows: 220, gap: 14 }}>
            {bento.map((f, i) => {
              const grande = i === 0 || i === 3;
              const rotulo = i < CATEGORIAS.length ? CATEGORIAS[i] : null;
              return (
                <div key={f.id} style={{ position: "relative", borderRadius: 18, overflow: "hidden", background: "#ded7c9", gridColumn: grande ? "span 2" : "span 1", gridRow: i === 0 ? "span 2" : "span 1" }}>
                  <img src={u(f.chave_original)} alt="" loading="lazy" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                  {rotulo && (
                    <>
                      <span style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,transparent 55%,rgba(16,14,10,0.5))" }} />
                      <span style={{ position: "absolute", left: 20, bottom: 14, fontFamily: ACCENT, fontStyle: "italic", fontWeight: 600, fontSize: "clamp(28px,3vw,42px)", color: "#F7F4ED" }}>{rotulo}</span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ===== SERVIÇOS (cards altos + lista) ===== */}
      <section id="servicos" style={{ background: "#FBFAF7", padding: "clamp(56px,8vw,104px) clamp(20px,5vw,56px)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 16, marginBottom: 36 }}>
          <h2 style={{ margin: 0, fontFamily: SANS, fontWeight: 700, fontSize: "clamp(32px,5vw,54px)", lineHeight: 1.02, letterSpacing: "-0.01em", maxWidth: 520 }}>
            Por onde você quer <span style={{ fontFamily: ACCENT, fontStyle: "italic", fontWeight: 600 }}>começar?</span>
          </h2>
          <span style={{ fontSize: 14, color: MUTED, maxWidth: 320, lineHeight: 1.5 }}>Escolha o tipo de trabalho e me chama no WhatsApp pra ver data e valor.</span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
          <div style={{ flex: "2 1 420px", display: "flex", gap: 12, minWidth: 0 }}>
            {["ensaios", "casamentos", "eventos"].map((r, i) => (
              <div key={r} style={{ flex: 1, position: "relative", minHeight: 360, borderRadius: 18, overflow: "hidden", background: "#ded7c9" }}>
                {servicoFotos[i] && <img src={u(servicoFotos[i].chave_original)} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
                <span style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,transparent 50%,rgba(16,14,10,0.55))" }} />
                <span style={{ position: "absolute", left: 16, bottom: 14, fontFamily: ACCENT, fontStyle: "italic", fontWeight: 600, fontSize: "clamp(24px,2.4vw,34px)", color: "#F7F4ED" }}>{r}</span>
              </div>
            ))}
          </div>
          <div style={{ flex: "1 1 300px", minWidth: 0, background: BG, border: `1px solid ${LINE}`, borderRadius: 18, padding: "26px 24px", display: "flex", flexDirection: "column", gap: 2 }}>
            <div style={{ fontSize: 12, letterSpacing: "0.14em", textTransform: "uppercase", color: MUTED, marginBottom: 12 }}>Toda entrega inclui</div>
            {INCLUSO.map((x, i) => (
              <div key={x} style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 0", borderTop: i ? `1px solid ${LINE}` : "none" }}>
                <span style={{ fontFamily: ACCENT, fontStyle: "italic", color: TERRA, fontSize: 16, width: 22 }}>{String.fromCharCode(105 + i)}.</span>
                <span style={{ fontSize: 15 }}>{x}</span>
              </div>
            ))}
            <div style={{ marginTop: 16 }}><Pill href="#contato">Pedir um orçamento</Pill></div>
          </div>
        </div>
      </section>

      {/* ===== SOBRE ===== */}
      <section id="sobre" style={{ display: "flex", flexWrap: "wrap", gap: "clamp(24px,4vw,56px)", padding: "clamp(56px,8vw,104px) clamp(20px,6vw,80px)", alignItems: "center" }}>
        <div style={{ flex: "1 1 300px", minWidth: 0, position: "relative", aspectRatio: "4 / 5", borderRadius: 20, overflow: "hidden", background: "#ded7c9", maxWidth: 420 }}>
          {sobreFoto && <img src={u(sobreFoto.chave_original)} alt={nome} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
        </div>
        <div style={{ flex: "1 1 360px", minWidth: 0, display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 12, letterSpacing: "0.16em", textTransform: "uppercase", color: MUTED }}>Quem está atrás da câmera</div>
          <h2 style={{ margin: 0, fontFamily: SANS, fontWeight: 700, fontSize: "clamp(30px,4.5vw,50px)", lineHeight: 1.06, letterSpacing: "-0.01em" }}>
            Prazer, é a <span style={{ fontFamily: ACCENT, fontStyle: "italic", fontWeight: 600 }}>{nome}</span>
          </h2>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.65, color: "#4A463F", maxWidth: 480 }}>
            Fotografo gente de verdade em momentos de verdade. Gosto de luz natural, do silêncio antes do &ldquo;sim&rdquo; e de entregar um material que você vai rever daqui a vinte anos.
          </p>
        </div>
      </section>

      {/* ===== CONTATO: card creme sobre faixa marrom ===== */}
      <section id="contato" style={{ background: "#9B6B4A", borderRadius: 26, margin: "0 clamp(12px,3vw,24px) clamp(12px,3vw,24px)", padding: "clamp(28px,5vw,56px) clamp(16px,4vw,40px)" }}>
        <div style={{ background: "#F7F4ED", borderRadius: 22, padding: "clamp(32px,5vw,56px)", display: "flex", flexWrap: "wrap", gap: "clamp(28px,4vw,56px)" }}>
          <div style={{ flex: "1.3 1 360px", minWidth: 0, display: "flex", flexDirection: "column", gap: 18 }}>
            <h2 style={{ margin: 0, fontFamily: SANS, fontWeight: 700, fontSize: "clamp(36px,5.5vw,58px)", lineHeight: 1.0, letterSpacing: "-0.02em" }}>
              Vamos registrar o seu <span style={{ fontFamily: ACCENT, fontStyle: "italic", fontWeight: 600, color: TERRA }}>dia.</span>
            </h2>
            <p style={{ margin: 0, fontSize: 15, color: MUTED, lineHeight: 1.6, maxWidth: 420 }}>Me manda a data, o lugar e a ideia. Respondo com um orçamento sem compromisso.</p>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16, marginTop: 4 }}>
              <Pill href="#">Chamar no WhatsApp</Pill>
              <span style={{ fontSize: 13, color: MUTED }}>Resposta rápida, de segunda a sábado.</span>
            </div>
          </div>
          <div style={{ flex: "1 1 260px", minWidth: 0 }}>
            {[["Atende", "Ensaios, casamentos e eventos"], ["Entrega", "Galeria online com a sua marca"], ["Pagamento", "Pix na hora, direto pra você"]].map(([k, v], i) => (
              <div key={k} style={{ display: "flex", gap: 16, padding: "16px 0", borderTop: `1px solid ${LINE}`, ...(i === 2 ? { borderBottom: `1px solid ${LINE}` } : {}) }}>
                <span style={{ flex: "0 0 92px", fontSize: 13, color: MUTED }}>{k}</span>
                <span style={{ fontSize: 15, fontWeight: 500 }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== RODAPÉ: nome gigante ===== */}
      <footer style={{ padding: "clamp(40px,6vw,88px) clamp(20px,5vw,56px) clamp(28px,4vw,44px)" }}>
        <div style={{ fontFamily: ACCENT, fontWeight: 700, fontSize: "clamp(56px,16vw,220px)", lineHeight: 0.82, letterSpacing: "-0.03em" }}>{nome}</div>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, fontSize: 13, color: MUTED, borderTop: `1px solid ${LINE}`, paddingTop: 20, marginTop: 20 }}>
          <span>Foto · Filme · Stories</span>
          <span>Feito com <Link href="/" style={{ color: INK, fontWeight: 600 }}>Luma</Link></span>
        </div>
      </footer>
    </main>
  );
}
