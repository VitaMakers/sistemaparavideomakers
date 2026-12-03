# Sistema para Videomakers

Plataforma SaaS de entrega de mídia para **fotógrafos, videomakers e storymakers** — construtor de site, galerias de cliente e venda de fotos/vídeos. Inspirado no Wfolio, feito para o mercado brasileiro (Pix, WhatsApp, vídeo e story nativos).

Veja [`PRODUCT.md`](./PRODUCT.md) para a definição do produto.

## Stack
Next.js 15 · React 19 · Tailwind · TypeScript · Supabase (Postgres + Auth + RLS) · Cloudflare R2 (mídia) · Mercado Pago (pagamento).

## Rodar localmente
```bash
npm install
cp .env.example .env.local   # preencha as chaves
npm run dev
```

## Banco de dados
O schema inicial (multi-tenant, galerias, loja, site builder) está em [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql). Aplique no seu projeto Supabase.

## Roadmap
- [x] Fundação: scaffold + schema do banco
- [ ] Autenticação e criação de tenant
- [ ] Módulo de galerias (upload, galeria pública, seleção, download)
- [ ] Marca d'água + versões (thumb/preview)
- [ ] Loja + pagamento Pix (Mercado Pago)
- [ ] Vídeo / story (Cloudflare Stream)
- [ ] Construtor de site
