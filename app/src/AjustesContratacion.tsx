// "Ajustes › Contratación" (plan, punto 20): lo que cada ministerio configura una vez.
// Un solo borrador de Ajustes para las cuatro pestañas: guardar una no pisa lo que falta guardar en otra.
import { useRef, useState } from 'react';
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
  mezclarAjustes,
  mismo,
  ordenarClausulas,
  PLANES_RAPIDOS,
  quienSonido,
  renglonesDe,
  SONIDO,
  VA_EN,
  vaEnDe,
  type Ajustes,
  type ClausulaContrato,
  type Cuando,
  type Cuota,
  type Hecho,
  type ParteSonido,
  type Quien,
  type QuienPoneAjustes,
  type Renglon,
  type Rubro,
  type Tarifa,
  type Tema,
  type VaEn,
} from './contratacion';
import type { Clave, T } from './i18n';
import { bajar, datosDeTodo, pdfDeTodo } from './pdf';
import { Field, Ico, Pagina, Seg, useApp, useCarga, useConfirmar } from './ui';

type Datos = [Ajustes, Tarifa[], ClausulaContrato[]];
type Pestana = 'precios' | 'quien' | 'textos' | 'respaldo';
/** Qué campos guarda cada pestaña; el servidor guarda solo los que llegan. */
const CAMPOS = {
  precios: ['texto_iva', 'plan_pagos', 'parte_ministerio'],
  quien: ['quien_pone'],
  textos: ['texto_incluye', 'texto_repertorio', 'url_aviso_privacidad'],
} satisfies Record<Exclude<Pestana, 'respaldo'>, (keyof Ajustes)[]>;
type ConCampos = keyof typeof CAMPOS;

export function AjustesContratacion({ ministerio }: { ministerio: MinisterioFila }) {
  const { t, api } = useApp();
  const { datos, error, recargar } = useCarga(
    () => Promise.all([api.ajustesContratacion(ministerio.id), api.tarifas(ministerio.id), api.clausulasContrato(ministerio.id)]),
    [ministerio.id],
  );
  if (!datos)
    return (
      <Pagina tag={t('ajustesTag')} titulo={t('ajustesContratacion')}>
        {error ? <p className="aviso">{t('error', { m: error })}</p> : <p className="muted">{t('cargando')}</p>}
      </Pagina>
    );
  return <Panel key={ministerio.id} ministerio={ministerio} datos={datos} error={error} recargar={recargar} />;
}

