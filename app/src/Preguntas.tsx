// Las preguntas del link (plan, punto 17). Las usan el cliente en su link y el equipo cuando llena la solicitud por él (R6).
// Tres bloques cortos; las llaves de la solicitud son las mismas de siempre (contratacion.ts).
import { useState, type ReactNode } from 'react';
import { PREGUNTAS, type LlaveSolicitud, type Solicitud } from './contratacion';
import { urlWeb } from './estado';
import type { Clave, T } from './i18n';
import { Field, Seg } from './ui';

export interface Respuestas {
  solicitud: Solicitud;
  intenciones: string;
  acepta: boolean | null;
}

const PREGUNTA = Object.fromEntries(PREGUNTAS.map((p) => [p.llave, p])) as Record<LlaveSolicitud, (typeof PREGUNTAS)[number]>;
/** Atajos de "¿Qué tipo de evento es?": llenan el texto; "Otro…" deja escribirlo. */
const TIPOS: Clave[] = ['p_tipoConcierto', 'p_tipoHoraSanta', 'p_tipoCongreso', 'p_tipoMisa'];

export function Preguntas({
  t,
  modo,
  valor,
  onCambio,
  onSalir,
  textoRepertorio,
  urlAviso,
}: {
  t: T;
  modo: 'cliente' | 'equipo';
  valor: Respuestas;
  onCambio: (v: Respuestas) => void;
  /** Al salir de un campo (el cliente guarda ahí). */
  onSalir?: (v: Respuestas) => void;
  textoRepertorio: string;
  urlAviso: string;
}) {
  const s = valor.solicitud;
  const aviso = urlWeb(urlAviso);
  const tipos = TIPOS.map((k) => t(k));
  const [otro, setOtro] = useState(() => !!s.tipo_evento?.trim() && !tipos.includes(s.tipo_evento.trim()));
  const [variosDias, setVariosDias] = useState(() => !!s.fecha_fin?.trim());
  const [masAbierto] = useState(() => !!s.algo_mas?.trim()); // solo decide al abrir; luego lo pliega quien llena
  const cambiar = (cambios: Solicitud, guardar = false) => {
    const nuevo = { ...valor, solicitud: { ...s, ...cambios } };
    onCambio(nuevo);
    if (guardar) onSalir?.(nuevo);
  };
  const salir = () => onSalir?.(valor);

  const campo = (k: LlaveSolicitud, etiqueta: Clave = PREGUNTA[k].etiqueta): ReactNode => {
    const p = PREGUNTA[k];
    if (p.tipo === 'responde' || p.tipo === 'cubre')
      return (
        <div className="field" key={k}>
          <span>{t(etiqueta)}</span>
          <Seg
            label={t(etiqueta)}
            value={s[k] || undefined}
            onChange={(v) => cambiar({ [k]: v }, true)}
            options={
              p.tipo === 'responde'
                ? [
                    { v: 'si', label: t('p_si') },
                    { v: 'no', label: t('p_no') },
                    { v: 'no_se', label: t('p_noSe') },
                  ]
                : [
                    { v: 'organizador', label: t('p_organizador') },
                    { v: 'ministerio', label: t('p_ministerio') },
                    { v: 'no_se', label: t('p_noSe') },
                  ]
            }
          />
        </div>
      );
    return (
      <Field key={k} label={t(etiqueta)}>
        <input
          type={p.tipo === 'fecha' ? 'date' : p.tipo === 'telefono' ? 'tel' : 'text'}
          value={s[k] ?? ''}
          maxLength={2000}
          onChange={(e) => cambiar({ [k]: e.target.value })}
          onBlur={salir}
        />
      </Field>
    );
  };

  return (
    <div className="stack-sm preguntas">
      <section className="bloque-preguntas stack-sm">
        <h3>{t('pb_quien')}</h3>
        <div className="grid2">
          {campo('contacto_nombre')}
          {campo('contacto_telefono')}
        </div>
        {campo('en_nombre_de')}
        <div className="grid2">{campo('contacto_cargo', 'p_cargoOpcional')}</div>
      </section>

      <section className="bloque-preguntas stack-sm">
        <h3>{t('pb_evento')}</h3>
        <div className="field">
          <span>{t('p_tipo_evento')}</span>
          <div className="chips" role="group" aria-label={t('p_tipo_evento')}>
            {tipos.map((x) => (
              <button
                type="button"
                key={x}
                className={'chip-puesto' + (!otro && s.tipo_evento === x ? ' ok' : '')}
                aria-pressed={!otro && s.tipo_evento === x}
                onClick={() => {
                  setOtro(false);
                  cambiar({ tipo_evento: x }, true);
                }}
              >
                {x}
              </button>
            ))}
            <button
              type="button"
              className={'chip-puesto' + (otro ? ' ok' : '')}
              aria-pressed={otro}
              onClick={() => {
                setOtro(true);
                if (tipos.includes(s.tipo_evento ?? '')) cambiar({ tipo_evento: '' });
              }}
            >
              {t('p_tipoOtro')}
            </button>
          </div>
          {otro && (
            <input
              aria-label={t('p_tipo_evento')}
              value={s.tipo_evento ?? ''}
              maxLength={2000}
              autoFocus
              onChange={(e) => cambiar({ tipo_evento: e.target.value })}
              onBlur={salir}
            />
          )}
        </div>
        <div className="grid2">
          {campo('fecha')}
          {variosDias && campo('fecha_fin', 'p_fechaFinCorta')}
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={variosDias}
            onChange={(e) => {
              setVariosDias(e.target.checked);
              if (!e.target.checked && s.fecha_fin) cambiar({ fecha_fin: '' }, true);
            }}
          />
          <span>{t('p_variosDias')}</span>
        </label>
        {campo('misa')}
        {s.misa === 'si' && campo('preside')}
        <div className="grid2">
          {campo('ciudad')}
          {campo('lugar')}
          {campo('tiempo_total')}
          {campo('asistentes')}
        </div>
      </section>

      <section className="bloque-preguntas stack-sm">
        <h3>{t('pb_apoyo')}</h3>
        {campo('sonido_lugar')}
        {campo('cubre_comidas')}
        {campo('cubre_hospedaje')}
        {campo('cubre_transporte')}
        <Field label={t('p_intenciones')} hint={t('p_intencionesSub')}>
          <textarea value={valor.intenciones} maxLength={2000} onChange={(e) => onCambio({ ...valor, intenciones: e.target.value })} onBlur={salir} />
        </Field>
        {textoRepertorio && <p className="small muted">{textoRepertorio}</p>}
        {valor.intenciones.trim() && (
          <label className="check">
            <input
              type="checkbox"
              checked={valor.acepta === true}
              onChange={(e) => {
                const nuevo = { ...valor, acepta: e.target.checked };
                onCambio(nuevo);
                onSalir?.(nuevo);
              }}
            />
            <span>
              {modo === 'cliente' ? t('p_aceptoCliente') : t('p_aceptoEquipo')}
              {aviso && (
                <>
                  {' '}
                  <a href={aviso} target="_blank" rel="noopener noreferrer">
                    {t('p_aviso')}
                  </a>
                </>
              )}
            </span>
          </label>
        )}
        <details className="avanzado" open={masAbierto}>
          <summary>{t('p_algo_mas')}</summary>
          <textarea aria-label={t('p_algo_mas')} value={s.algo_mas ?? ''} maxLength={2000} onChange={(e) => cambiar({ algo_mas: e.target.value })} onBlur={salir} />
        </details>
      </section>
    </div>
  );
}

/** ¿Falta marcar la casilla de las intenciones? */
export const faltaAceptar = (r: Respuestas) => !!r.intenciones.trim() && r.acepta !== true;
