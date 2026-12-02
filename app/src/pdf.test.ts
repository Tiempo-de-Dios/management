// Plan de la contratación, punto 14: las páginas del PDF, sin canvas.
import { describe, expect, test } from 'vitest';
import { lineasDe, type Documento } from './contratacion';
import { paginasDe, seguro } from './pdf';

const largo = 'Texto largo de una cláusula que ocupa varios renglones. '.repeat(12);
const firmado: Documento = {
  tipo: 'contrato',
  numero: 2,
  huella: 'a1b2c3',
  enviado_en: '2027-04-01T10:00:00Z',
  aceptado_en: '2027-04-02T10:00:00Z',
  reemplazado: false,
  firma: { nombre: 'Hna. Lucía Peña 🙏', en_nombre_de: 'Colegio Guadalupe', trazo: [[[0, 0], [1, 1]]], en: '2027-04-02T10:00:00Z' },
  contenido: {
    partes: { ministerio: 'Ministerio A', cliente: 'Doña Begoña 😀', en_nombre_de: 'Colegio Guadalupe' },
    evento: { nombre: 'Graduación', fecha: '2027-05-15', fecha_fin: null, lugar: 'Querétaro' },
    incluye: 'Música en vivo',
    cubre_cliente: ['comidas'],
    total: 7480000,
    cuotas: [
      { porcentaje: 30, cuando: 'al_firmar', monto: 2244000 },
      { porcentaje: 70, cuando: 'al_terminar', monto: 5236000 },
    ],
    clausulas: Array.from({ length: 12 }, (_, i) => ({ titulo: `Cláusula ${i + 1}`, texto: largo, razon: 'r' })),
    notas: 'Los precios no incluyen IVA.',
  },
};

describe('paginasDe', () => {
  test('el texto es igual a lineasDe, en el mismo orden, y la huella va al pie de cada página', () => {
    const paginas = paginasDe(firmado);
    expect(paginas.length).toBeGreaterThan(1);
    for (const p of paginas) expect(p.at(-1)).toEqual({ tipo: 'dato', texto: 'Contrato · versión 2', valor: 'a1b2c3' });
    expect(paginas.flatMap((p) => p.slice(0, -1))).toEqual(lineasDe(firmado.contenido));
  });

  test('un nombre con emoji y con ñ no rompe las páginas ni el cambio de caracteres', () => {
    expect(() => paginasDe(firmado)).not.toThrow();
    expect(seguro('Doña Begoña 😀')).toBe('Doña Begoña ?');
    expect(seguro('Łódź – “sí”')).toBe('?ódz – “sí”');
  });
});

describe('pdfDeTodo', () => {
  test('cada documento sale en sus propias páginas, en un solo PDF', async () => {
    const { PDFDocument } = await import('pdf-lib');
    const { pdfDeDocumento, pdfDeTodo } = await import('./pdf');
    const corto: Documento = { ...firmado, tipo: 'cotizacion', numero: 1, firma: null, contenido: { ...firmado.contenido, clausulas: undefined } as never };
    const marca = { nombre: 'Ministerio A' };
    const paginas = async (b: Blob) => (await PDFDocument.load(new Uint8Array(await b.arrayBuffer()))).getPageCount();
    const todo = await paginas(await pdfDeTodo([firmado, corto], marca));
    expect(todo).toBe((await paginas(await pdfDeDocumento(firmado, marca))) + (await paginas(await pdfDeDocumento(corto, marca))));
    expect(todo).toBeGreaterThan(2);
  });
});