function Panel({ ministerio, datos, error, recargar }: { ministerio: MinisterioFila; datos: Datos; error?: string; recargar: () => void }) {
  const { t, api } = useApp();
  const [a, tarifas, clausulas] = datos;
  const [base, setBase] = useState(a);
  const [v, setV] = useState(a);
  const [encendida, setEncendida] = useState(a.encendida);
  const [avisoEnc, setAvisoEnc] = useState('');
  const [pestana, setPestana] = useState<Pestana>('precios');
  // Carga nueva (después de guardar algo): toma lo guardado sin tirar lo que se edita en otra pestaña.
  if (a !== base) {
    setBase(a);
    setV(mezclarAjustes(v, base, a));
    setEncendida(a.encendida);
  }
  const poner = (p: Partial<Ajustes>) => setV((x) => ({ ...x, ...p }));
  const sucio = (p: ConCampos) => CAMPOS[p].some((k) => !mismo(v[k], base[k]));

  const guardar = async (p: ConCampos) => {
    const parte = Object.fromEntries(CAMPOS[p].map((k) => [k, v[k]])) as Partial<Ajustes>;
    const r = await api.guardarAjustesContratacion(ministerio.id, base.version, parte);
    if (r.choque) return t('choque');
    if (r.error) return t(r.motivo === 'plan' ? 'a_planNoSuma' : r.motivo === 'url' ? 'a_urlNoValida' : 'm_noSeGuardo');
    recargar();
    return '';
  };

  // El interruptor se guarda al momento; si falla, vuelve a como estaba.
  const cambiarEncendida = async (x: boolean) => {
    setEncendida(x);
    setAvisoEnc('');
    try {
      const r = await api.guardarAjustesContratacion(ministerio.id, base.version, { encendida: x });
      if (!r.choque && !r.error) return recargar();
      setAvisoEnc(t(r.choque ? 'choque' : 'm_noSeGuardo'));
    } catch (e) {
      setAvisoEnc(t('error', { m: (e as Error).message }));
    }
    setEncendida(!x);
  };

  const marca = (p: ConCampos) => (sucio(p) ? ' •' : '');
  const resumen = t('a_resumen', { t: tarifas.length, p: `${base.plan_pagos.map((c) => c.porcentaje).join('/')}%`, c: clausulas.length });

  return (
    <Pagina
      tag={t('ajustesTag')}
      titulo={t('ajustesContratacion')}
      acciones={
        <label className="interruptor">
          <input type="checkbox" role="switch" checked={encendida} onChange={(e) => cambiarEncendida(e.target.checked)} />
          <span>{t('a_encendida')}</span>
        </label>
      }
    >
      {error && <p className="aviso">{t('error', { m: error })}</p>}
      {avisoEnc && <p className="aviso">{avisoEnc}</p>}
      {!encendida && (
        <section className="card stack-sm panel-ajustes">
          <h2>{t('a_apagadaTitulo')}</h2>
          <p>{t('a_apagadaTexto')}</p>
          <button type="button" className="btn alinear-izq" onClick={() => cambiarEncendida(true)}>
            {t('a_encender')}
          </button>
        </section>
      )}
      {/* Las pestañas se ocultan, no se desmontan: lo que estás escribiendo sigue ahí al volver. */}
      <div className="stack" hidden={!encendida}>
        <div className="tabs-ajustes">
          <Seg
            label={t('ajustesContratacion')}
            value={pestana}
            onChange={setPestana}
            options={[
              { v: 'precios', label: t('a_tabPrecios') + marca('precios') },
              { v: 'quien', label: t('a_tabQuien') + marca('quien') },
              { v: 'textos', label: t('a_tabTextos') + marca('textos') },
              { v: 'respaldo', label: t('a_tabRespaldo') },
            ]}
          />
          <span className="resumen-ajustes">{resumen}</span>
        </div>
        <div className="dos-col-k panel-ajustes" hidden={pestana !== 'precios'}>
          <Tarifas ministerioId={ministerio.id} tarifas={tarifas} parte={v.parte_ministerio} recargar={recargar} />
          <Cobro v={v} poner={poner} sucio={sucio('precios')} guardar={() => guardar('precios')} />
        </div>
        <div className="stack panel-ajustes" hidden={pestana !== 'quien'}>
          <QuienPone a={v} qp={v.quien_pone} poner={(quien_pone) => poner({ quien_pone })} sucio={sucio('quien')} guardar={() => guardar('quien')} />
        </div>
        <div className="dos-col-k panel-ajustes" hidden={pestana !== 'textos'}>
          <Textos v={v} poner={poner} sucio={sucio('textos')} guardar={() => guardar('textos')} />
          <Clausulas ministerioId={ministerio.id} clausulas={clausulas} ajustes={base} recargar={recargar} />
        </div>
        <div className="stack panel-ajustes" hidden={pestana !== 'respaldo'}>
          <DescargarTodo ministerio={ministerio} />
        </div>
      </div>
    </Pagina>
  );
}

