// "Ajustes › Contratación" (plan, punto 20): lo que cada ministerio configura una vez.
import { useState } from 'react';
import { todoDelMinisterio, type MinisterioFila } from './api';
import {
  aCentavos,
  ANEXO,
  CAMBIOS,
  condicionesDe,
  cuandoTexto,
  dinero,
  EJEMPLOS,
  lugarDe,
  nuncaSale,
  ordenarClausulas,
  TEMAS,
  type Ajustes,
  type ClausulaContrato,
  type Cuando,
  type Cuota,
  type Hecho,
  type Tarifa,
  type Tema,
} from './contratacion';
import type { T } from './i18n';
import { bajar, datosDeTodo, pdfDeTodo } from './pdf';
import { Field, Ico, Pagina, useApp, useCarga, useConfirmar } from './ui';

export function AjustesContratacion({ ministerio }: { ministerio: MinisterioFila }) {
  const { t, api } = useApp();
  const { datos, error, recargar } = useCarga(
    () => Promise.all([api.ajustesContratacion(ministerio.id), api.tarifas(ministerio.id), api.clausulasContrato(ministerio.id)]),
    [ministerio.id],
  );
  return (
    <Pagina area="sol" tag={t('ajustesTag')} titulo={t('ajustesContratacion')}>
      {error && <p className="aviso">{t('error', { m: error })}</p>}
      {!datos ? (
        <p className="muted">{t('cargando')}</p>
      ) : (
        <div className="dos-col">
          <FormaAjustes key={datos[0].version ?? 0} ministerioId={ministerio.id} a={datos[0]} recargar={recargar} />
          <div className="stack">
            <Tarifas ministerioId={ministerio.id} tarifas={datos[1]} recargar={recargar} />
            <Clausulas ministerioId={ministerio.id} clausulas={datos[2]} ajustes={datos[0]} recargar={recargar} />
            <DescargarTodo ministerio={ministerio} />
          </div>
        </div>
      )}
    </Pagina>
  );
}

const CUANDOS: Cuando[] = ['al_firmar', 'dias_antes', 'dia_evento', 'al_terminar'];

