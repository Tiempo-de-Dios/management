// "Ajustes › Contratación" (plan, punto 20): lo que cada ministerio configura una vez.
import { useState } from 'react';
import { todoDelMinisterio, type MinisterioFila } from './api';
import {
  aCentavos,
  ANEXO,
  aplicaDe,
  CAMBIOS,
  condicionesDe,
  cuandoTexto,
  dinero,
  EJEMPLOS,
  ordenarClausulas,
  renglonesDe,
  VA_EN,
  vaEnDe,
  type Ajustes,
  type ClausulaContrato,
  type Cuando,
  type Cuota,
  type Hecho,
  type ParteSonido,
  type Quien,
  type Renglon,
  type Rubro,
  type Tarifa,
  type Tema,
  type VaEn,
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
            <QuienPone key={`qp:${datos[0].version ?? 0}`} ministerioId={ministerio.id} a={datos[0]} recargar={recargar} />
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
    const { version: _v, quien_pone: _q, ...resto } = v; // "¿Quién pone qué?" se guarda en su tarjeta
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

/** El nombre de un renglón en pantalla: los fijos con i18n, los propios como los escribió el ministerio. */
export const nombreRenglon = (t: T, r: Renglon) =>
  r.grupo === 'sonido' ? t(`rp_${r.id as ParteSonido}`) : r.grupo === 'logistica' ? t(`rubro_${r.id as Rubro}`) : r.nombre;
export const GRUPOS = ['sonido', 'logistica', 'propio'] as const;
export const grupoTxt = (t: T, g: Renglon['grupo']) => t(g === 'sonido' ? 'qp_sonido' : g === 'logistica' ? 'qp_logistica' : 'qp_propios');

/** "¿Quién pone qué? (lo normal)": un renglón por cosa; Depende = cada evento lo decide. */
function QuienPone({ ministerioId, a, recargar }: { ministerioId: string; a: Ajustes; recargar: () => void }) {
  const { t, api } = useApp();
  const [v, setV] = useState(a.quien_pone);
  const [nuevo, setNuevo] = useState('');
  const [aviso, setAviso] = useState('');
  const renglones = renglonesDe({ ...a, quien_pone: v });
  const poner = (id: string, q: Exclude<Quien, null> | 'depende') =>
    setV((x) => {
      const normal = { ...x.normal };
      if (q === 'depende') delete normal[id];
      else normal[id] = q;
      return { ...x, normal };
    });
  const agregar = () => {
    const nombre = nuevo.trim();
    if (!nombre) return;
    setV((x) => ({ ...x, extra: [...x.extra, { id: `x_${Date.now().toString(36)}`, nombre }] }));
    setNuevo('');
  };
  const quitar = (id: string) => {
    setV((x) => {
      const { [id]: _, ...normal } = x.normal;
      return { normal, extra: x.extra.filter((r) => r.id !== id) };
    });
  };
  const guardar = async () => {
    const r = await api.guardarAjustesContratacion(ministerioId, a.version, { quien_pone: v });
    if (r.choque) setAviso(t('choque'));
    else if (r.error) setAviso(t('m_noSeGuardo'));
    else recargar();
  };
  return (
    <section className="card stack-sm">
      <h2>{t('qp_ajustesTitulo')}</h2>
      <p className="small muted">{t('qp_ajustesSub')}</p>
      {GRUPOS.map((g) => (
        <div className="stack-xs" key={g}>
          <h3>{grupoTxt(t, g)}</h3>
          {renglones
            .filter((r) => r.grupo === g)
            .map((r) => (
              <div className="renglon-pone" key={r.id}>
                <span>{nombreRenglon(t, r)}</span>
                <span className="row">
                  <Seg
                    label={nombreRenglon(t, r)}
                    value={v.normal[r.id] ?? 'depende'}
                    onChange={(q) => poner(r.id, q)}
                    options={[
                      { v: 'ministerio', label: t('qp_nosotros') },
                      { v: 'organizador', label: t('qp_organizador') },
                      { v: 'no_aplica', label: t('k_noAplica') },
                      { v: 'depende', label: t('qp_depende') },
                    ]}
                  />
                  {g === 'propio' && (
                    <button type="button" className="link" aria-label={t('borrar')} onClick={() => quitar(r.id)}>
                      <Ico n="x" />
                    </button>
                  )}
                </span>
              </div>
            ))}
          {g === 'propio' && (
            <form
              className="row flexwrap"
              onSubmit={(e) => {
                e.preventDefault();
                agregar();
              }}
            >
              <input value={nuevo} maxLength={80} placeholder={t('qp_nombreRenglon')} aria-label={t('qp_nombreRenglon')} onChange={(e) => setNuevo(e.target.value)} />
              <button type="submit" className="btn ghost" disabled={!nuevo.trim()}>
                <Ico n="mas" /> {t('qp_agregarRenglon')}
              </button>
            </form>
          )}
        </div>
      ))}
      {aviso && <p className="aviso">{aviso}</p>}
      <button type="button" className="btn alinear-izq" onClick={guardar}>
        {t('guardar')}
      </button>
    </section>
  );
}

const VA_TXT: Record<VaEn, Clave> = { siempre: 'va_siempre', misa: 'va_misa', anticipo: 'va_anticipo', donativo: 'va_donativo', a_mano: 'va_a_mano' };
/** "Hospedaje (el organizador cubre el hospedaje)"… para una cláusula de antes, que no tiene "Va en". */
const condicionVieja = (t: T, aplica: Hecho[]) => condicionesDe(aplica).map((h) => minuscula(t(`h_${h}`))).join(' y ');

type Abierta = { id: string } | { ejemplo?: { titulo: string; texto: string; aplica: Hecho[] }; n: number } | null;

/** "Texto del contrato": una lista corta; cada cláusula con su "Va en". */
function Clausulas({ ministerioId, clausulas, ajustes, recargar }: { ministerioId: string; clausulas: ClausulaContrato[]; ajustes: Ajustes; recargar: () => void }) {
  const { t } = useApp();
  const [abierta, setAbierta] = useState<Abierta>(null);
  const usados = new Set(clausulas.map((c) => c.titulo));
  const cerrar = () => setAbierta(null);
  const listo = () => (cerrar(), recargar());
  const n = abierta && 'n' in abierta ? abierta.n + 1 : 1; // cada "Agregar" abre un formulario nuevo
  const fijas = [...(ajustes.texto_repertorio.trim() ? ['Repertorio'] : []), CAMBIOS.titulo, ANEXO.titulo];
  const nueva = abierta && 'n' in abierta ? abierta : null;
  const ejemplos = EJEMPLOS.filter((e) => !usados.has(e.titulo));

  return (
    <section className="card stack-sm">
      <h2>{t('a_textoContrato')}</h2>
      <p className="small muted">{t('a_textoContratoSub')}</p>
      <div className="stack-xs">
        {ordenarClausulas(clausulas).map((c) => {
          const va = vaEnDe(c.aplica);
          return abierta && 'id' in abierta && abierta.id === c.id ? (
            <ClausulaForma key={`${c.id}:${c.version}`} ministerioId={ministerioId} c={c} recargar={listo} onCerrar={cerrar} />
          ) : (
            <div key={c.id} className="row-between clausula-fila">
              <span>
                <b>{c.titulo}</b>
                <span className={va ? 'hint' : 'aviso'}> · {va ? t(VA_TXT[va]) : t('a_vaEnVieja', { x: condicionVieja(t, c.aplica) })}</span>
              </span>
              <button type="button" className="link" onClick={() => setAbierta({ id: c.id })}>
                {t('a_editar')}
              </button>
            </div>
          );
        })}
      </div>
      <p className="hint">{t('a_fijas', { x: fijas.join(' · ') })}</p>
      {nueva ? (
        <ClausulaForma
          key={nueva.n}
          ministerioId={ministerioId}
          c={{ titulo: nueva.ejemplo?.titulo ?? '', texto: nueva.ejemplo?.texto ?? '', aplica: nueva.ejemplo?.aplica ?? ['siempre'] }}
          deEjemplo={!!nueva.ejemplo}
          recargar={listo}
          onCerrar={cerrar}
        />
      ) : (
        <span className="row flexwrap acciones-lugar">
          <button type="button" className="link" onClick={() => setAbierta({ n })}>
            + {t('a_agregar')}
          </button>
          {ejemplos.map((e) => (
            <button type="button" className="link" key={e.titulo} onClick={() => setAbierta({ ejemplo: e, n })}>
              {t('a_usarEjemploX', { x: e.titulo })}
            </button>
          ))}
        </span>
      )}
    </section>
  );
}

/** Título, texto y "Va en". Una cláusula de antes conserva su condición hasta que elijas otra. */
function ClausulaForma({ ministerioId, c, deEjemplo, recargar, onCerrar }: { ministerioId: string; c: Editable; deEjemplo?: boolean; recargar: () => void; onCerrar: () => void }) {
  const { t, api } = useApp();
  const { pedir, ventana } = useConfirmar();
  const [v, setV] = useState(c);
  const [aviso, setAviso] = useState('');
  const va = vaEnDe(v.aplica);
  const guardar = async () => {
    const r = await api.guardarClausula(ministerioId, c.id ?? null, c.version ?? null, { titulo: v.titulo.trim(), texto: v.texto, aplica: v.aplica });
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
      <Field label={t('a_vaEn')} hint={va ? undefined : t('a_vaEnViejaSub')}>
        <select value={va ?? ''} onChange={(e) => setV({ ...v, aplica: aplicaDe(e.target.value as VaEn) })}>
          {!va && (
            <option value="" disabled>
              {t('a_vaEnVieja', { x: condicionVieja(t, c.aplica) })}
            </option>
          )}
          {VA_EN.map((x) => (
            <option key={x} value={x}>
              {t(VA_TXT[x])}
            </option>
          ))}
        </select>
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