/** Guardar de una pestaña: un solo botón y si hay cambios sin guardar. `guardar` devuelve el aviso, o '' si salió bien. */
function BarraGuardar({ sucio, puede = true, guardar }: { sucio: boolean; puede?: boolean; guardar: () => Promise<string> }) {
  const { t } = useApp();
  const [aviso, setAviso] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const clic = async () => {
    setOcupado(true);
    try {
      setAviso(await guardar());
    } catch (e) {
      setAviso(t('error', { m: (e as Error).message }));
    } finally {
      setOcupado(false);
    }
  };
  return (
    <div className="stack-xs">
      {aviso && <p className="aviso">{aviso}</p>}
      <div className="row flexwrap">
        <button type="button" className="btn" disabled={!sucio || !puede || ocupado} onClick={clic}>
          {t('guardar')}
        </button>
        <span className={'badge ' + (sucio ? 'cambio' : 'on')}>{t(sucio ? 'a_sinGuardar' : 'a_guardado')}</span>
      </div>
    </div>
  );
}

// ───────────── 1. Precios y pagos ─────────────

const CUANDOS: Cuando[] = ['al_firmar', 'dias_antes', 'dia_evento', 'al_terminar'];
const PLANES: { txt: Clave; plan: Cuota[] }[] = [
  { txt: 'a_planMitad', plan: PLANES_RAPIDOS.mitad },
  { txt: 'a_planDia', plan: PLANES_RAPIDOS.dia_evento },
  {
    txt: 'a_planTreinta',
    plan: [
      { porcentaje: 30, cuando: 'al_firmar' },
      { porcentaje: 70, cuando: 'dias_antes', dias: 7 },
    ],
  },
];
/** `dias` solo va con "días antes" (el servidor lo revisa). */
const limpiar = (c: Cuota): Cuota => (c.cuando === 'dias_antes' ? c : { porcentaje: c.porcentaje, cuando: c.cuando });
/** El total sugerido de una fila, igual que `sugerir` sin viáticos. */
const totalFila = (personas: number, porPersona: number, parte: boolean) => (personas + (parte ? 1 : 0)) * porPersona;

function Cobro({ v, poner, sucio, guardar }: { v: Ajustes; poner: (p: Partial<Ajustes>) => void; sucio: boolean; guardar: () => Promise<string> }) {
  const { t } = useApp();
  const suma = v.plan_pagos.reduce((s, c) => s + (Number(c.porcentaje) || 0), 0);
  const ponerCuota = (i: number, c: Partial<Cuota>) => poner({ plan_pagos: v.plan_pagos.map((x, j) => (j === i ? limpiar({ ...x, ...c }) : x)) });
  return (
    <section className="card stack-sm">
      <h2>{t('a_cobro')}</h2>
      <label className="check">
        <input type="checkbox" checked={v.parte_ministerio} onChange={(e) => poner({ parte_ministerio: e.target.checked })} />
        <span>
          {t('a_parte')}
          <br />
          <span className="hint">{t('a_parteSub')}</span>
        </span>
      </label>
      <div className="field">
        <span>{t('a_plan')}</span>
        <div className="puestos-chips">
          {PLANES.map((p) => {
            const activo = mismo(v.plan_pagos, p.plan);
            return (
              <button type="button" key={p.txt} className={'chip-puesto' + (activo ? ' ok' : '')} aria-pressed={activo} onClick={() => poner({ plan_pagos: p.plan })}>
                {t(p.txt)}
              </button>
            );
          })}
        </div>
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
              <button type="button" className="link" onClick={() => poner({ plan_pagos: v.plan_pagos.filter((_, j) => j !== i) })}>
                {t('borrar')}
              </button>
            )}
          </div>
        ))}
        <div className="row flexwrap">
          <span className={'badge ' + (suma === 100 ? 'on' : 'cambio')}>
            {suma === 100 ? t('a_sumaOk') : suma < 100 ? t('a_faltaPct', { n: 100 - suma }) : t('a_sobraPct', { n: suma - 100 })}
          </span>
          <button type="button" className="link" onClick={() => poner({ plan_pagos: [...v.plan_pagos, { porcentaje: 0, cuando: 'al_terminar' }] })}>
            + {t('a_agregarCuota')}
          </button>
        </div>
      </div>
      <Field label={t('a_iva')} hint={t('a_ivaSub')}>
        <input value={v.texto_iva} onChange={(e) => poner({ texto_iva: e.target.value })} />
      </Field>
      <BarraGuardar sucio={sucio} puede={suma === 100} guardar={guardar} />
    </section>
  );
}