function FormaAjustes({ ministerioId, a, recargar }: { ministerioId: string; a: Ajustes; recargar: () => void }) {
  const { t, api } = useApp();
  const [v, setV] = useState(a);
  const [aviso, setAviso] = useState('');
  const suma = v.plan_pagos.reduce((s, c) => s + (Number(c.porcentaje) || 0), 0);
  const ponerCuota = (i: number, c: Partial<Cuota>) => setV({ ...v, plan_pagos: v.plan_pagos.map((x, j) => (j === i ? limpiar({ ...x, ...c }) : x)) });
  const guardar = async () => {
    const { version: _v, ...resto } = v;
    const r = await api.guardarAjustesContratacion(ministerioId, a.version, resto);
    if (r.choque) setAviso(t('choque'));
    else if (r.error) setAviso(t(r.motivo === 'plan' ? 'a_planNoSuma' : r.motivo === 'url' ? 'a_urlNoValida' : 'm_noSeGuardo'));
    else recargar();
  };
  return (
    <section className="card stack-sm">
      <h2>{t('ajustesContratacion')}</h2>
      <label className="check strong">
        <input type="checkbox" checked={v.encendida} onChange={(e) => setV({ ...v, encendida: e.target.checked })} />
        <span>{t('a_encendida')}</span>
      </label>
      <Field label={t('a_iva')} hint={t('a_ivaSub')}>
        <input value={v.texto_iva} onChange={(e) => setV({ ...v, texto_iva: e.target.value })} />
      </Field>
      <Field label={t('a_incluye')}>
        <textarea value={v.texto_incluye} onChange={(e) => setV({ ...v, texto_incluye: e.target.value })} />
      </Field>
      <Field label={t('a_aviso')} hint={t('k_opcional')}>
        <input type="url" value={v.url_aviso_privacidad} placeholder="https://" onChange={(e) => setV({ ...v, url_aviso_privacidad: e.target.value.trim() })} />
      </Field>
      <div className="field">
        <span>{t('a_plan')}</span>
        {v.plan_pagos.map((c, i) => (
          <div className="row flexwrap" key={i}>
            <input className="corto" type="number" min={1} max={100} aria-label="%" value={c.porcentaje} onChange={(e) => ponerCuota(i, { porcentaje: Number(e.target.value) })} />
            <span>%</span>
            <select value={c.cuando} onChange={(e) => ponerCuota(i, { cuando: e.target.value as Cuando })}>
              {CUANDOS.map((k) => (
                <option key={k} value={k}>
                  {k === 'dias_antes' && !c.dias ? 'Días antes del evento' : cuandoTexto({ cuando: k, dias: c.dias })}
                </option>
              ))}
            </select>
            {c.cuando === 'dias_antes' && <input className="corto" type="number" min={1} aria-label={t('a_dias')} value={c.dias ?? ''} onChange={(e) => ponerCuota(i, { dias: Number(e.target.value) })} />}
            {v.plan_pagos.length > 1 && (
              <button type="button" className="link" onClick={() => setV({ ...v, plan_pagos: v.plan_pagos.filter((_, j) => j !== i) })}>
                {t('borrar')}
              </button>
            )}
          </div>
        ))}
        <span className={suma === 100 ? 'hint' : 'aviso'}>{t('a_suma', { n: suma })}</span>
        <button type="button" className="link alinear-izq" onClick={() => setV({ ...v, plan_pagos: [...v.plan_pagos, { porcentaje: 0, cuando: 'al_terminar' }] })}>
          + {t('a_agregarCuota')}
        </button>
      </div>
      <label className="check">
        <input type="checkbox" checked={v.parte_ministerio} onChange={(e) => setV({ ...v, parte_ministerio: e.target.checked })} />
        <span>
          {t('a_parte')}
          <br />
          <span className="hint">{t('a_parteSub')}</span>
        </span>
      </label>
      <Field label={t('a_repertorio')} hint={t('a_repertorioSub')}>
        <textarea value={v.texto_repertorio} onChange={(e) => setV({ ...v, texto_repertorio: e.target.value })} />
      </Field>
      {aviso && <p className="aviso">{aviso}</p>}
      <button type="button" className="btn alinear-izq" disabled={suma !== 100} onClick={guardar}>
        {t('guardar')}
      </button>
    </section>
  );
}

/** `dias` solo va con "días antes" (el servidor lo revisa). */
const limpiar = (c: Cuota): Cuota => (c.cuando === 'dias_antes' ? c : { porcentaje: c.porcentaje, cuando: c.cuando });

function Tarifas({ ministerioId, tarifas, recargar }: { ministerioId: string; tarifas: Tarifa[]; recargar: () => void }) {
  const { t } = useApp();
  const [nueva, setNueva] = useState(false);
  return (
    <section className="card stack-sm">
      <h2>{t('a_tarifas')}</h2>
      <p className="small muted">{t('a_tarifasSub')}</p>
      {tarifas.map((x) => (
        <TarifaForma key={`${x.id}:${x.version}`} ministerioId={ministerioId} tarifa={x} recargar={recargar} />
      ))}
      {nueva ? (
        <TarifaForma ministerioId={ministerioId} recargar={() => (setNueva(false), recargar())} />
      ) : (
        <button type="button" className="btn ghost alinear-izq" onClick={() => setNueva(true)}>
          <Ico n="mas" /> {t('a_nuevaTarifa')}
        </button>
      )}
    </section>
  );
}

