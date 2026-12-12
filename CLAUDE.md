# Management — cómo se trabaja en este proyecto

App de management del ministerio, hermana de Riders: comparten base de datos y se rompen mutuamente. Antes de un cambio que cruce apps, leer `../ARQUITECTURA.md`. Plan en `PLAN.md` y despliegue en `DESPLIEGUE.md`.

## Antes de dar algo por terminado

1. Pruebas: `npm test` en `supabase/` (incluye `riders-ida-y-vuelta`) y `npx tsc --noEmit` y `npx vitest run` en `app/`.
2. `python3 proyectos/sistema/verificar.py management` (desde la carpeta `Sol`) tiene que dar **aceptado**. Revisa las reglas de `proyectos/sistema/contratos.json`.
3. Si alguien encuentra un error a mano, primero se agrega como prueba que lo reproduzca, y después se arregla.
4. Commit y push, solo con el visto bueno de Memo.
