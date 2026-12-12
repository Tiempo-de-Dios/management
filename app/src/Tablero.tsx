// Tablero (plan, archivo 18): los eventos por fecha y quién no ha contestado.
import { useState } from 'react';
import { ir } from './App';
import type { ContratacionFila, EstadoEvento, MinisterioFila } from './api';
import { etiquetaPaso, LinkCliente, LlenarSolicitud, NuevaContratacion } from './ContratacionEvento';
import { copiar } from './Evento';
import { faltan, fechaCorta, resumen, siguientePaso, type Siguiente } from './estado';
import type { T } from './i18n';
import { Field, Ico, Pagina, Seg, useApp, useCarga, useConfirmar, useEscape, Vacio } from './ui';

type Filtro = 'todos' | EstadoEvento;

export function Tablero({ ministerio }: { ministerio: MinisterioFila }) {
  const { t, lang, api } = useApp();
  const { datos, error, recargar } = useCarga(() => api.datos(ministerio.id), [ministerio.id]);
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [nuevo, setNuevo] = useState(false);
  const [nuevaK, setNuevaK] = useState(false);
  const [llenar, setLlenar] = useState<ContratacionFila | null>(null);
  const k = useCarga(() => Promise.all([api.ajustesContratacion(ministerio.id), api.contrataciones(ministerio.id)]), [ministerio.id]);
  const [ajustesK, contrataciones] = k.datos ?? [null, []];
  const { pedir, ventana } = useConfirmar();
  const kDe = new Map(contrataciones.filter((c) => c.evento_id && !c.cerrada_en).map((c) => [c.evento_id!, c]));
  const porContestar = contrataciones.filter((c) => c.paso === 'por_contestar');

  if (error)
    return (
      <Pagina tag={t('tableroTag')} titulo={ministerio.nombre}>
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
      tag={t('tableroTag')}
      titulo={ministerio.nombre}
      acciones={
        <>
          {ajustesK?.encendida && (
            <button type="button" className="btn ghost" onClick={() => setNuevaK(true)}>
              <Ico n="mas" /> {t('k_nueva')}
            </button>
          )}
          <button type="button" className="btn" onClick={() => setNuevo(true)}>
            <Ico n="mas" /> {t('nuevoEvento')}
          </button>
        </>
      }
    >
      {nuevo && <NuevoEvento ministerioId={ministerio.id} onCerrar={() => setNuevo(false)} />}
      {nuevaK && <NuevaContratacion ministerioId={ministerio.id} eventoId={null} onCerrar={() => setNuevaK(false)} onListo={k.recargar} />}
      {llenar && ajustesK && (
        <LlenarSolicitud
          fila={llenar}
          ajustes={ajustesK}
          onCerrar={() => setLlenar(null)}
          onListo={() => {
            k.recargar();
            recargar();
          }}
        />
      )}
      {ventana}
      {porContestar.length > 0 && (
        <section className="card stack-sm por-contestar">
          <h2>{t('k_porContestar')}</h2>
          <p className="small muted">{t('k_porContestarSub')}</p>
          {porContestar.map((c) => (
            <div className="stack-xs persona" key={c.id}>
              <div className="quien">
                <b>{c.cliente_nombre || t('k_sinNombre')}</b>
                {c.cliente_contacto && <span>{c.cliente_contacto}</span>}
              </div>
              <LinkCliente fila={c} />
              <span className="row flexwrap">
                <button type="button" className="link" onClick={() => setLlenar(c)}>
                  {t('k_llenar')}
                </button>
                <button
                  type="button"
                  className="link"
                  onClick={async () => {
                    if (!(await pedir(t('k_cerrarSeguro'), { si: t('k_cerrar'), peligro: true }))) return;
                    await api.cerrarContratacion(c.id);
                    k.recargar();
                  }}
                >
                  {t('k_cerrar')}
                </button>
              </span>
            </div>
          ))}
        </section>
      )}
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
                const kc = kDe.get(e.id);
                const sig = textoSiguiente(t, siguientePaso(e, invs, falta, avisos, kc));
                return (
                  <button key={e.id} type="button" className={'ev-card' + (e.estado === 'cancelado' ? ' cancelado' : '')} onClick={() => ir(`#/evento/${e.id}`)}>
                    <div className="row-between">
                      <span className="ev-fecha">{fechaCorta(e.fecha, e.fecha_fin, lang) || t('sinFecha')}</span>
                      <span className="row">
                        {kc && <span className="estado-chip paso">{etiquetaPaso(t, kc.paso)}</span>}
                        {e.estado !== 'confirmado' && <span className={`estado-chip ${e.estado}`}>{t(e.estado)}</span>}
                      </span>
                    </div>
                    <span className="ev-nombre">{e.nombre || t('nuevoEvento')}</span>
                    {sig && <span className="ev-siguiente">→ {sig}</span>}
                    <div className="ev-datos">
                      {e.lugar && <span>{e.lugar}</span>}
                      {kc?.anticipo_sin_anotar && <span className="alerta">{t('k_anticipo')}</span>}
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
                    {/* La comitiva del evento se abre filtrada en lo que falta. */}
                    <button type="button" className="quien boton-quien" onClick={() => ir(`#/evento/${e.id}/equipo`)}>
                      <b>{nombreDe.get(i.membresia_id)}</b>
                      <span>
                        {e.nombre} · {fechaCorta(e.fecha, null, lang) || t('sinFecha')}
                      </span>
                    </button>
                    <span className={`estado-chip ${i.estado}`}>{t(`e_${i.estado}`)}</span>
                    <CopiarLinkPersonal invitacionId={i.id} />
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
  useEscape(onCerrar);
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

/** El renglón corto de "siguiente paso" en la tarjeta del evento; nada si ya está en orden. */
function textoSiguiente(t: T, s: Siguiente): string {
  if (s.k === 'cotizar') return t('sp_corto_cotizar');
  if (s.k === 'confirmar_evento') return t('sp_corto_confirmar');
  if (s.k === 'sin_comitiva') return t('sp_corto_sinComitiva');
  if (s.k === 'avisos') return t('sp_corto_avisos');
  if (s.k !== 'faltan') return '';
  if (s.puestos.length) return t('faltaX', { x: s.puestos.map((f) => (f.faltan > 1 ? `${f.instrumento} ×${f.faltan}` : f.instrumento)).join(', ') });
  return [s.sinContestar ? t('sinContestarN', { n: s.sinContestar }) : '', s.porReconfirmar ? t('porReconfirmarN', { n: s.porReconfirmar }) : ''].filter(Boolean).join(' · ');
}

function CopiarLinkPersonal({ invitacionId }: { invitacionId: string }) {
  const { t, api } = useApp();
  const [copiado, setCopiado] = useState(false);
  const [error, setError] = useState(false);
  return (
    <button
      type="button"
      className="btn xs ghost"
      title={error ? t('m_noSeGuardo') : undefined}
      onClick={async () => {
        try {
          setCopiado(await copiar(await api.linkPersonal(invitacionId)));
          setError(false);
          setTimeout(() => setCopiado(false), 1500);
        } catch {
          setError(true);
        }
      }}
    >
      <Ico n={error ? 'alerta' : 'copiar'} /> {copiado ? t('copiado') : t('linkPersonal')}
    </button>
  );
}