/** Cada tarifa en un renglón con sus totales; solo la que editas abre su tabla. */
function Tarifas({ ministerioId, tarifas, parte, recargar }: { ministerioId: string; tarifas: Tarifa[]; parte: boolean; recargar: () => void }) {
  const { t } = useApp();
  const [abierta, setAbierta] = useState<string | null>(null); // id, 'nueva' o ninguna
  const cerrar = () => setAbierta(null);
  const listo = () => (cerrar(), recargar());
  return (
    <section className="card stack-sm">
      <h2>{t('a_tarifas')}</h2>
      <p className="small muted">{t('a_tarifasSub')}</p>
      {tarifas.map((x) =>
        abierta === x.id ? (
          <TarifaForma key={`${x.id}:${x.version}`} ministerioId={ministerioId} tarifa={x} parte={parte} recargar={listo} onCerrar={cerrar} />
        ) : (
          <div className="tarifa-fila" key={x.id}>
            <div className="row-between">
              <b>{x.nombre}</b>
              <button type="button" className="link" onClick={() => setAbierta(x.id)}>
                {t('a_editar')}
              </button>
            </div>
            <div className="puestos-chips">
              {[...x.filas]
                .sort((p, q) => p.personas - q.personas)
                .map((f) => (
                  <span className="badge" key={f.personas}>
                    {f.personas}p → {dinero(totalFila(f.personas, f.por_persona, parte))}
                  </span>
                ))}
            </div>
          </div>
        ),
      )}
      {abierta === 'nueva' ? (
        <TarifaForma ministerioId={ministerioId} parte={parte} recargar={listo} onCerrar={cerrar} />
      ) : (
        <button type="button" className="btn ghost alinear-izq" onClick={() => setAbierta('nueva')}>
          <Ico n="mas" /> {t('a_nuevaTarifa')}
        </button>
      )}
    </section>
  );
}

function TarifaForma({ ministerioId, tarifa, parte, recargar, onCerrar }: { ministerioId: string; tarifa?: Tarifa; parte: boolean; recargar: () => void; onCerrar: () => void }) {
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
            <th>{t('a_totalSugerido')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => {
            const n = Number(f.personas);
            const c = aCentavos(f.precio);
            return (
              <tr key={i}>
                <td>
                  <input type="number" min={1} value={f.personas} aria-label={t('k_personas')} onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, personas: e.target.value } : x)))} />
                </td>
                <td>
                  <input inputMode="decimal" value={f.precio} aria-label={t('a_porPersona')} onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, precio: e.target.value } : x)))} />
                </td>
                <td className="total-fila">{Number.isInteger(n) && n >= 1 && c != null ? dinero(totalFila(n, c, parte)) : '—'}</td>
                <td>
                  <button type="button" className="link" aria-label={t('borrar')} onClick={() => setFilas(filas.filter((_, j) => j !== i))}>
                    <Ico n="x" />
                  </button>
                </td>
              </tr>
            );
          })}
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
        <button type="button" className="btn ghost" onClick={onCerrar}>
          {t('cancelar')}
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

// ───────────── 2. ¿Quién pone qué? ─────────────

export const temaTxt = (t: T, x: Tema) =>
  t(x === 'sonido' ? 'k_sonido' : x === 'misa' || x === 'pago' || x === 'dias' ? `tema_${x}` : `rubro_${x}`);
const minuscula = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);

/** El nombre de un renglón en pantalla: los fijos con i18n, los propios como los escribió el ministerio. */
export const nombreRenglon = (t: T, r: Renglon) =>
  r.grupo === 'sonido' ? t(`rp_${r.id as ParteSonido}`) : r.grupo === 'logistica' ? t(`rubro_${r.id as Rubro}`) : r.nombre;
