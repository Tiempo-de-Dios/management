// La hoja formal de una cotización o un contrato (plan, punto 15). Dibuja las mismas líneas que el PDF, con la marca del ministerio.
// Sin dangerouslySetInnerHTML: todo es texto.
import { lineasDe, type Documento as Doc } from './contratacion';
import type { Marca } from './pdf';
import { pieDe } from './pdf';

export function Documento({ doc, marca }: { doc: Pick<Doc, 'tipo' | 'numero' | 'huella' | 'contenido' | 'firma'>; marca: Marca }) {
  const pie = doc.huella ? pieDe(doc) : null;
  return (
    <article className="hoja-doc" style={marca.principal ? { ['--marca' as string]: marca.principal } : undefined}>
      <header className="hoja-cab">
        {marca.logo && <img src={marca.logo} alt="" />}
        <span>{marca.nombre}</span>
      </header>
      {lineasDe(doc.contenido).map((l, i) =>
        l.tipo === 'titulo' ? (
          i === 0 ? <h2 key={i}>{l.texto}</h2> : <h3 key={i}>{l.texto}</h3>
        ) : l.tipo === 'dato' ? (
          <p key={i} className="hoja-dato">
            <span>{l.texto}</span>
            <b>{l.valor}</b>
          </p>
        ) : (
          <p key={i}>{l.texto}</p>
        ),
      )}
      {doc.firma && (
        <div className="hoja-firma">
          <svg viewBox="0 0 220 80" role="img" aria-label={doc.firma.nombre}>
            {doc.firma.trazo.map((t, i) => (
              <polyline key={i} points={t.map(([x, y]) => `${x * 220},${y * 80}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            ))}
          </svg>
          <span className="small">
            {doc.firma.nombre}, en nombre de {doc.firma.en_nombre_de} · {doc.firma.en.slice(0, 16).replace('T', ' ')}
          </span>
        </div>
      )}
      {pie && (
        <footer className="hoja-pie">
          {pie.texto} · {pie.valor}
        </footer>
      )}
    </article>
  );
}
