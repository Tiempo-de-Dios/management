# App del ministerio — Plan de trabajo

**Arrancó:** 2026-11-28 · **Estado:** diseño de la etapa 1 escrito en [docs/designs/organizacion-ministerio.md](docs/designs/organizacion-ministerio.md); revisión Goldfish cerrada el 2026-11-28 ([revision/](revision/README.md)); **etapa 1 (base de datos) construida el 2026-11-28**: `supabase/`, 23 pruebas pasando. **Etapa 2 (funciones del servidor) construida el 2026-11-28**: `link`, `link-lider` y `coordinadores`, 37 pruebas en total. **Etapa 3 (app Management) construida el 2026-11-28** en `app/`, con modo demo en el navegador (`npm run dev`, puerto 5179). **Etapa 4 (Riders con el servidor) construida el 2026-11-28**: D-133 en Riders (subida a su GitHub); la ida y vuelta del respaldo real pasa idéntica. Siguiente: etapa 5 (entrega: `DESPLIEGUE.md` y `README.md`). Pendiente del autor: P13 (Riders sin internet). Nombre de la app y de esta carpeta: provisionales.

App web **pública** para cualquier ministerio de música (decidir por lo general, no por las particularidades de un ministerio). Hermana de Riders: comparten la misma memoria.

Lo decidido y su porqué vive en [concepts_brief.md](concepts_brief.md), sección "Decisiones clave". Este archivo solo dice **qué sigue y en qué orden**.

---

## Método: Elephant Goldfish

1. **Brainstorm** ✓ — preguntas abiertas → revisión de 7 lentes Goldfish → `concepts_brief.md` → 7 preguntas contestadas por Memo.
2. **Draft** ✓ — `design_draft.md` → `docs/designs/organizacion-ministerio.md` a partir del brief, sección por sección, con el visto bueno de Memo en cada una.
3. **Review** ✓ — revisores Goldfish nuevos sobre el draft. Memo elige qué hallazgos atender y aprueba el diseño.
4. **Construcción** — por partes, contra los criterios de aceptación aprobados.

## La v1 en una línea

El líder y sus coordinadores ven sus eventos, lo que necesita cada uno y quién va. El líder propone la comitiva, manda **un link por evento al grupo de WhatsApp**, cada músico toca su nombre y contesta "Voy" / "No puedo", y el líder ve el estado de cada quien.

## Columna de la v1

Evento → puestos que hay que cubrir → comitiva propuesta → link al grupo → respuestas → vista del líder → rider con solo los confirmados.

## Piezas del modelo (decididas)

- **Persona** (una sola vez, aunque toque en varios ministerios) → **Membresía** (la persona dentro de un ministerio) → **Invitación** (una por persona y evento, con estado e historial).
- Todo el ministerio vive en un **servidor**; Riders deja de ser solo local.
- Cuentas solo para **líder** y **coordinador**; los músicos contestan sin cuenta.

## Etapas siguientes (misma app; nada de esto se corta)

**Orden:** 1) organización del ministerio (v1, en diseño) → 2) **contratación**, con su propio diseño EGM → 3) lo que siga.

- Link de contratación para clientes, cotización, contrato (que diga el alcance y eduque al cliente), pagos.
- Choques de fechas entre ministerios (el músico decide).
- Fecha límite para contestar, "solo puedo un día", varios líderes, permisos finos, avisos automáticos.
