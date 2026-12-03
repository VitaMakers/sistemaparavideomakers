/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

const TRES = [
  {
    img: "/home/fotografos.jpg",
    titulo: "Fotógrafos",
    sub: "Seleção · entrega · venda",
    tag: "Galerias",
    pe: "O cliente escolhe as favoritas",
    alt: "Fotógrafo com a câmera",
    href: "#fotografos",
  },
  {
    img: "/home/videomakers.jpg",
    titulo: "Videomakers",
    sub: "Filmes · teasers · prévias",
    tag: "Vídeo",
    pe: "O filme toca dentro da galeria",
    alt: "Projetor de cinema",
    href: "#videomakers",
  },
  {
    img: "/home/storymakers.jpg",
    titulo: "Storymakers",
    sub: "Stories · reels · no mesmo dia",
    tag: "Stories",
    pe: "Entrega antes de a festa acabar",
    alt: "Noivos sob chuva de pétalas",
    href: "#storymakers",
  },
];

const MODULOS = [
  { n: "i.", t: "Galerias", d: "Foto e vídeo lado a lado, favoritos, pastas, senha, marca d'água e prazo de expiração com lembrete.", id: "galerias" },
  { n: "ii.", t: "Site", d: "Portfólio com páginas prontas em três estilos. Troque o estilo quando quiser, o conteúdo fica.", id: "site" },
  { n: "iii.", t: "Loja com Pix", d: "O cliente paga no Pix e o download sem marca d'água é liberado na hora. Sem esperar compensação.", id: "loja" },
  { n: "iv.", t: "Agenda e contratos", d: "Clientes, datas e contrato com assinatura digital no mesmo lugar onde a galeria vai nascer.", id: "agenda" },
];

const OFICIOS = [
  { id: "fotografos", img: "/home/oficio-foto.jpg", t: "Para quem fotografa", d: "Prova de fotos com favoritos, venda de fotos extras, busca por rosto para o convidado achar as próprias fotos.", alt: "Retrato em preto e branco", pos: "50% 20%" },
  { id: "videomakers", img: "/home/oficio-video.jpg", t: "Para quem filma", d: "Filme, teaser e cortes na mesma entrega. O vídeo toca na galeria e o arquivo original fica a um clique.", alt: "Claquete em set de filmagem", pos: "50% 50%" },
  { id: "storymakers", img: "/home/oficio-story.jpg", t: "Para quem conta em stories", d: "Vídeos verticais em destaque, link pronto para enviar no WhatsApp e entrega no mesmo dia do evento.", alt: "Mãos dadas", pos: "50% 50%" },
];

const serif = "var(--font-head), 'Bodoni Moda', serif";

