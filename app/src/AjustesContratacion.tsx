// "Ajustes › Contratación" (plan, punto 20): lo que cada ministerio configura una vez.
import { useId, useState } from 'react';
import { todoDelMinisterio, type MinisterioFila } from './api';
import {
  aCentavos,
  ANEXO,
  CAMBIOS,
  condicionesDe,
  cuandoTexto,
  dinero,
  EJEMPLOS,
  modoDe,
  nuncaSale,
  ordenarClausulas,
  TEMAS,
  temaDe,
  type Ajustes,
  type ClausulaContrato,
  type Cuando,
  type Cuota,
  type Hecho,
  type ModoClausula,
  type Tarifa,
  type Tema,
} from './contratacion';
import type { Clave, T } from './i18n';
import { bajar, datosDeTodo, pdfDeTodo } from './pdf';
import { Field, Ico, Pagina, Seg, useApp, useCarga, useConfirmar } from './ui';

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
const opcionTxt = (t: T, h: Hecho) =>
  h.startsWith('sonido_')
    ? t(h === 'sonido_lugar' ? 'k_delLugar' : 'k_delMinisterio')
    : h.endsWith('_organizador')
      ? t('p_organizador')
      : h.endsWith('_ministerio')
        ? t('p_ministerio')
        : t(`o_${h}` as Clave);
const minuscula = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);

/** La frase "Sale en los contratos donde…", armada con lo que pide la cláusula. */
export function cuandoSaleTxt(t: T, aplica: Hecho[]) {
  const modo = modoDe(aplica);
  if (modo !== 'cuando') return t(modo === 'siempre' ? 'a_saleSiempre' : 'a_saleAMano');
  const c = condicionesDe(aplica);
  return t('a_saleCuando', { x: c.map((h) => minuscula(t(`h_${h}`))).join(t('a_y')) }) + (c.length > 1 ? ` ${t('a_todasALaVez')}` : '');
}

type Editable = Pick<ClausulaContrato, 'titulo' | 'texto' | 'aplica'> & Partial<ClausulaContrato>;

