// Entrar (plan, archivo 17): link mágico al correo o Google. En la demo, se entra como una de las cuentas de prueba.
import { useState } from 'react';
import { conEm, Field, Ico, Seg, useAccion, useApp } from './ui';

const DEMO = [
  { correo: 'lider-a@prueba.test', k: 'demoLiderA' },
  { correo: 'coord-a@prueba.test', k: 'demoCoordA' },
  { correo: 'lider-b@prueba.test', k: 'demoLiderB' },
] as const;

export function Entrar({ alEntrar }: { alEntrar: () => void }) {
  const { t, api, lang, setLang } = useApp();
  const [correo, setCorreo] = useState('');
  const [enviado, setEnviado] = useState('');
  const [reenviado, setReenviado] = useState(false);
  const accion = useAccion();

  const entrar = (c: string) =>
    accion.correr(async () => {
      const r = await api.entrarConCorreo(c);
      if (r === 'dentro') alEntrar();
      else setEnviado(c);
    });

  return (
    <div className="pagina">
      <header className="band">
        <div className="wrap band-in">
          <div className="row-between">
            <span className="area-tag">{t('app')}</span>
            <Seg
              label="Idioma"
              value={lang}
              onChange={setLang}
              options={[
                { v: 'es', label: 'ES' },
                { v: 'en', label: 'EN' },
              ]}
            />
          </div>
          <h1>{conEm(t('entrarTitulo'), lang === 'en' ? 'ministry' : 'ministerio')}</h1>
          <div className="band-sub">{t('entrarSub')}</div>
        </div>
      </header>
      <main className="wrap contenido">
        <div className="stack angosto" style={{ maxWidth: 480 }}>
          {api.modo === 'demo' ? (
            <div className="stack-sm">
              <p className="nota">{t('demoAviso')}</p>
              <span className="label">{t('demoComo')}</span>
              {DEMO.map((d) => (
                <button key={d.correo} type="button" className="btn ghost" style={{ justifyContent: 'space-between' }} disabled={accion.guardando} onClick={() => entrar(d.correo)}>
                  {t(d.k)} <span className="muted small">{d.correo}</span>
                </button>
              ))}
              <button type="button" className="link alinear-izq" onClick={api.reiniciar}>
                {t('reiniciarDemo')}
              </button>
            </div>
          ) : enviado ? (
            <div className="stack-sm">
              <p className="aviso-version">{t('revisaCorreo', { c: enviado })}</p>
              {reenviado && <p className="hint" role="status">{t('reenviado')}</p>}
              <div className="row flexwrap">
                <button type="button" className="btn ghost" disabled={accion.guardando} onClick={() => (setEnviado(''), setReenviado(false))}>
                  {t('corregirCorreo')}
                </button>
                <button type="button" className="btn ghost" disabled={accion.guardando} onClick={async () => setReenviado(await entrar(enviado))}>
                  {t('reenviar')}
                </button>
              </div>
            </div>
          ) : (
            <form
              className="stack-sm"
              onSubmit={(e) => {
                e.preventDefault();
                if (correo.trim()) void entrar(correo);
              }}
            >
              <Field label={t('correo')}>
                <input type="email" autoComplete="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} />
              </Field>
              <button type="submit" className="btn" disabled={accion.guardando}>
                {t('entrarCorreo')} <Ico n="flechaDer" />
              </button>
              <button type="button" className="btn ghost" disabled={accion.guardando} onClick={() => accion.correr(() => api.entrarConGoogle())}>
                {t('entrarGoogle')}
              </button>
            </form>
          )}
          {accion.aviso}
        </div>
      </main>
    </div>
  );
}

export function SinMinisterio({ alCrear }: { alCrear: () => void }) {
  const { t, api } = useApp();
  const [nombre, setNombre] = useState('');
  const accion = useAccion();
  return (
    <div className="pagina">
      <header className="band">
        <div className="wrap band-in">
          <span className="area-tag">{t('app')}</span>
          <h1>{t('sinMinisterio')}</h1>
          <div className="band-sub">{t('sinMinisterioSub')}</div>
        </div>
      </header>
      <main className="wrap contenido">
        <form
          className="stack-sm"
          style={{ maxWidth: 480 }}
          onSubmit={async (e) => {
            e.preventDefault();
            if (!nombre.trim()) return;
            if (await accion.correr(() => api.crearMinisterio(nombre.trim()))) alCrear();
          }}
        >
          <Field label={t('nombreMinisterio')}>
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} required />
          </Field>
          <button type="submit" className="btn alinear-izq" disabled={accion.guardando}>
            {t('crearMinisterio')}
          </button>
          {accion.aviso}
          <button
            type="button"
            className="link alinear-izq"
            onClick={async () => {
              await api.salir();
              location.reload();
            }}
          >
            {t('salir')}
          </button>
        </form>
      </main>
    </div>
  );
}
