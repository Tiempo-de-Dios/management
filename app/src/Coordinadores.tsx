// Coordinadores (plan, archivo 21): el líder invita por correo y quita. La cuenta de la persona no se borra.
import { useState } from 'react';
import type { MinisterioFila } from './api';
import { Field, Pagina, useApp, useCarga } from './ui';

export function Coordinadores({ ministerio }: { ministerio: MinisterioFila }) {
  const { t, api } = useApp();
  const { datos, error, recargar } = useCarga(() => api.cuentas(ministerio.id), [ministerio.id]);
  const [correo, setCorreo] = useState('');
  const [err, setErr] = useState('');
  const esLider = ministerio.rol === 'lider';

  return (
    <Pagina area="lav" tag={t('coordinadoresTag')} titulo={ministerio.nombre} sub={<span>{t('coordinadoresSub')}</span>}>
      <div className="stack" style={{ maxWidth: 640 }}>
        {(error || err) && <p className="aviso">{t('error', { m: error || err })}</p>}
        <section className="card">
          {!datos ? (
            <p className="muted">{t('cargando')}</p>
          ) : (
            datos.map((c) => (
              <div className="persona" key={c.user_id}>
                <div className="quien">
                  <b>{c.correo ?? c.user_id}</b>
                  <span>{c.rol === 'lider' ? t('rolLider') : t('rolCoordinador')}</span>
                </div>
                {esLider && c.rol === 'coordinador' && (
                  <button
                    type="button"
                    className="btn sm ghost peligro"
                    onClick={async () => {
                      await api.quitarCoordinador(ministerio.id, c.user_id);
                      recargar();
                    }}
                  >
                    {t('quitar')}
                  </button>
                )}
              </div>
            ))
          )}
        </section>
        {esLider ? (
          <form
            className="row"
            onSubmit={async (e) => {
              e.preventDefault();
              setErr('');
              try {
                await api.invitarCoordinador(ministerio.id, correo.trim());
                setCorreo('');
                recargar();
              } catch (x) {
                setErr((x as Error).message);
              }
            }}
          >
            <Field label={t('correoCoordinador')}>
              <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} required />
            </Field>
            <button type="submit" className="btn" style={{ alignSelf: 'flex-end' }}>
              {t('invitar')}
            </button>
          </form>
        ) : (
          <p className="nota">{t('soloLider')}</p>
        )}
      </div>
    </Pagina>
  );
}
