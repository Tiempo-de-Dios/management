// Tablero (plan, archivo 18): los eventos por fecha y quién no ha contestado.
import { useState } from 'react';
import { ir } from './App';
import type { EstadoEvento, MinisterioFila } from './api';
import { faltan, fechaCorta, resumen } from './estado';
import { Field, Ico, Pagina, Seg, useApp, useCarga, Vacio } from './ui';

type Filtro = 'todos' | EstadoEvento;

export function Tablero({ ministerio }: { ministerio: MinisterioFila }) {
  const { t, lang, api } = useApp();
  const { datos, error, recargar } = useCarga(() => api.datos(ministerio.id), [ministerio.id]);
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [nuevo, setNuevo] = useState(false);

  if (error)
    return (
      <Pagina area="flame" tag={t('tableroTag')} titulo={ministerio.nombre}>
        <p className="aviso">{t('error', { m: error })}</p>
        <button type="button" className="btn" onClick={recargar}>
          {t('reintentar')}
        </button>
      </Pagina>
    );

  const eventos = (datos?.eventos ?? []).filter((e) => filtro === 'todos' || e.estado === filtro);
  const nombreDe = new Map((datos?.membresias ?? []).map((m) => [m.id, m.nombre_mostrar]));
  const sinRespuesta = (datos?.eventos ?? [])
    .filter((e) => e.estado !== 'cancelado')
    .flatMap((e) =>
      (datos?.invitaciones ?? [])
        .filter((i) => i.evento_id === e.id && (i.estado === 'sin_contestar' || i.estado === 'por_reconfirmar'))
        .map((i) => ({ e, i })),
    );

  return (
    <Pagina
      area="flame"
      tag={t('tableroTag')}
      titulo={ministerio.nombre}
      acciones={
        <button type="button" className="btn" onClick={() => setNuevo(true)}>
          <Ico n="mas" /> {t('nuevoEvento')}
        </button>
      }
    >
      {nuevo && <NuevoEvento ministerioId={ministerio.id} onCerrar={() => setNuevo(false)} />}
      {!datos ? (
        <p className="muted">{t('cargando')}</p>
      ) : !datos.eventos.length ? (
        <Vacio icono="eventos" titulo={t('sinEventos')} sub={t('sinEventosSub')}>
          <button type="button" className="btn" onClick={() => setNuevo(true)}>
            {t('nuevoEvento')}
          </button>
        </Vacio>
      ) : (
        <div className="dos-col">
          <section className="stack-sm">
            <Seg
              label={t('estado')}
              value={filtro}
              onChange={setFiltro}
              options={[
                { v: 'todos', label: t('todos') },
                { v: 'tentativo', label: t('tentativo') },
                { v: 'confirmado', label: t('confirmado') },
                { v: 'cancelado', label: t('cancelado') },
              ]}
            />
            <div className="lista-eventos">
              {eventos.map((e) => {
                const invs = datos.invitaciones.filter((i) => i.evento_id === e.id);
                const r = resumen(invs);
                const falta = faltan(
                  datos.puestos.filter((p) => p.evento_id === e.id),
                  invs,
                  datos.membresias,
                );
                const pend = datos.pendientes.filter((p) => p.evento_id === e.id && !p.hecho).length;
                const avisos = datos.avisos.filter((a) => a.evento_id === e.id).length;
                return (
                  <button key={e.id} type="button" className={'ev-card' + (e.estado === 'cancelado' ? ' cancelado' : '')} onClick={() => ir(`#/evento/${e.id}`)}>
                    <div className="row-between">
                      <span className="ev-fecha">{fechaCorta(e.fecha, e.fecha_fin, lang) || t('sinFecha')}</span>
                      {e.estado !== 'confirmado' && <span className={`estado-chip ${e.estado}`}>{t(e.estado)}</span>}
                    </div>
                    <span className="ev-nombre">{e.nombre || t('nuevoEvento')}</span>
                    <div className="ev-datos">
                      {e.lugar && <span>{e.lugar}</span>}
                      {r.propuestos > 0 && <span>{t('vanDe', { n: r.van, t: r.propuestos })}</span>}
                      {r.sinContestar > 0 && <span>{t('sinContestarN', { n: r.sinContestar })}</span>}
                      {r.porReconfirmar > 0 && <span className="alerta">{t('porReconfirmarN', { n: r.porReconfirmar })}</span>}
                      {falta.length > 0 && <span className="falta">{t('faltaX', { x: falta.map((f) => (f.faltan > 1 ? `${f.instrumento} ×${f.faltan}` : f.instrumento)).join(', ') })}</span>}
                      {pend > 0 && <span>{pend === 1 ? t('pendientes1') : t('pendientesN', { n: pend })}</span>}
                      {r.contestoOtro > 0 && <span className="alerta">{t('contestoOtroN', { n: r.contestoOtro })}</span>}
                      {avisos > 0 && <span className="alerta">{t('riderNoCoincide')}</span>}
                      {e.fecha_por_revisar && <span className="alerta">{t('fechaPorRevisar')}</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
          <aside className="card stack-sm">
            <h2>{t('sinRespuesta')}</h2>
            <p className="small muted">{t('sinRespuestaSub')}</p>
            {sinRespuesta.length === 0 ? (
              <p className="small">{t('nadieFalta')}</p>
            ) : (
              <div>
                {sinRespuesta.map(({ e, i }) => (
                  <div className="persona" key={i.id}>
                    <div className="quien">
                      <b>{nombreDe.get(i.membresia_id)}</b>
                      <span>
                        {e.nombre} · {fechaCorta(e.fecha, null, lang) || t('sinFecha')}
                      </span>
                    </div>
                    <span className={`estado-chip ${i.estado}`}>{t(`e_${i.estado}`)}</span>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}
    </Pagina>
  );
}

/** Crear un evento: nombre, fecha y estado (el estado se elige; no se supone). */
function NuevoEvento({ ministerioId, onCerrar }: { ministerioId: string; onCerrar: () => void }) {
  const { t, api } = useApp();
  const [nombre, setNombre] = useState('');
  const [fecha, setFecha] = useState('');
  const [estado, setEstado] = useState<EstadoEvento | undefined>(undefined);
  const [error, setError] = useState('');
  const crear = async () => {
    try {
      const ref = crypto.randomUUID();
      await api.guardarEvento(ministerioId, ref, { nombre: nombre.trim(), fecha, estado }, null);
      const d = await api.datos(ministerioId);
      const ev = d.eventos.find((e) => e.ref_riders === ref);
      if (ev) ir(`#/evento/${ev.id}`);
      onCerrar();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <div className="modal-fondo" role="presentation" onClick={onCerrar}>
      <form
        className="modal stack-sm"
        role="dialog"
        aria-modal="true"
        aria-label={t('nuevoEvento')}
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (nombre.trim() && estado) void crear();
        }}
      >
        <h2>{t('nuevoEvento')}</h2>
        <Field label={t('nombreEvento')}>
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} required autoFocus />
        </Field>
        <Field label={t('fecha')}>
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </Field>
        <div className="field">
          <span>{t('estado')}</span>
          <Seg
            label={t('estado')}
            value={estado}
            onChange={setEstado}
            options={[
              { v: 'tentativo', label: t('tentativo') },
              { v: 'confirmado', label: t('confirmado') },
            ]}
          />
        </div>
        {error && <p className="aviso">{t('error', { m: error })}</p>}
        <div className="row flexwrap">
          <button type="submit" className="btn" disabled={!nombre.trim() || !estado}>
            {t('nuevoEvento')}
          </button>
          <button type="button" className="btn ghost" onClick={onCerrar}>
            {t('cancelar')}
          </button>
        </div>
      </form>
    </div>
  );
}
