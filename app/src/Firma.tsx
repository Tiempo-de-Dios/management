// El cuadro para firmar con el dedo o el mouse (plan, punto 16). Guarda los puntos entre 0 y 1.
import { useEffect, useRef, useState } from 'react';
import type { T } from './i18n';

type Trazo = [number, number][][];

export function Firma({ t, onCambio }: { t: T; onCambio: (trazo: Trazo | null) => void }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const [trazo, setTrazo] = useState<Trazo>([]);
  const dibujando = useRef(false);
  const ultimo = useRef<Trazo>([]);
  ultimo.current = trazo;

  // Redibuja cuando cambia el trazo o el tamaño del cuadro.
  useEffect(() => {
    const c = lienzo.current!;
    const pintar = () => {
      const r = c.getBoundingClientRect();
      c.width = r.width * devicePixelRatio;
      c.height = r.height * devicePixelRatio;
      const g = c.getContext('2d')!;
      g.scale(devicePixelRatio, devicePixelRatio);
      g.lineWidth = 2;
      g.lineCap = g.lineJoin = 'round';
      g.strokeStyle = getComputedStyle(c).color;
      for (const l of trazo) {
        g.beginPath();
        l.forEach(([x, y], i) => (i ? g.lineTo(x * r.width, y * r.height) : g.moveTo(x * r.width, y * r.height)));
        g.stroke();
      }
    };
    pintar();
    window.addEventListener('resize', pintar);
    return () => window.removeEventListener('resize', pintar);
  }, [trazo]);

  const punto = (e: React.PointerEvent): [number, number] => {
    const r = lienzo.current!.getBoundingClientRect();
    const f = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000;
    return [f((e.clientX - r.left) / r.width), f((e.clientY - r.top) / r.height)];
  };
  const total = (x: Trazo) => x.reduce((s, l) => s + l.length, 0);
  const avisar = (x: Trazo) => onCambio(total(x) >= 2 ? x : null);

  return (
    <div className="firma stack-xs">
      <canvas
        ref={lienzo}
        className="firma-cuadro"
        aria-label={t('c_firmaDentro')}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dibujando.current = true;
          setTrazo((x) => [...x, [punto(e)]]);
        }}
        onPointerMove={(e) => {
          if (!dibujando.current) return;
          const p = punto(e);
          setTrazo((x) => (total(x) >= 3000 ? x : [...x.slice(0, -1), [...x[x.length - 1], p]]));
        }}
        onPointerUp={() => {
          dibujando.current = false;
          avisar(ultimo.current);
        }}
        // El teléfono canceló el toque (llamada, gesto del sistema): se termina el trazo igual que al soltar.
        onPointerCancel={() => {
          dibujando.current = false;
          avisar(ultimo.current);
        }}
      />
      <div className="row-between">
        <span className="hint">{t('c_firmaDentro')}</span>
        <button
          type="button"
          className="link"
          onClick={() => {
            setTrazo([]);
            onCambio(null);
          }}
        >
          {t('c_borrarFirma')}
        </button>
      </div>
    </div>
  );
}
