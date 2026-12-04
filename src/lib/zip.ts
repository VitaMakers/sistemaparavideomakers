// Monta um .zip no navegador (sem compressão: fotos e vídeos já são comprimidos).

const TABELA = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(dados: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < dados.length; i++) c = TABELA[(c ^ dados[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export type ArquivoZip = { nome: string; dados: Uint8Array };

export function montarZip(arquivos: ArquivoZip[]): Blob {
  const enc = new TextEncoder();
  const partes: BlobPart[] = [];
  const central: Uint8Array[] = [];
  let pos = 0;
  const usados = new Map<string, number>();

  for (const arq of arquivos) {
    // Nomes repetidos ganham um número no fim.
    const vezes = usados.get(arq.nome) ?? 0;
    usados.set(arq.nome, vezes + 1);
    const nomeFinal = vezes ? arq.nome.replace(/(\.[^.]*)?$/, `-${vezes + 1}$1`) : arq.nome;
    const nome = enc.encode(nomeFinal);
    const crc = crc32(arq.dados);
    const tam = arq.dados.length;

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // nomes em UTF-8
    local.setUint16(8, 0, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, tam, true);
    local.setUint32(22, tam, true);
    local.setUint16(26, nome.length, true);
    partes.push(local.buffer as ArrayBuffer, nome.buffer as ArrayBuffer, arq.dados.buffer as ArrayBuffer);

    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint16(8, 0x0800, true);
    c.setUint32(16, crc, true);
    c.setUint32(20, tam, true);
    c.setUint32(24, tam, true);
    c.setUint16(28, nome.length, true);
    c.setUint32(42, pos, true);
    const entrada = new Uint8Array(46 + nome.length);
    entrada.set(new Uint8Array(c.buffer), 0);
    entrada.set(nome, 46);
    central.push(entrada);

    pos += 30 + nome.length + tam;
  }

  const tamCentral = central.reduce((s, e) => s + e.length, 0);
  const fim = new DataView(new ArrayBuffer(22));
  fim.setUint32(0, 0x06054b50, true);
  fim.setUint16(8, arquivos.length, true);
  fim.setUint16(10, arquivos.length, true);
  fim.setUint32(12, tamCentral, true);
  fim.setUint32(16, pos, true);

  return new Blob([...partes, ...central.map((e) => e.buffer as ArrayBuffer), fim.buffer as ArrayBuffer], {
    type: "application/zip",
  });
}

// Faz o navegador salvar um arquivo.
export function salvarBlob(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
