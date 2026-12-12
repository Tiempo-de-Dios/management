// Evento (plan, archivo 19): datos, link del grupo, comitiva, puestos y pendientes.
import { useEffect, useState } from 'react';
import { ir } from './App';
import { SeccionContratacion } from './ContratacionEvento';
import type { CamposBase, DatosMinisterio, EstadoEvento, EventoFila, Historial, Invitacion, Membresia, MinisterioFila } from './api';
import { cuentaComoVa, faltan, fechaCorta, fechaHora, mensajeWhatsApp, ministerioDelEvento, resumen } from './estado';
import { Field, Ico, Pagina, Seg, useAccion, useApp, useCarga, useConfirmar } from './ui';

const URL_RIDERS = (import.meta.env.VITE_URL_RIDERS as string | undefined)?.replace(/\/+$/, '');

export function EventoPantalla({
  ministerio,
  eventoId,
  otros,
  alCambiar,
}: {
  ministerio: MinisterioFila;
  eventoId: string;
  /** Los demás ministerios de la cuenta, por si el evento es de uno de ellos. */
  otros: string[];
  alCambiar: (ministerioId: string) => void;
}) {
  const { t, lang, api } = useApp();
  const { datos, error, recargar, cargando } = useCarga(() => api.datos(ministerio.id), [ministerio.id, eventoId]);
  const { pedir, ventana } = useConfirmar();
  const accion = useAccion();
  const ev = datos?.eventos.find((e) => e.id === eventoId);
  // Un link a un evento de otro ministerio de la cuenta cambia a ese ministerio en vez de decir que no sirve.
  const falta = !!datos && !ev && !cargando;
  const clave = `${ministerio.id}:${eventoId}`;
  const [noEsta, setNoEsta] = useState(''); // la clave que ya se buscó en los otros ministerios sin encontrarla
  // Vive aquí y no en DatosEvento: al recargar, DatosEvento se vuelve a montar con la versión nueva y lo perdía (MG-3).
  const [choqueEn, setChoqueEn] = useState(''); // la clave del evento donde chocó: al cambiar de evento ya no se muestra
  useEffect(() => {
    if (!falta) return;
    let vivo = true;
    ministerioDelEvento(eventoId, otros, (id) => api.datos(id)).then(
      (id) => vivo && (id ? alCambiar(id) : setNoEsta(clave)),
      () => vivo && setNoEsta(clave),
    );
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [falta, clave]);

  if (error) return <p className="wrap contenido aviso">{t('error', { m: error })}</p>;
  if (!datos || (!ev && (!falta || noEsta !== clave))) return <p className="wrap contenido muted">{t('cargando')}</p>;
  if (!ev)
    return (
      <div className="wrap contenido stack-sm">
        <p className="aviso">{t('m_linkNoSirve')}</p>
        <button type="button" className="btn alinear-izq" onClick={() => ir('#/')}>
          {t('volverEventos')}
        </button>
      </div>
    );

  const invs = datos.invitaciones.filter((i) => i.evento_id === ev.id);
  const r = resumen(invs);
  const avisos = datos.avisos.filter((a) => a.evento_id === ev.id);

  return (
    <Pagina
      area="flame"
      tag={t('eventoTag')}
      volver={{ texto: t('volverEventos'), onClick: () => ir('#/') }}
      titulo={ev.nombre || t('nuevoEvento')}
      sub={
        <>
          <span>{fechaCorta(ev.fecha, ev.fecha_fin, lang) || t('sinFecha')}</span>
          {ev.lugar && <span>{ev.lugar}</span>}
          {r.propuestos > 0 && <span>{t('vanDe', { n: r.van, t: r.propuestos })}</span>}
          <span className={`estado-chip ${ev.estado}`}>{t(ev.estado)}</span>
        </>
      }
      acciones={
        <>
          {URL_RIDERS && (
            <a className="btn ghost" href={`${URL_RIDERS}/#/evento/${encodeURIComponent(ev.ref_riders)}`}>
              {t('verRider')}
            </a>
          )}
          <button
            type="button"
            className="btn ghost"
            disabled={accion.guardando}
            onClick={async () => {
              if (!(await pedir(t('borrarEventoSeguro'), { si: t('borrarEvento'), peligro: true }))) return;
              if (await accion.correr(() => api.borrarEvento(ev.id))) ir('#/');
            }}
          >
            <Ico n="basura" /> {t('borrarEvento')}
          </button>
        </>
      }
    >
      {ventana}
      {accion.aviso}
      <div className="dos-col">
        <div className="stack">
          {avisos.length > 0 && (
            <div className="aviso-version stack-xs" style={{ alignItems: 'flex-start', flexDirection: 'column' }}>
              {avisos.map((a) => (
                <span key={a.ref_riders_persona}>
                  <Ico n="alerta" /> {t(`aviso_${a.aviso}`, { n: a.nombre })}
                </span>
              ))}
              <span className="small">{t('avisosRiderSub')}</span>
            </div>
          )}
          <SeccionContratacion ministerio={ministerio} ev={ev} recargarEvento={recargar} />
          <LinkGrupo ev={ev} recargar={recargar} />
          <Comitiva ev={ev} datos={datos} ministerio={ministerio} recargar={recargar} />
        </div>
        <div className="stack">
          <DatosEvento key={ev.version} ev={ev} ministerioId={ministerio.id} recargar={recargar} choque={choqueEn === clave} setChoque={(c) => setChoqueEn(c ? clave : '')} />
          <Puestos ev={ev} datos={datos} recargar={recargar} />
          <Pendientes ev={ev} datos={datos} recargar={recargar} />
        </div>
      </div>
    </Pagina>
  );
}

// ───────────── Datos del evento ─────────────

const CAMPOS_RECONFIRMAR = ['fecha', 'fecha_fin', 'lugar', 'hora_llegada'] as const;

function DatosEvento({
  ev,
  ministerioId,
  recargar,
  choque,
  setChoque,
}: {
  ev: EventoFila;
  ministerioId: string;
  recargar: () => void;
  choque: boolean;
  setChoque: (c: boolean) => void;
}) {
  const { t, api } = useApp();
  const { pedir, ventana } = useConfirmar();
  const inicial: CamposBase = {
    nombre: ev.nombre,
    fecha: ev.fecha ?? '',
    fecha_fin: ev.fecha_fin ?? '',
    lugar: ev.lugar,
    hora_llegada: ev.hora_llegada ?? '',
    estado: ev.estado,
    notas: ev.notas,
    notas_internas: ev.notas_internas,
  };
  const [f, setF] = useState<CamposBase>(inicial);
  const accion = useAccion();
  const cambiados = (Object.keys(f) as (keyof CamposBase)[]).filter((k) => (f[k] ?? '') !== (inicial[k] ?? ''));
  const pon = (k: keyof CamposBase) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const guardar = () =>
    accion.correr(async () => {
      setChoque(false);
      const cambios = Object.fromEntries(cambiados.map((k) => [k, f[k]])) as CamposBase;
      if (cambiados.some((k) => (CAMPOS_RECONFIRMAR as readonly string[]).includes(k))) {
        const n = await api.reconfirmarian(ev.id, cambios);
        if (n > 0 && !(await pedir(t('seReconfirmara', { n })))) return;
      }
      const r = await api.guardarEvento(ministerioId, ev.ref_riders, cambios, ev.version);
      setChoque('choque' in r);
      recargar();
    });

  return (
    <section className="card stack-sm">
      {ventana}
      <Field label={t('nombreEvento')}>
        <input value={f.nombre} onChange={pon('nombre')} />
      </Field>
      <div className="grid2">
        <Field label={t('fecha')}>
          <input type="date" value={f.fecha ?? ''} onChange={pon('fecha')} />
        </Field>
        <Field label={t('fechaFin')}>
          <input type="date" value={f.fecha_fin ?? ''} min={f.fecha || undefined} onChange={pon('fecha_fin')} />
        </Field>
        <Field label={t('lugar')}>
          <input value={f.lugar} onChange={pon('lugar')} />
        </Field>
        <Field label={t('horaLlegada')}>
          <input type="time" value={f.hora_llegada ?? ''} onChange={pon('hora_llegada')} />
        </Field>
      </div>
      <div className="field">
        <span>{t('estado')}</span>
        <Seg
          label={t('estado')}
          value={f.estado}
          onChange={(v: EstadoEvento) => setF({ ...f, estado: v })}
          options={[
            { v: 'tentativo', label: t('tentativo') },
            { v: 'confirmado', label: t('confirmado') },
            { v: 'cancelado', label: t('cancelado') },
          ]}
        />
      </div>
      <Field label={t('notas')}>
        <textarea value={f.notas} onChange={pon('notas')} />
      </Field>
      <Field label={t('notasInternas')}>
        <textarea value={f.notas_internas} onChange={pon('notas_internas')} />
      </Field>
      {choque && <p className="aviso">{t('choque')}</p>}
      {accion.aviso}
      <div className="row">
        <button type="button" className="btn" disabled={!cambiados.length || accion.guardando} onClick={guardar}>
          {t('guardar')}
        </button>
        {!cambiados.length && <span className="small muted">{t('guardado')}</span>}
      </div>
    </section>
  );
}

// ───────────── Link del grupo ─────────────

export async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

function LinkGrupo({ ev, recargar }: { ev: EventoFila; recargar: () => void }) {
  const { t, lang, api } = useApp();
  const { pedir, ventana } = useConfirmar();
  const [url, setUrl] = useState('');
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    api.linkGrupo(ev.id).then(setUrl, () => setUrl(''));
  }, [api, ev.id]);

  const accion = useAccion();
  const mandar = async () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(mensajeWhatsApp(ev, url, lang))}`, '_blank', 'noopener');
    if (await accion.correr(() => api.marcarEnviado(ev.id))) recargar();
  };

  return (
    <section className="card stack-sm">
      {ventana}
      <h2>
        <Ico n="link" /> {t('linkGrupo')}
      </h2>
      <p className="small muted">{t('linkGrupoSub')}</p>
      <div className="link-caja">
        <code>{url || t('cargando')}</code>
      </div>
      <div className="row flexwrap">
        <button type="button" className="btn" disabled={!url || ev.estado === 'cancelado' || accion.guardando} onClick={mandar}>
          <Ico n="mensaje" /> {t('mandarWhatsApp')}
        </button>
        <button
          type="button"
          className="btn ghost"
          disabled={!url}
          onClick={async () => {
            setCopiado(await copiar(url));
            setTimeout(() => setCopiado(false), 1500);
          }}
        >
          <Ico n="copiar" /> {copiado ? t('copiado') : t('copiarLink')}
        </button>
        <button
          type="button"
          className="btn ghost"
          onClick={async () => {
            if (!(await pedir(t('sacarLinkNuevoSeguro'), { si: t('sacarLinkNuevo') }))) return;
            await accion.correr(async () => setUrl(await api.linkGrupo(ev.id, true)));
          }}
        >
          {t('sacarLinkNuevo')}
        </button>
      </div>
      {accion.aviso}
      <span className="hint">{ev.enviado_al_grupo_en ? t('enviadoAlGrupo', { f: fechaHora(ev.enviado_al_grupo_en, lang) }) : t('noEnviado')}</span>
    </section>
  );
}

// ───────────── Comitiva ─────────────

function Comitiva({ ev, datos, ministerio, recargar }: { ev: EventoFila; datos: DatosMinisterio; ministerio: MinisterioFila; recargar: () => void }) {
  const { t, api } = useApp();
  const [hist, setHist] = useState<Historial[] | null>(null);
  const [invitado, setInvitado] = useState(false);
  const invDe = new Map(datos.invitaciones.filter((i) => i.evento_id === ev.id).map((i) => [i.membresia_id, i]));
  // Invitados de otro evento no aparecen aquí.
  const personas = datos.membresias.filter((m) => !m.solo_evento_id || m.solo_evento_id === ev.id);
  const verHistorial = async () => setHist(hist ? null : await api.historial(ev.id));
  const grupos = [
    { titulo: t('musicos'), lista: personas.filter((m) => m.tipo === 'musico') },
    { titulo: t('equipo'), lista: personas.filter((m) => m.tipo === 'equipo') },
  ];

  return (
    <section className="card stack-sm">
      <div className="row-between">
        <h2>{t('comitiva')}</h2>
        <button type="button" className="link" onClick={verHistorial}>
          {t('historial')}
        </button>
      </div>
      <p className="small muted">{t('comitivaSub')}</p>
      {grupos.map((g) =>
        g.lista.length ? (
          <div key={g.titulo}>
            <span className="label">{g.titulo}</span>
            {g.lista.map((m) => (
              <FilaPersona key={m.id} m={m} inv={invDe.get(m.id)} ev={ev} hist={hist} recargar={recargar} />
            ))}
          </div>
        ) : null,
      )}
      {invitado ? (
        <NuevoInvitado ministerioId={ministerio.id} eventoId={ev.id} onListo={() => (setInvitado(false), recargar())} />
      ) : (
        <button type="button" className="btn ghost dashed alinear-izq" onClick={() => setInvitado(true)}>
          <Ico n="mas" /> {t('agregarInvitado')}
        </button>
      )}
    </section>
  );
}

function FilaPersona({ m, inv, ev, hist, recargar }: { m: Membresia; inv?: Invitacion; ev: EventoFila; hist: Historial[] | null; recargar: () => void }) {
  const { t, lang, api } = useApp();
  const [copiado, setCopiado] = useState(false);
  const { pedir, ventana } = useConfirmar();
  const accion = useAccion();
  const enComitiva = inv && inv.estado !== 'retirada';
  const hacer = (fn: () => Promise<unknown>) => async () => {
    if (await accion.correr(fn)) recargar();
  };
  const quitar = async () => {
    // Quitar a quien ya dijo que va le cambia el evento a esa persona: se pregunta antes.
    if (inv && cuentaComoVa(inv.estado) && !(await pedir(t('quitarConfirmadoSeguro', { n: m.nombre_mostrar }), { si: t('quitarDeComitiva'), peligro: true }))) return;
    await hacer(() => api.comitivaQuitar(ev.id, m.id))();
  };
  const suyo = hist?.filter((h) => h.invitacion_id === inv?.id) ?? [];

  return (
    <div className="persona">
      {ventana}
      <div className="quien">
        <b>
          {m.nombre_mostrar} {m.solo_evento_id && <span className="estado-chip">{t('invitado')}</span>}
        </b>
        <span>
          {m.instrumento_funcion}
          {inv && enComitiva && inv.estado !== 'sin_contestar' && ` · ${t(`c_${inv.ultimo_canal}`)}`}
        </span>
      </div>
      {enComitiva ? (
        <>
          <span className={`estado-chip ${inv.estado}`}>{t(`e_${inv.estado}`)}</span>
          {inv.contesto_otro && <span className="estado-chip por_reconfirmar">{t('contestoOtro')}</span>}
          <div className="acciones">
            {inv.estado !== 'confirmo' && (
              <button type="button" className="btn xs ghost" disabled={accion.guardando} onClick={hacer(() => api.marcarRespuesta(inv.id, 'confirmo'))}>
                {t('marcarVa')}
              </button>
            )}
            {inv.estado !== 'declino' && (
              <button type="button" className="btn xs ghost" disabled={accion.guardando} onClick={hacer(() => api.marcarRespuesta(inv.id, 'declino'))}>
                {t('marcarNoVa')}
              </button>
            )}
            <button
              type="button"
              className="btn xs ghost"
              disabled={accion.guardando}
              onClick={() =>
                accion.correr(async () => {
                  setCopiado(await copiar(await api.linkPersonal(inv.id)));
                  setTimeout(() => setCopiado(false), 1500);
                })
              }
            >
              <Ico n="copiar" /> {copiado ? t('copiado') : t('linkPersonal')}
            </button>
            <button type="button" className="btn xs ghost peligro" disabled={accion.guardando} onClick={quitar}>
              {t('quitarDeComitiva')}
            </button>
          </div>
          {inv.nota && <p className="nota-musico">“{inv.nota}”</p>}
        </>
      ) : (
        <button type="button" className="btn xs" disabled={accion.guardando} onClick={hacer(() => api.comitivaPoner(ev.id, m.id))}>
          <Ico n="mas" /> {t('ponerEnComitiva')}
        </button>
      )}
      {accion.aviso}
      {suyo.length > 0 && (
        <div className="historial">
          {suyo.map((h, i) => (
            <span key={i}>
              {fechaHora(h.en, lang)} · {t(`e_${h.estado}`)} · {t(`c_${h.canal}`)}
              {h.contesto_otro ? ` · ${t('contestoOtro')}` : ''}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function NuevoInvitado({ ministerioId, eventoId, onListo }: { ministerioId: string; eventoId: string; onListo: () => void }) {
  const { t, api } = useApp();
  const [d, setD] = useState({ nombre: '', instrumento: '', contacto: '' });
  const accion = useAccion();
  return (
    <form
      className="stack-sm nota"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!d.nombre.trim()) return;
        if (await accion.correr(() => api.crearMembresia(ministerioId, { tipo: 'musico', ...d, soloEventoId: eventoId }))) onListo();
      }}
    >
      <span className="small">{t('invitadoSub')}</span>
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
        <button type="submit" className="btn sm" disabled={accion.guardando}>
          {t('agregar')}
        </button>
        <button type="button" className="btn sm ghost" onClick={onListo}>
          {t('cancelar')}
        </button>
      </div>
    </form>
  );
}

// ───────────── Puestos ─────────────

function Puestos({ ev, datos, recargar }: { ev: EventoFila; datos: DatosMinisterio; recargar: () => void }) {
  const { t, api } = useApp();
  const [inst, setInst] = useState('');
  const puestos = datos.puestos.filter((p) => p.evento_id === ev.id);
  const falta = new Map(faltan(puestos, datos.invitaciones.filter((i) => i.evento_id === ev.id), datos.membresias).map((f) => [f.instrumento, f.faltan]));
  const accion = useAccion();
  const hacer = (fn: () => Promise<unknown>) => async () => {
    if (await accion.correr(fn)) recargar();
  };
  return (
    <section className="card stack-sm">
      <h2>{t('puestos')}</h2>
      <p className="small muted">{t('puestosSub')}</p>
      {puestos.map((p) => (
        <div className="persona" key={p.id}>
          <div className="quien">
            <b>{p.instrumento_funcion}</b>
            {falta.get(p.instrumento_funcion) ? <span className="falta" style={{ color: 'var(--flame)' }}>{t('faltaX', { x: falta.get(p.instrumento_funcion)! })}</span> : <span>✓</span>}
          </div>
          <div className="acciones">
            <button type="button" className="btn xs ghost" disabled={p.cantidad <= 1 || accion.guardando} onClick={hacer(() => api.cambiarPuesto(p.id, p.cantidad - 1))} aria-label="−">
              −
            </button>
            <span className="num">{p.cantidad}</span>
            <button type="button" className="btn xs ghost" disabled={accion.guardando} onClick={hacer(() => api.cambiarPuesto(p.id, p.cantidad + 1))} aria-label="+">
              +
            </button>
            <button type="button" className="btn xs ghost peligro" disabled={accion.guardando} onClick={hacer(() => api.borrarPuesto(p.id))} aria-label={t('borrar')}>
              <Ico n="x" />
            </button>
          </div>
        </div>
      ))}
      <form
        className="row"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!inst.trim()) return;
          if (!(await accion.correr(() => api.agregarPuesto(ev.id, inst.trim(), 1)))) return;
          setInst('');
          recargar();
        }}
      >
        <input placeholder={t('instrumento')} value={inst} onChange={(e) => setInst(e.target.value)} aria-label={t('instrumento')} />
        <button type="submit" className="btn ghost sm" disabled={accion.guardando}>
          {t('agregarPuesto')}
        </button>
      </form>
      {accion.aviso}
    </section>
  );
}

// ───────────── Pendientes ─────────────

function Pendientes({ ev, datos, recargar }: { ev: EventoFila; datos: DatosMinisterio; recargar: () => void }) {
  const { t, api } = useApp();
  const [texto, setTexto] = useState('');
  const pend = datos.pendientes.filter((p) => p.evento_id === ev.id);
  const personas = datos.membresias.filter((m) => !m.solo_evento_id || m.solo_evento_id === ev.id);
  const accion = useAccion();
  const hacer = async (fn: () => Promise<unknown>) => {
    if (await accion.correr(fn)) recargar();
  };
  return (
    <section className="card stack-sm">
      <h2>{t('pendientes')}</h2>
      <p className="small muted">{t('pendientesSub')}</p>
      {pend.map((p) => (
        <div className="persona" key={p.id}>
          <label className="row grow">
            <input
              type="checkbox"
              checked={p.hecho}
              disabled={accion.guardando}
              onChange={() => hacer(() => api.cambiarPendiente(p.id, { hecho: !p.hecho }))}
            />
            <span style={p.hecho ? { textDecoration: 'line-through', color: 'var(--muted)' } : undefined}>{p.texto}</span>
          </label>
          <select
            className="sel-min"
            style={{ width: 'auto' }}
            value={p.a_cargo ?? ''}
            aria-label={t('aCargo')}
            disabled={accion.guardando}
            onChange={(e) => hacer(() => api.cambiarPendiente(p.id, { a_cargo: e.target.value || null }))}
          >
            <option value="">{t('nadie')}</option>
            {personas.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre_mostrar}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn xs ghost peligro"
            aria-label={t('borrar')}
            disabled={accion.guardando}
            onClick={() => hacer(() => api.borrarPendiente(p.id))}
          >
            <Ico n="x" />
          </button>
        </div>
      ))}
      <form
        className="row"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!texto.trim()) return;
          if (!(await accion.correr(() => api.agregarPendiente(ev.id, texto.trim())))) return;
          setTexto('');
          recargar();
        }}
      >
        <input placeholder={t('nuevoPendiente')} value={texto} onChange={(e) => setTexto(e.target.value)} aria-label={t('nuevoPendiente')} />
        <button type="submit" className="btn ghost sm" disabled={accion.guardando}>
          {t('agregar')}
        </button>
      </form>
      {accion.aviso}
    </section>
  );
}