export default function Home() {
  return (
    <main style={{ background: "#ECE8DF", color: "#171512", padding: 20, display: "flex", flexDirection: "column", gap: 20 }}>
      {/* ===== HERO ===== */}
      <section style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "stretch" }}>
        {/* Três cards */}
        <div style={{ flex: "1 1 300px", maxWidth: 380, display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>
          {TRES.map((c) => (
            <a key={c.titulo} href={c.href} style={{ position: "relative", display: "block", flex: "1 1 0", minHeight: 236, borderRadius: 26, overflow: "hidden", color: "#fff" }}>
              <img src={c.img} alt={c.alt} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
              <span style={{ position: "absolute", inset: 0, background: "rgba(18,16,12,0.46)" }} />
              <span style={{ position: "relative", padding: 22, height: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 236 }}>
                <span style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                  <span>
                    <span style={{ display: "block", fontFamily: serif, fontSize: 34, lineHeight: 1.02 }}>{c.titulo}</span>
                    <span style={{ display: "block", marginTop: 8, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#F1EDE4" }}>{c.sub}</span>
                  </span>
                  <span style={{ fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", background: "#171512", color: "#fff", padding: "6px 11px", borderRadius: 99 }}>{c.tag}</span>
                </span>
                <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 13 }}>{c.pe}</span>
                  <span style={{ width: 40, height: 40, borderRadius: 99, background: "#F5F3EE", color: "#171512", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>+</span>
                </span>
              </span>
            </a>
          ))}
        </div>

        {/* Painel claro com nav + hero */}
        <div style={{ flex: "999 1 620px", minWidth: 0, background: "#F5F3EE", borderRadius: 26, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <nav style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16, padding: "22px 32px" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ width: 30, height: 30, borderRadius: 99, border: "1px solid #171512", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: serif, fontStyle: "italic", fontSize: 17 }}>L</span>
              <span style={{ fontSize: 12, letterSpacing: "0.28em", textTransform: "uppercase", fontWeight: 600 }}>Luma</span>
            </span>
            <span style={{ display: "flex", flexWrap: "wrap", gap: 26, fontSize: 13 }}>
              <a href="#galerias" style={{ borderBottom: "1px solid #171512", paddingBottom: 3 }}>Início</a>
              <a href="#galerias">Galerias</a>
              <a href="#site">Site</a>
              <a href="#loja">Loja</a>
              <a href="#agenda">Agenda</a>
              <a href="#planos">Planos</a>
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <Link href="/entrar" style={{ fontSize: 13 }}>Entrar</Link>
              <Link href="/entrar" style={{ background: "#171512", color: "#fff", fontSize: 13, fontWeight: 500, padding: "12px 20px", borderRadius: 99 }}>Criar meu estúdio →</Link>
            </span>
          </nav>

          <div style={{ display: "flex", flexWrap: "wrap", flex: "1 1 auto", alignItems: "stretch" }}>
            <div style={{ flex: "1 1 420px", minWidth: 0, padding: "36px 32px 32px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 26, justifyContent: "center" }}>
              <div style={{ fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: "#5F5A51" }}>Mais que uma galeria</div>
              <h1 style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: "clamp(44px, 7.5vw, 78px)", lineHeight: 0.98, letterSpacing: "-0.01em", textTransform: "uppercase" }}>
                Seu trabalho, entregue <span style={{ fontStyle: "italic", textTransform: "none" }}>à altura</span>
              </h1>
              <p style={{ margin: 0, fontSize: 17, lineHeight: 1.55, color: "#4A463F", maxWidth: 460 }}>
                Galerias de fotos e vídeos, site e loja com Pix para fotógrafos, videomakers e storymakers. Tudo em um só lugar, com a sua marca.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 26, fontSize: 14, borderBottom: "1px solid #D9D3C6" }}>
                <a href="#galerias" style={{ paddingBottom: 12, borderBottom: "2px solid #171512", fontWeight: 600 }}>Galerias</a>
                <a href="#site" style={{ paddingBottom: 12, color: "#5F5A51" }}>Site</a>
                <a href="#loja" style={{ paddingBottom: 12, color: "#5F5A51" }}>Loja</a>
                <a href="#agenda" style={{ paddingBottom: 12, color: "#5F5A51" }}>Agenda</a>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, background: "#fff", border: "1px solid #D9D3C6", borderRadius: 99, padding: "6px 6px 6px 22px", maxWidth: 520 }}>
                <input type="text" placeholder="Nome do seu estúdio" aria-label="Nome do seu estúdio" style={{ flex: "1 1 160px", minWidth: 0, border: 0, outline: 0, background: "transparent", fontFamily: "inherit", fontSize: 15, color: "#171512", height: 44 }} />
                <Link href="/entrar" style={{ background: "#22382C", color: "#fff", fontSize: 14, fontWeight: 500, padding: "14px 22px", borderRadius: 99 }}>Começar teste →</Link>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "28px 40px", paddingTop: 6 }}>
                {[["Pix", "pagamento na hora"], ["Foto + vídeo", "na mesma galeria"], ["WhatsApp", "aviso direto ao cliente"]].map(([a, b]) => (
                  <div key={a}>
                    <div style={{ fontFamily: serif, fontSize: 30 }}>{a}</div>
                    <div style={{ fontSize: 12, color: "#5F5A51", marginTop: 2 }}>{b}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ flex: "1 1 320px", minWidth: 0, position: "relative", minHeight: 560 }}>
              <img src="/home/hero.jpg" alt="Noivos abraçados na praia, véu ao vento" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 35%" }} />
              <div style={{ position: "absolute", left: 20, bottom: 20, background: "#F5F3EE", borderRadius: 16, padding: "14px 18px", display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ width: 34, height: 34, borderRadius: 99, background: "#22382C", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 6 9 17l-5-5" /></svg>
                </span>
                <span>
                  <span style={{ display: "block", fontSize: 13, fontWeight: 600 }}>Seleção concluída</span>
                  <span style={{ display: "block", fontSize: 12, color: "#5F5A51" }}>Helena &amp; Caio favoritaram 48 fotos</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== MÓDULOS ===== */}
      <section id="galerias" style={{ background: "#F5F3EE", borderRadius: 26, padding: "64px 40px", display: "flex", flexDirection: "column", gap: 40 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 20 }}>
          <h2 style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: "clamp(32px, 5vw, 48px)", lineHeight: 1.05, maxWidth: 640 }}>Do primeiro contato à entrega final, sem trocar de ferramenta</h2>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "#4A463F", maxWidth: 380 }}>Cada parte do seu trabalho tem um lugar próprio, e todas conversam entre si.</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(250px,1fr))", gap: 1, background: "#D9D3C6", border: "1px solid #D9D3C6" }}>
          {MODULOS.map((m) => (
            <div key={m.t} id={m.id} style={{ background: "#F5F3EE", padding: "30px 26px", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ fontFamily: serif, fontStyle: "italic", fontSize: 20, color: "#8A6F3F" }}>{m.n}</div>
              <h3 style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: 26 }}>{m.t}</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "#4A463F" }}>{m.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== GALERIA EM DESTAQUE ===== */}
      <section style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
        <div style={{ flex: "1 1 420px", minWidth: 0, background: "#22382C", color: "#F5F3EE", borderRadius: 26, padding: "56px 40px", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 40 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: "#D8CBAE" }}>A galeria do cliente</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <h2 style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: "clamp(32px, 5vw, 46px)", lineHeight: 1.06 }}>Uma capa que abre como um filme. Uma grade que respira.</h2>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.65, color: "#E4DED1", maxWidth: 440 }}>Cada entrega tem capa, fonte e layout próprios. Seu cliente favorita, comenta, compartilha e baixa em um toque. No celular, tudo fica ao alcance do polegar.</p>
          </div>
          <Link href="/g/marina-e-teo" style={{ alignSelf: "flex-start", background: "#F5F3EE", color: "#171512", fontSize: 14, fontWeight: 500, padding: "14px 22px", borderRadius: 99 }}>Ver uma galeria de exemplo →</Link>
        </div>
        <div style={{ flex: "1 1 520px", minWidth: 0, display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 12 }}>
          <img src="/home/galeria-casal.jpg" alt="Casal caminhando" style={{ gridRow: "span 2", width: "100%", height: "100%", minHeight: 420, objectFit: "cover", borderRadius: 18 }} />
          <img src="/home/galeria-aliancas.jpg" alt="Mãos com alianças" style={{ width: "100%", height: 204, objectFit: "cover", borderRadius: 18 }} />
          <img src="/home/galeria-arco.jpg" alt="Arco com flores" style={{ width: "100%", height: 204, objectFit: "cover", borderRadius: 18 }} />
          <img src="/home/galeria-entardecer.jpg" alt="Casal ao entardecer" style={{ gridColumn: "span 2", width: "100%", height: 204, objectFit: "cover", borderRadius: 18 }} />
        </div>
      </section>

      {/* ===== PÚBLICOS ===== */}
      <section style={{ background: "#F5F3EE", borderRadius: 26, padding: "64px 40px", display: "flex", flexDirection: "column", gap: 36 }}>
        <h2 style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: "clamp(32px, 5vw, 48px)", lineHeight: 1.05, textAlign: "center" }}>Feito para três ofícios</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 24 }}>
          {OFICIOS.map((o) => (
            <div key={o.id} id={o.id} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <img src={o.img} alt={o.alt} style={{ width: "100%", height: 340, objectFit: "cover", objectPosition: o.pos, borderRadius: 18 }} />
              <h3 style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: 28 }}>{o.t}</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: "#4A463F" }}>{o.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== CTA FINAL ===== */}
      <section id="planos" style={{ background: "#171512", color: "#F5F3EE", borderRadius: 26, padding: "72px 40px", display: "flex", flexDirection: "column", alignItems: "center", gap: 24, textAlign: "center" }}>
        <div style={{ fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: "#D8CBAE" }}>Comece hoje</div>
        <h2 style={{ margin: 0, fontFamily: serif, fontWeight: 500, fontSize: "clamp(34px, 6vw, 56px)", lineHeight: 1.04, maxWidth: 760 }}>
          Seu estúdio merece uma entrega <span style={{ fontStyle: "italic" }}>inesquecível</span>
        </h2>
        <p style={{ margin: 0, fontSize: 15, color: "#D5CFC2" }}>Teste grátis por 7 dias, sem cartão.</p>
        <Link href="/entrar" style={{ background: "#F5F3EE", color: "#171512", fontSize: 15, fontWeight: 500, padding: "16px 28px", borderRadius: 99 }}>Criar meu estúdio →</Link>
        <div style={{ marginTop: 24, fontSize: 11, letterSpacing: "0.28em", textTransform: "uppercase", color: "#B9B2A4" }}>Luma · Galerias · Site · Loja · Agenda</div>
      </section>
    </main>
  );
}