function TarifaForma({ ministerioId, tarifa, recargar }: { ministerioId: string; tarifa?: Tarifa; recargar: () => void }) {
  const { t, api } = useApp();
  const { pedir, ventana } = useConfirmar();
  const [nombre, setNombre] = useState(tarifa?.nombre ?? '');
  const [filas, setFilas] = useState(() => (tarifa?.filas ?? []).map((f) => ({ personas: String(f.personas), precio: String(f.por_persona / 100) })));
  const [aviso, setAviso] = useState('');
  const guardar = async () => {
    const limpias = filas.filter((f) => f.personas || f.precio).map((f) => ({ personas: Number(f.personas), por_persona: aCentavos(f.precio) }));
    if (limpias.some((f) => !Number.isInteger(f.personas) || f.personas < 1 || f.por_persona == null)) return setAviso(t('a_filasNoValidas'));
    const r = await api.guardarTarifa(ministerioId, tarifa?.id ?? null, tarifa?.version ?? null, { nombre: nombre.trim(), filas: limpias as never });
    if (r.choque) setAviso(t('choque'));
    else if (r.error) setAviso(t(r.motivo === 'filas' ? 'a_filasNoValidas' : 'm_noSeGuardo'));
    else recargar();
  };
  return (
    <div className="stack-xs tarifa">
      {ventana}
      <Field label={t('a_nombreTarifa')}>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder={t('a_nombreTarifaEj')} />
      </Field>
      <table className="tabla tabla-tarifa">
        <thead>
          <tr>
            <th>{t('k_personas')}</th>
            <th>{t('a_porPersona')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i}>
              <td>
                <input className="corto" type="number" min={1} value={f.personas} aria-label={t('k_personas')} onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, personas: e.target.value } : x)))} />
              </td>
              <td>
                <input inputMode="decimal" value={f.precio} aria-label={t('a_porPersona')} onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, precio: e.target.value } : x)))} />
                {aCentavos(f.precio) != null && <span className="hint"> {dinero(aCentavos(f.precio)!)}</span>}
              </td>
              <td>
                <button type="button" className="link" aria-label={t('borrar')} onClick={() => setFilas(filas.filter((_, j) => j !== i))}>
                  <Ico n="x" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" className="link alinear-izq" onClick={() => setFilas([...filas, { personas: '', precio: '' }])}>
        + {t('a_agregarFila')}
      </button>
      {aviso && <p className="aviso">{aviso}</p>}
      <div className="row flexwrap">
        <button type="button" className="btn" disabled={!nombre.trim()} onClick={guardar}>
          {t('guardar')}
        </button>
        {tarifa && (
          <button
            type="button"
            className="btn ghost"
            onClick={async () => {
              if (!(await pedir(t('a_borrarTarifaSeguro'), { si: t('borrar'), peligro: true }))) return;
              await api.borrarTarifa(tarifa.id);
              recargar();
            }}
          >
            <Ico n="basura" /> {t('borrar')}
          </button>
        )}
      </div>
    </div>
  );
}

export const temaTxt = (t: T, x: Tema) =>
  t(x === 'sonido' ? 'k_sonido' : x === 'misa' || x === 'pago' || x === 'dias' ? `tema_${x}` : `rubro_${x}`);
const minuscula = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
/** "Si hay misa", "Si el organizador cubre el hospedaje"… */
const siTxt = (t: T, h: Hecho) => t('a_si', { x: minuscula(t(`h_${h}`)) });

type Lugar = Hecho | 'a_mano';
type Abierta = { id: string } | { nueva: Lugar; ejemplo?: { titulo: string; texto: string }; n: number } | null;

