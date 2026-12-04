// Faixa que só o dono vê quando abre uma página ainda não publicada.
export default function AvisoRascunho({ texto }: { texto: string }) {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 md:px-10">
      <p className="mb-4 rounded-2xl bg-accent-soft px-5 py-3 text-sm text-accent">{texto} Só você vê este aviso.</p>
    </div>
  );
}
