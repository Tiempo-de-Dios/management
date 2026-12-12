// Integrantes (plan, archivo 20): músicos y equipo técnico del ministerio. Borrar = marcar borrado (como en Riders).
import { useState } from 'react';
import type { Membresia, MinisterioFila } from './api';
import { Field, Ico, Pagina, Seg, useAccion, useApp, useCarga, useConfirmar, Vacio } from './ui';

export function Integrantes({ ministerio }: { ministerio: MinisterioFila }) {
  const { t, api } = useApp();
  const { datos, error, recargar } = useCarga(() => api.datos(ministerio.id), [ministerio.id]);
  const [nuevo, setNuevo] = useState(false);
  // El aviso de choque vive aquí: la fila se vuelve a montar con la versión nueva al recargar y lo perdía (MG-3).
  const [choqueEn, setChoqueEn] = useState('');
  // Los invitados de un solo evento no son del ministerio.
  const lista = (datos?.membresias ?? []).filter((m) => !m.solo_evento_id);

  return (
    <Pagina
      area="sea"
      tag={t('integrantesTag')}
      titulo={ministerio.nombre}
      acciones={
        <button type="button" className="btn" onClick={() => setNuevo(true)}>
          <Ico n="mas" /> {t('nuevoIntegrante')}
        </button>
      }
    >
      {error && <p className="aviso">{t('error', { m: error })}</p>}
      {nuevo && <Nuevo ministerioId={ministerio.id} onListo={() => (setNuevo(false), recargar())} />}
      {!datos ? (
        <p className="muted">{t('cargando')}</p>
      ) : !lista.length ? (
        <Vacio icono="integrantes" titulo={t('sinIntegrantes')} />
      ) : (
        <div className="stack">
          {(['musico', 'equipo'] as const).map((tipo) => {
            const del = lista.filter((m) => m.tipo === tipo);
            return del.length ? (
              <section className="card" key={tipo}>
                <span className="label">{tipo === 'musico' ? t('musicos') : t('equipo')}</span>
                {del.map((m) => (
                  <Fila
                    key={m.id + m.version}
                    m={m}
                    esLider={ministerio.rol === 'lider'}
                    recargar={recargar}
                    choque={choqueEn === m.id}
                    setChoque={(c) => setChoqueEn(c ? m.id : '')}
                  />
                ))}
              </section>
            ) : null;
          })}
        </div>
      )}
    </Pagina>
  );
}

function Fila({
  m,
  esLider,
  recargar,
  choque,
  setChoque,
}: {
  m: Membresia;
  esLider: boolean;
  recargar: () => void;
  choque: boolean;
  setChoque: (c: boolean) => void;
}) {
  const { t, api } = useApp();
  const { pedir, ventana } = useConfirmar();
  const accion = useAccion();
  const hacer = async (fn: () => Promise<unknown>) => {
    if (await accion.correr(fn)) recargar();
  };
  const [d, setD] = useState({ nombre: m.nombre_mostrar, instrumento: m.instrumento_funcion, contacto: m.contacto ?? '' });
  const cambio = d.nombre !== m.nombre_mostrar || d.instrumento !== m.instrumento_funcion || d.contacto !== (m.contacto ?? '');
  return (
    <div className="persona">
      {ventana}
      <div className="grid2 grow" style={{ flex: '1 1 420px' }}>
        <input value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} aria-label={t('nombre')} />
        <input value={d.instrumento} onChange={(e) => setD({ ...d, instrumento: e.target.value })} aria-label={t('instrumento')} placeholder={t('instrumento')} />
        <input type="tel" value={d.contacto} onChange={(e) => setD({ ...d, contacto: e.target.value })} aria-label={t('contacto')} placeholder={t('contacto')} />
      </div>
      <div className="acciones">
        {cambio && (
          <button
            type="button"
            className="btn sm"
            disabled={accion.guardando}
            onClick={() =>
              hacer(async () => {
                const r = await api.guardarMembresia(m.id, m.version, { nombre: d.nombre.trim(), instrumento: d.instrumento.trim(), contacto: d.contacto.trim() });
                setChoque('choque' in r);
              })
            }
          >
            {t('guardar')}
          </button>
        )}
        <button
          type="button"
          className="btn sm ghost peligro"
          disabled={accion.guardando}
          onClick={async () => {
            if (!(await pedir(t('borrarIntegranteSeguro', { n: m.nombre_mostrar }), { si: t('borrar'), peligro: true }))) return;
            await hacer(() => api.borrarMembresia(m.id));
          }}
        >
          {t('borrar')}
        </button>
        {esLider && (
          <button
            type="button"
            className="btn sm ghost peligro"
            disabled={accion.guardando}
            onClick={async () => {
              if (!(await pedir(t('borrarDatosSeguro', { n: m.nombre_mostrar }), { si: t('borrarDatos'), peligro: true }))) return;
              await hacer(() => api.borrarDatosPersona(m.id));
            }}
          >
            {t('borrarDatos')}
          </button>
        )}
      </div>
      {choque && <p className="aviso" style={{ flexBasis: '100%' }}>{t('choque')}</p>}
      {accion.aviso && <div style={{ flexBasis: '100%' }}>{accion.aviso}</div>}
    </div>
  );
}

function Nuevo({ ministerioId, onListo }: { ministerioId: string; onListo: () => void }) {
  const { t, api } = useApp();
  const [d, setD] = useState<{ tipo?: 'musico' | 'equipo'; nombre: string; instrumento: string; contacto: string }>({ nombre: '', instrumento: '', contacto: '' });
  const accion = useAccion();
  return (
    <form
      className="card abierta stack-sm"
      style={{ marginBottom: 24 }}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!d.tipo || !d.nombre.trim()) return;
        const tipo = d.tipo;
        if (await accion.correr(() => api.crearMembresia(ministerioId, { tipo, nombre: d.nombre.trim(), instrumento: d.instrumento.trim(), contacto: d.contacto.trim() }))) onListo();
      }}
    >
      <h2>{t('nuevoIntegrante')}</h2>
      <div className="field">
        <span>{t('tipo')}</span>
        <Seg
          label={t('tipo')}
          value={d.tipo}
          onChange={(tipo) => setD({ ...d, tipo })}
          options={[
            { v: 'musico', label: t('musico') },
            { v: 'equipo', label: t('tecnico') },
          ]}
        />
      </div>
      <div className="grid2">
        <Field label={t('nombre')}>
          <input value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} required autoFocus />
        </Field>
        <Field label={t('instrumento')}>
          <input value={d.instrumento} onChange={(e) => setD({ ...d, instrumento: e.target.value })} />
        </Field>
        <Field label={t('contacto')}>
          <input type="tel" value={d.contacto} onChange={(e) => setD({ ...d, contacto: e.target.value })} />
        </Field>
      </div>
      {accion.aviso}
      <div className="row">
        <button type="submit" className="btn" disabled={!d.tipo || !d.nombre.trim() || accion.guardando}>
          {t('agregar')}
        </button>
        <button type="button" className="btn ghost" onClick={onListo}>
          {t('cancelar')}
        </button>
      </div>
    </form>
  );
}
