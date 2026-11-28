// Arma pruebas/respaldo-prueba.json con los 3 casos fijos de Riders y lo que falta para que la prueba sirva.
// Sin datos reales. Se corre a mano: npx vite-node pruebas/generar-respaldo.ts
import { writeFileSync } from 'node:fs';
import { ejemplos } from '../../../app-riders/app/src/seed';
import { nuevaVersion } from '../../../app-riders/app/src/versiones';
import type { AppData } from '../../../app-riders/app/src/model';

const mins = ejemplos('es');
const m = mins[0];
m.marca = { principal: '#1f3a5f', apoyo: '#c8a24a' };
m.equipo = [
  { id: 'eq_foh', nombre: 'Persona Sala', funcion: 'Ingeniero de sala', telefono: '5550000001' },
  { id: 'eq_mon', nombre: 'Persona Monitores', funcion: 'Monitores' },
];
// Un integrante movido de lugar: el orden importa para los canales.
m.integrantes = [m.integrantes[1], m.integrantes[0], ...m.integrantes.slice(2)];
const [e0, e1] = m.eventos;
e0.fecha = '2027-02-13';
e0.fin = '2027-02-14';
e0.horarios = { ...e0.horarios, llegada: '17:00' };
e0.logistica = { ...(e0.logistica ?? {}), equipo: ['eq_foh'] } as typeof e0.logistica;
e0.versiones = [nuevaVersion(m, e0, 'es')];
e0.versiones[0].fecha = '2027-01-10T12:00:00.000Z';
if (e1) {
  e1.fecha = 'el sábado que viene'; // una fecha que no se entiende
  e1.horarios = { ...e1.horarios, llegada: 'temprano' };
}
const datos: AppData = { version: 1, ministerios: mins, idioma: 'es', modo: 'pro' } as AppData;
writeFileSync(new URL('./respaldo-prueba.json', import.meta.url), JSON.stringify(datos, null, 1));
console.log('ministerios', mins.length, 'eventos', mins.map((x) => x.eventos.length));
