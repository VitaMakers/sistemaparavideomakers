import GalleryClient from "@/components/GalleryClient";
import { mockGallery } from "@/lib/mock";

// Rota pública da galeria do cliente: /g/[slug]
// Por enquanto usa dados de exemplo; depois busca no Supabase validando senha/expiração.
export default function GalleryPage() {
  return <GalleryClient gallery={mockGallery} />;
}