/** "Lo que dice el contrato": cada cláusula vive bajo la respuesta que la activa. Dónde la escribes es cuándo sale. */
function Clausulas({ ministerioId, clausulas, ajustes, recargar }: { ministerioId: string; clausulas: ClausulaContrato[]; ajustes: Ajustes; recargar: () => void }) {
  const { t } = useApp();
  const [abierta, setAbierta] = useState<Abierta>(null);
  const usados = new Set(clausulas.map((c) => c.titulo));
  const cerrar = () => setAbierta(null);
  const listo = () => (cerrar(), recargar());
  const n = abierta && 'nueva' in abierta ? abierta.n + 1 : 1; // cada "Agregar" abre un formulario nuevo
  const fijas = [...(ajustes.texto_repertorio.trim() ? ['Repertorio'] : []), CAMBIOS.titulo, ANEXO.titulo];

  const bloque = ({ lugar, etiqueta }: { lugar: Lugar; etiqueta?: string }) => {
    const aqui = ordenarClausulas(clausulas).filter((c) => lugarDe(c.aplica) === lugar);
    const ejemplos = EJEMPLOS.filter((e) => lugarDe(e.aplica) === lugar && !usados.has(e.titulo));
    const nuevaAqui = abierta && 'nueva' in abierta && abierta.nueva === lugar ? abierta : null;
    return (
      <div className="lugar-clausula">
        {etiqueta && <span className="small">{etiqueta}</span>}
        <div className="stack-xs">
          {aqui.map((c) =>
            abierta && 'id' in abierta && abierta.id === c.id ? (
              <ClausulaForma key={`${c.id}:${c.version}`} ministerioId={ministerioId} c={c} recargar={listo} onCerrar={cerrar} />
            ) : (
              <div key={c.id} className="row-between clausula-fila">
                <span>
                  <b>{c.titulo}</b>
                  {condicionesDe(c.aplica).length > 1 && <span className="hint"> · {t('a_tambienPide', { x: condicionesDe(c.aplica).filter((h) => h !== lugar).map((h) => minuscula(t(`h_${h}`))).join(', ') })}</span>}
                  {nuncaSale(c.aplica) && <span className="aviso">{t('a_nuncaSale')}</span>}
                </span>
                <button type="button" className="link" onClick={() => setAbierta({ id: c.id })}>
                  {t('a_editar')}
                </button>
              </div>
            ),
          )}
          {nuevaAqui ? (
            <ClausulaForma
              key={nuevaAqui.n}
              ministerioId={ministerioId}
              c={{ titulo: nuevaAqui.ejemplo?.titulo ?? '', texto: nuevaAqui.ejemplo?.texto ?? '', aplica: lugar === 'a_mano' ? [] : [lugar] }}
              deEjemplo={!!nuevaAqui.ejemplo}
              recargar={listo}
              onCerrar={cerrar}
            />
          ) : (
            <span className="row flexwrap acciones-lugar">
              <button type="button" className="link" onClick={() => setAbierta({ nueva: lugar, n })}>
                + {t('a_agregar')}
              </button>
              {ejemplos.map((e) => (
                <button type="button" className="link" key={e.titulo} onClick={() => setAbierta({ nueva: lugar, ejemplo: e, n })}>
                  {t('a_usarEjemploX', { x: e.titulo })}
                </button>
              ))}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <section className="card stack-sm">
      <h2>{t('a_clausulas')}</h2>
      <p className="small muted">{t('a_clausulasSub')}</p>
      <div className="tema-contrato">
        <h3>{t('a_enTodos')}</h3>
        {bloque({ lugar: 'siempre' })}
        <p className="hint">{t('a_fijas', { x: fijas.join(' · ') })}</p>
      </div>
      {TEMAS.map((x) => (
        <div className="tema-contrato" key={x.tema}>
          <h3>{temaTxt(t, x.tema)}</h3>
          {x.hechos.map((h) => (
            <div key={h}>{bloque({ lugar: h, etiqueta: siTxt(t, h) })}</div>
          ))}
        </div>
      ))}
      <div className="tema-contrato">
        <h3>{t('a_lasPongoYo')}</h3>
        <p className="hint">{t('a_lasPongoYoSub')}</p>
        {bloque({ lugar: 'a_mano' })}
      </div>
    </section>
  );
}

/** Solo título y texto: el lugar donde se escribió ya dice cuándo sale. */
function ClausulaForma({ ministerioId, c, deEjemplo, recargar, onCerrar }: { ministerioId: string; c: Editable; deEjemplo?: boolean; recargar: () => void; onCerrar: () => void }) {
  const { t, api } = useApp();
  const { pedir, ventana } = useConfirmar();
  const [v, setV] = useState(c);
  const [aviso, setAviso] = useState('');
  const guardar = async () => {
    const r = await api.guardarClausula(ministerioId, c.id ?? null, c.version ?? null, { titulo: v.titulo.trim(), texto: v.texto, aplica: c.aplica });
    if (r.choque) setAviso(t('choque'));
    else if (r.error) setAviso(t('m_noSeGuardo'));
    else recargar();
  };
  return (
    <div className="stack-xs clausula-forma">
      {ventana}
      {deEjemplo && <p className="aviso">{t('a_abogado')}</p>}
      <Field label={t('a_tituloClausula')}>
        <input value={v.titulo} onChange={(e) => setV({ ...v, titulo: e.target.value })} />
      </Field>
      <Field label={t('a_textoClausula')} hint={t('a_variables')}>
        <textarea value={v.texto} onChange={(e) => setV({ ...v, texto: e.target.value })} />
      </Field>
      {aviso && <p className="aviso">{aviso}</p>}
      <div className="row flexwrap">
        <button type="button" className="btn" disabled={!v.titulo.trim() || !v.texto.trim()} onClick={guardar}>
          {t('guardar')}
        </button>
        <button type="button" className="btn ghost" onClick={onCerrar}>
          {t('cancelar')}
        </button>
        {c.id && (
          <button
            type="button"
            className="btn ghost"
            onClick={async () => {
              if (!(await pedir(t('a_borrarClausulaSeguro'), { si: t('borrar'), peligro: true }))) return;
              await api.borrarClausula(c.id!);
              recargar();
            }}
          >
            <Ico n="basura" /> {t('borrar')}
          </button>
        )}
      </div>
    </div>
  );
}

type Editable = Pick<ClausulaContrato, 'titulo' | 'texto' | 'aplica'> & Partial<ClausulaContrato>;

/** "Descargar todo" (R9): un PDF con todas las cotizaciones y contratos, y un .json con los datos. Se arma aquí, en el navegador. */
function DescargarTodo({ ministerio }: { ministerio: MinisterioFila }) {
  const { t, api } = useApp();
  const [estado, setEstado] = useState<'' | 'preparando' | 'nada'>('');
  const descargar = async () => {
    setEstado('preparando');
    try {
      const todo = await todoDelMinisterio(api, ministerio.id);
      const docs = todo.contrataciones.flatMap((c) => c.documentos);
      const base = ministerio.nombre.trim().replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase() || 'ministerio';
      const fecha = new Date().toISOString().slice(0, 10);
      bajar(datosDeTodo({ ministerio: { id: ministerio.id, nombre: ministerio.nombre }, descargado_en: new Date().toISOString(), ...todo }), `${base}-contratacion-${fecha}.json`);
      if (!docs.length) return setEstado('nada');
      bajar(await pdfDeTodo(docs, { nombre: ministerio.nombre, logo: ministerio.marca?.logo, principal: ministerio.marca?.principal }), `${base}-documentos-${fecha}.pdf`);
      setEstado('');
    } catch (e) {
      setEstado('');
      alert(t('error', { m: (e as Error).message }));
    }
  };
  return (
    <section className="card stack-sm">
      <h2>{t('a_descargarTodo')}</h2>
      <p className="small muted">{t('a_descargarTodoSub')}</p>
      <button type="button" className="btn ghost alinear-izq" disabled={estado === 'preparando'} onClick={descargar}>
        {estado === 'preparando' ? t('a_preparando') : t('a_descargarTodo')}
      </button>
      {estado === 'nada' && <p className="hint">{t('a_nadaQueDescargar')}</p>}
    </section>
  );
}
