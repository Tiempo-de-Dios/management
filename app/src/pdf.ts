// El PDF de una cotización o un contrato (plan, punto 13; decisión D1: se arma en el navegador con pdf-lib).
// `paginasDe` es pura y se prueba en Node. `pdfDeDocumento` necesita el navegador (canvas para el logo).
import { lineasDe, type Documento, type Linea } from './contratacion';

export type Marca = { nombre: string; logo?: string; principal?: string };

const PAGINA = { ancho: 612, alto: 792, margen: 56 }; // carta, en puntos
const ANCHO_TEXTO = PAGINA.ancho - 2 * PAGINA.margen;
const RENGLON = 14;
const CABEZA = 72; // logo y nombre del ministerio
const PIE = 28;
const FIRMA = 130; // alto que se aparta para la firma en la última página
const TAM: Record<Linea['tipo'], number> = { titulo: 13, texto: 10, dato: 10 };

/** Cuánto mide un texto, en puntos. En Node se estima; en el PDF se mide con la fuente. */
export type Medir = (texto: string, tam: number) => number;
const estimar: Medir = (s, tam) => s.length * tam * 0.55;

/** Parte un texto en renglones que caben en `ancho`. */
export function envolver(texto: string, tam: number, medir: Medir, ancho = ANCHO_TEXTO): string[] {
  const out: string[] = [];
  for (const parrafo of texto.split('\n')) {
    let linea = '';
    for (const palabra of parrafo.split(' ')) {
      const prueba = linea ? `${linea} ${palabra}` : palabra;
      if (medir(prueba, tam) <= ancho || !linea) linea = prueba;
      else {
        out.push(linea);
        linea = palabra;
      }
    }
    out.push(linea);
  }
  return out;
}

const textoDe = (l: Linea) => (l.tipo === 'dato' ? `${l.texto}: ${l.valor ?? ''}` : l.texto);
const altoDe = (l: Linea, medir: Medir) => envolver(textoDe(l), TAM[l.tipo], medir).length * RENGLON + (l.tipo === 'titulo' ? 10 : 4);

/** El pie de cada página: tipo, versión y huella. */
export const pieDe = (doc: Pick<Documento, 'tipo' | 'numero' | 'huella'>): Linea => ({
  tipo: 'dato',
  texto: `${doc.tipo === 'contrato' ? 'Contrato' : 'Cotización'} · versión ${doc.numero}`,
  valor: doc.huella,
});

/** Acomoda las líneas del documento en páginas. La última línea de cada página es su pie. */
export function paginasDe(doc: Pick<Documento, 'tipo' | 'numero' | 'huella' | 'contenido' | 'firma'>, medir: Medir = estimar): Linea[][] {
  const cabe = PAGINA.alto - 2 * PAGINA.margen - CABEZA - PIE;
  const pie = pieDe(doc);
  const paginas: Linea[][] = [[]];
  let usado = 0;
  for (const l of lineasDe(doc.contenido)) {
    const h = altoDe(l, medir);
    if (usado + h > cabe && paginas.at(-1)!.length) {
      paginas.at(-1)!.push(pie);
      paginas.push([]);
      usado = 0;
    }
    paginas.at(-1)!.push(l);
    usado += h;
  }
  if (doc.firma && usado + FIRMA > cabe) {
    paginas.at(-1)!.push(pie);
    paginas.push([]);
  }
  paginas.at(-1)!.push(pie);
  return paginas;
}

// Helvetica (WinAnsi) dibuja ASCII, Latin-1 y unos cuantos signos más.
const EXTRA = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ');
const dibujable = (ch: string) => {
  const c = ch.codePointAt(0)!;
  return (c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || EXTRA.has(ch);
};
/** Cambia lo que Helvetica no puede dibujar por uno parecido sin acento, o por "?". */
export function seguro(texto: string): string {
  return [...texto.replace(/\t/g, ' ')]
    .map((ch) => {
      if (dibujable(ch)) return ch;
      const sin = ch.normalize('NFD').replace(/\p{Diacritic}/gu, '');
      return sin && [...sin].every(dibujable) ? sin : '?';
    })
    .join('');
}

const rgbDe = (hex: string | undefined): [number, number, number] => {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex ?? '');
  return m ? [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255] : [0.05, 0.1, 0.1];
};

/** El logo (cualquier formato que lea el navegador) a PNG, con un canvas. Si falla, null. */
async function logoPng(src: string): Promise<Uint8Array | null> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    c.getContext('2d')!.drawImage(img, 0, 0);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
    return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