/** La lista se lee de un vistazo; se abre una sola cláusula a la vez. */
function Clausulas({ ministerioId, clausulas, ajustes, recargar }: { ministerioId: string; clausulas: ClausulaContrato[]; ajustes: Ajustes; recargar: () => void }) {
  const { t } = useApp();
  const [abierta, setAbierta] = useState<string | null>(null);
  const [nueva, setNueva] = useState<{ c: Editable; n: number } | null>(null);
  const usados = new Set(clausulas.map((c) => c.titulo));
  const cerrar = () => (setAbierta(null), setNueva(null));
  const listo = () => (cerrar(), recargar());
  // Cada "nueva" o "Usar este ejemplo" abre un formulario nuevo (antes el segundo ejemplo no reemplazaba al primero).
  const abrirNueva = (c: Editable) => (setAbierta(null), setNueva({ c, n: (nueva?.n ?? 0) + 1 }));
  const fijas = [...(ajustes.texto_repertorio.trim() ? ['Repertorio'] : []), CAMBIOS.titulo, ANEXO.titulo];
  return (
    <section className="card stack-sm">
      <h2>{t('a_clausulas')}</h2>
      <p className="small muted">{t('a_clausulasSub')}</p>
      {clausulas.length > 0 && (
        <ul className="lista-clausulas">
          {ordenarClausulas(clausulas).map((c) =>
            abierta === c.id ? (
              <li key={c.id}>
                <ClausulaForma key={`${c.id}:${c.version}`} ministerioId={ministerioId} c={c} recargar={listo} onCerrar={cerrar} />
              </li>
            ) : (
              <li key={c.id} className="row-between clausula-fila">
                <span className="stack-xs">
                  <b>{c.titulo}</b>
                  <span className="hint">{cuandoSaleTxt(t, c.aplica)}</span>
                  {nuncaSale(c.aplica) && <span className="aviso">{t('a_nuncaSale')}</span>}
                </span>
                <button type="button" className="btn ghost" onClick={() => (setNueva(null), setAbierta(c.id))}>
                  {t('a_editar')}
                </button>
              </li>
            ),
          )}
        </ul>
      )}
      <p className="hint">{t('a_fijas', { x: fijas.join(' · ') })}</p>
      {nueva ? (
        <ClausulaForma key={nueva.n} ministerioId={ministerioId} c={nueva.c} recargar={listo} onCerrar={cerrar} />
      ) : (
        <button type="button" className="btn ghost alinear-izq" onClick={() => abrirNueva({ titulo: '', texto: '', aplica: [] })}>
          <Ico n="mas" /> {t('a_nuevaClausula')}
        </button>
      )}
      <details className="avanzado">
        <summary>{t('a_ejemplos')}</summary>
        <p className="aviso">{t('a_abogado')}</p>
        <ul className="lista-clausulas">
          {EJEMPLOS.filter((e) => !usados.has(e.titulo)).map((e) => (
            <li key={e.titulo} className="stack-xs">
              <span>
                <b>{e.titulo}</b> <span className="hint">{e.texto}</span>
              </span>
              <span className="row-between">
                <span className="hint">{cuandoSaleTxt(t, e.aplica)}</span>
                <button type="button" className="link" onClick={() => abrirNueva({ ...e })}>
                  + {t('a_usarEjemplo')}
                </button>
              </span>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}

function ClausulaForma({ ministerioId, c, recargar, onCerrar }: { ministerioId: string; c: Editable; recargar: () => void; onCerrar: () => void }) {
  const { t, api } = useApp();
  const { pedir, ventana } = useConfirmar();
  const nombre = useId();
  const [v, setV] = useState(c);
  const [modo, setModo] = useState<ModoClausula>(modoDe(c.aplica));
  // Una respuesta por tema; si una cláusula vieja traía dos, se queda la primera (y se avisa abajo).
  const [cond, setCond] = useState<Partial<Record<Tema, Hecho>>>(() => {
    const r: Partial<Record<Tema, Hecho>> = {};
    for (const h of condicionesDe(c.aplica)) r[temaDe(h)!] ??= h;
    return r;
  });
  const [aviso, setAviso] = useState('');
  const aplica: Hecho[] = modo === 'siempre' ? ['siempre'] : modo === 'a_mano' ? [] : TEMAS.flatMap((x) => (cond[x.tema] ? [cond[x.tema]!] : []));
  const sinRespuesta = modo === 'cuando' && !aplica.length;
  const guardar = async () => {
    const r = await api.guardarClausula(ministerioId, c.id ?? null, c.version ?? null, { titulo: v.titulo.trim(), texto: v.texto, aplica });
    if (r.choque) setAviso(t('choque'));
    else if (r.error) setAviso(t('m_noSeGuardo'));
    else recargar();
  };
  return (
    <div className="stack-xs clausula-forma">
      {ventana}
      <Field label={t('a_tituloClausula')}>
        <input value={v.titulo} onChange={(e) => setV({ ...v, titulo: e.target.value })} />
      </Field>
      <Field label={t('a_textoClausula')} hint={t('a_variables')}>
        <textarea value={v.texto} onChange={(e) => setV({ ...v, texto: e.target.value })} />
      </Field>
      <div className="field">
        <span>{t('a_cuandoAplica')}</span>
        <div className="stack-xs">
          {(['siempre', 'cuando', 'a_mano'] as const).map((m) => (
            <label className="check" key={m}>
              <input type="radio" name={nombre} checked={modo === m} onChange={() => setModo(m)} />
              <span>{t(`a_modo_${m}`)}</span>
            </label>
          ))}
        </div>
        {modo === 'cuando' && (
          <div className="temas-clausula">
            {TEMAS.map((x) => (
              <div className="tema-fila" key={x.tema}>
                <span className="small">{temaTxt(t, x.tema)}</span>
                <Seg<Hecho | ''>
                  label={temaTxt(t, x.tema)}
                  value={cond[x.tema] ?? ''}
                  onChange={(h) => setCond({ ...cond, [x.tema]: h || undefined })}
                  options={[{ v: '', label: t('a_daIgual') }, ...x.hechos.map((h) => ({ v: h, label: opcionTxt(t, h) }))]}
                />
              </div>
            ))}
          </div>
        )}
        <span className="frase-clausula">{sinRespuesta ? t('a_eligeUna') : cuandoSaleTxt(t, aplica)}</span>
        {nuncaSale(c.aplica) && <span className="aviso">{t('a_nuncaSale')}</span>}
      </div>
      {aviso && <p className="aviso">{aviso}</p>}
      <div className="row flexwrap">
        <button type="button" className="btn" disabled={!v.titulo.trim() || !v.texto.trim() || sinRespuesta} onClick={guardar}>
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