export const GRUPOS = ['sonido', 'logistica', 'propio'] as const;
export const grupoTxt = (t: T, g: Renglon['grupo']) => t(g === 'sonido' ? 'qp_sonido' : g === 'logistica' ? 'qp_logistica' : 'qp_propios');

/** "¿Quién pone qué? (lo normal)": sin llave = depende de cada evento. El sonido en un toque; sus cinco partes solo si van mezcladas. */
function QuienPone({ a, qp, poner, sucio, guardar }: { a: Ajustes; qp: QuienPoneAjustes; poner: (q: QuienPoneAjustes) => void; sucio: boolean; guardar: () => Promise<string> }) {
  const { t } = useApp();
  const [nuevo, setNuevo] = useState('');
  const [abrirSonido, setAbrirSonido] = useState(false);
  const renglones = renglonesDe({ ...a, quien_pone: qp });
  const son = quienSonido(qp.normal); // null = todas sin llave (depende)
  const verPartes = abrirSonido || son === 'mixto';
  const ponerUno = (id: string, q: Exclude<Quien, null> | 'depende') => {
    const normal = { ...qp.normal };
    if (q === 'depende') delete normal[id];
    else normal[id] = q;
    poner({ ...qp, normal });
  };
  const sonidoEntero = (q: 'organizador' | 'ministerio' | 'depende') => {
    setAbrirSonido(false);
    const normal = { ...qp.normal };
    for (const p of SONIDO) {
      if (q === 'depende') delete normal[p];
      else normal[p] = q;
    }
    poner({ ...qp, normal });
  };
  const agregar = () => {
    const nombre = nuevo.trim();
    if (!nombre) return;
    poner({ ...qp, extra: [...qp.extra, { id: `x_${Date.now().toString(36)}`, nombre }] });
    setNuevo('');
  };
  const quitar = (id: string) => {
    const { [id]: _, ...normal } = qp.normal;
    poner({ normal, extra: qp.extra.filter((r) => r.id !== id) });
  };
  const chip = (activo: boolean, txt: string, fn: () => void) => (
    <button type="button" key={txt} className={'chip-puesto' + (activo ? ' ok' : '')} aria-pressed={activo} onClick={fn}>
      {txt}
    </button>
  );
  const fila = (r: Renglon) => (
    <div className="renglon-pone" key={r.id}>
      <span>{nombreRenglon(t, r)}</span>
      <span className="row">
        <Seg
          label={nombreRenglon(t, r)}
          value={qp.normal[r.id] ?? 'depende'}
          onChange={(q) => ponerUno(r.id, q)}
          options={[
            { v: 'organizador', label: t('qp_organizador') },
            { v: 'ministerio', label: t('qp_nosotros') },
            { v: 'no_aplica', label: t('k_noAplica') },
            { v: 'depende', label: t('qp_depende') },
          ]}
        />
        {r.grupo === 'propio' && (
          <button type="button" className="link" aria-label={t('borrar')} onClick={() => quitar(r.id)}>
            <Ico n="x" />
          </button>
        )}
      </span>
    </div>
  );
  return (
    <section className="card stack-sm">
      <h2>{t('qp_ajustesTitulo')}</h2>
      <p className="small muted">{t('qp_ajustesSub')}</p>
      <div className="stack-xs">
        <h3>{grupoTxt(t, 'sonido')}</h3>
        <div className="puestos-chips">
          {chip(!verPartes && son === 'organizador', t('qp_normalOrganizador'), () => sonidoEntero('organizador'))}
          {chip(!verPartes && son === 'ministerio', t('qp_normalNosotros'), () => sonidoEntero('ministerio'))}
          {chip(verPartes, t('qp_parteYParte'), () => setAbrirSonido(true))}
          {chip(!verPartes && son === null, t('qp_dependeEvento'), () => sonidoEntero('depende'))}
        </div>
        {verPartes && renglones.filter((r) => r.grupo === 'sonido').map(fila)}
      </div>
      <div className="stack-xs">
        <h3>{grupoTxt(t, 'logistica')}</h3>
        {renglones.filter((r) => r.grupo === 'logistica').map(fila)}
      </div>
      <div className="stack-xs">
        <h3>{grupoTxt(t, 'propio')}</h3>
        {renglones.filter((r) => r.grupo === 'propio').map(fila)}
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
      </div>
      <BarraGuardar sucio={sucio} guardar={guardar} />
    </section>
  );
}