type DocPdf = Pick<Documento, 'tipo' | 'numero' | 'huella' | 'contenido' | 'firma'>;

export const pdfDeDocumento = (doc: DocPdf, marca: Marca) => pdfDeTodo([doc], marca);

/** Varios documentos en un solo PDF, cada uno en sus propias páginas, con el logo cargado una sola vez ("Descargar todo", R9). */
export async function pdfDeTodo(docs: DocPdf[], marca: Marca): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const pdf = await PDFDocument.create();
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrita = await pdf.embedFont(StandardFonts.HelveticaBold);
  const medir: Medir = (s, tam) => normal.widthOfTextAtSize(seguro(s), tam);
  const color = rgb(...rgbDe(marca.principal));
  const gris = rgb(0.4, 0.4, 0.4);
  const bytes = marca.logo ? await logoPng(marca.logo) : null;
  const logo = bytes ? await pdf.embedPng(bytes).catch(() => null) : null;

  for (const doc of docs) paginasDe(doc, medir).forEach((lineas, i, paginas) => {
    const p = pdf.addPage([PAGINA.ancho, PAGINA.alto]);
    let y = PAGINA.alto - PAGINA.margen;
    // Cabeza: logo y nombre del ministerio, con una raya del color de la marca.
    let x = PAGINA.margen;
    if (logo) {
      const esc = 40 / logo.height;
      p.drawImage(logo, { x, y: y - 40, width: logo.width * esc, height: 40 });
      x += logo.width * esc + 12;
    }
    p.drawText(seguro(marca.nombre), { x, y: y - 26, size: 14, font: negrita, color });
    y -= CABEZA - 16;
    p.drawLine({ start: { x: PAGINA.margen, y }, end: { x: PAGINA.ancho - PAGINA.margen, y }, thickness: 2, color });
    y -= 16;

    const pie = lineas.at(-1)!;
    for (const l of lineas.slice(0, -1)) {
      if (l.tipo === 'titulo') y -= 6;
      for (const r of envolver(textoDe(l), TAM[l.tipo], medir)) {
        p.drawText(seguro(r), { x: PAGINA.margen, y: y - TAM[l.tipo], size: TAM[l.tipo], font: l.tipo === 'texto' ? normal : negrita, color: l.tipo === 'titulo' ? color : undefined });
        y -= RENGLON;
      }
      y -= l.tipo === 'titulo' ? 4 : 4;
    }

    if (doc.firma && i === paginas.length - 1) {
      const caja = { x: PAGINA.margen, y: y - 90, w: 220, h: 80 };
      for (const trazo of doc.firma.trazo)
        for (let k = 1; k < trazo.length; k++)
          p.drawLine({
            start: { x: caja.x + trazo[k - 1][0] * caja.w, y: caja.y + (1 - trazo[k - 1][1]) * caja.h },
            end: { x: caja.x + trazo[k][0] * caja.w, y: caja.y + (1 - trazo[k][1]) * caja.h },
            thickness: 1.5,
          });
      p.drawLine({ start: { x: caja.x, y: caja.y - 4 }, end: { x: caja.x + caja.w, y: caja.y - 4 }, thickness: 0.5, color: gris });
      const quien = `${doc.firma.nombre}, en nombre de ${doc.firma.en_nombre_de} · ${doc.firma.en.slice(0, 16).replace('T', ' ')}`;
      p.drawText(seguro(quien), { x: caja.x, y: caja.y - 18, size: 9, font: normal, color: gris });
    }

    p.drawText(seguro(`${pie.texto} · ${pie.valor} · ${i + 1}/${paginas.length}`), { x: PAGINA.margen, y: PAGINA.margen - 20, size: 7, font: normal, color: gris });
  });
  return new Blob([await pdf.save()], { type: 'application/pdf' });
}

/** Baja un archivo con un nombre legible. */
export function bajar(archivo: Blob, nombre: string) {
  const url = URL.createObjectURL(archivo);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function descargarPdf(doc: Documento, marca: Marca) {
  bajar(await pdfDeDocumento(doc, marca), `${doc.tipo === 'contrato' ? 'contrato' : 'cotizacion'}-v${doc.numero}.pdf`);
}

/** El `.json` de "Descargar todo": los datos de la contratación del ministerio, tal como los lee la app. */
export const datosDeTodo = (datos: unknown) => new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