// ───────────── 3. Contrato y textos ─────────────

const urlValida = (u: string) => u === '' || /^https:\/\/\S+$/.test(u);

function Textos({ v, poner, sucio, guardar }: { v: Ajustes; poner: (p: Partial<Ajustes>) => void; sucio: boolean; guardar: () => Promise<string> }) {
  const { t } = useApp();
  const ok = urlValida(v.url_aviso_privacidad);
  return (
    <section className="card stack-sm">
      <h2>{t('a_textos')}</h2>
      <Field label={t('a_incluye')}>
        <textarea value={v.texto_incluye} onChange={(e) => poner({ texto_incluye: e.target.value })} />
      </Field>
      <Field label={t('a_repertorio')} hint={t('a_repertorioSub')}>
        <textarea value={v.texto_repertorio} onChange={(e) => poner({ texto_repertorio: e.target.value })} />
      </Field>
      <Field label={t('a_aviso')} hint={ok ? t('k_opcional') : undefined}>
        <input type="url" value={v.url_aviso_privacidad} placeholder="https://" onChange={(e) => poner({ url_aviso_privacidad: e.target.value.trim() })} />
      </Field>
      {!ok && <p className="aviso">{t('a_urlNoValida')}</p>}
      <BarraGuardar sucio={sucio} puede={ok} guardar={guardar} />
    </section>
  );
}

const VA_TXT: Record<VaEn, Clave> = { siempre: 'va_siempre', misa: 'va_misa', anticipo: 'va_anticipo', donativo: 'va_donativo', a_mano: 'va_a_mano' };
/** "Hospedaje (el organizador cubre el hospedaje)"… para una cláusula de antes, que no tiene "Va en". */
const condicionVieja = (t: T, aplica: Hecho[]) => condicionesDe(aplica).map((h) => minuscula(t(`h_${h}`))).join(' y ');
const VARIABLES = ['{cliente}', '{fecha}', '{lugar}', '{total}'];
const corto = (x: string) => (x.length > 110 ? `${x.slice(0, 110).trimEnd()}…` : x);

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
            <div key={c.id} className="clausula-item">
              <div className="row-between clausula-fila">
                <b>{c.titulo}</b>
                <button type="button" className="link" onClick={() => setAbierta({ id: c.id })}>
                  {t('a_editar')}
                </button>
              </div>
              <span className={'badge ' + (va ? '' : 'cambio')}>{va ? t(VA_TXT[va]) : t('a_vaEnVieja', { x: condicionVieja(t, c.aplica) })}</span>
              <p className="small muted clausula-previa">{corto(c.texto)}</p>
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
  const caja = useRef<HTMLTextAreaElement>(null);
  const va = vaEnDe(v.aplica);
  /** Pone la variable donde está el cursor (o reemplaza lo seleccionado). */
  const insertar = (x: string) => {
    const el = caja.current;
    const i = el?.selectionStart ?? v.texto.length;
    const f = el?.selectionEnd ?? i;
    setV({ ...v, texto: v.texto.slice(0, i) + x + v.texto.slice(f) });
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(i + x.length, i + x.length);
    });
  };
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
      <Field label={t('a_textoClausula')}>
        <textarea ref={caja} value={v.texto} onChange={(e) => setV({ ...v, texto: e.target.value })} />
      </Field>
      <div className="puestos-chips">
        <span className="hint">{t('a_insertar')}</span>
        {VARIABLES.map((x) => (
          <button type="button" key={x} className="chip-puesto variable" onClick={() => insertar(x)}>
            {x}
          </button>
        ))}
      </div>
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

// ───────────── 4. Respaldo ─────────────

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
