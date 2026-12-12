# Cómo desplegar Management (y Riders en modo servidor)

Guía para quien sube todo a Supabase y publica las apps. Memo no despliega: el código está listo en esta carpeta.

Diseños: [organizacion-ministerio.md](docs/designs/organizacion-ministerio.md) (etapa 1) y [contratacion.md](docs/designs/contratacion.md) (contratación).

## 1. Supabase

### Antes de empezar

- **Plan de pago.** El plan gratis pausa los proyectos sin uso, y entonces los links de músicos y clientes dejan de responder.
- **Postgres 15 o más nuevo** (P12). Revísalo en *Project Settings › Infrastructure*. Las vistas usan `security_invoker`, que necesita Postgres 15.
- **¿En qué proyecto?** Sin decidir: ver `../ECOSISTEMA.md` (la base será el núcleo compartido con otras apps de TdD, como Cifrados). Las migraciones ya pueden correr en un proyecto que tenga otras apps: solo quitan permisos a lo suyo (lo prueba `supabase/pruebas/convivencia.test.ts`). Aun así, nombres de tabla como `eventos` o `personas` chocarían con los de la Bitácora: **nunca en el proyecto de la Bitácora**.

### Base de datos

Aplica las migraciones **en orden**, desde `supabase/migrations/`, con `supabase db push` o pegándolas en el editor SQL:

| Archivo | Qué trae |
|---|---|
| `0001_modelo.sql` | Tablas de ministerios, integrantes, eventos, rider y comitiva |
| `0002_acceso.sql` | Reglas por fila: cada equipo ve solo lo suyo |
| `0003_reglas.sql` | Funciones del equipo y de los links |
| `0004_subir_riders.sql` | Subir los datos de Riders |
| `0005_correo_cuentas.sql` | Correo de cada cuenta |
| `0006_contratacion.sql` | Contratación, bloque 1: solicitud, cotización, contrato y firma |
| `0007_contratacion_despues.sql` | Contratación, bloque 2: pagos, cerrar, borrar datos del cliente, "Datos de hoy" |
| `0008_clausulas_por_tema.sql` | Cláusulas por tema: el otro lado de cada pregunta y rechazo de lo que nunca sale |
| `0009_quien_pone.sql` | ¿Quién pone qué?: tabla de lo normal en ajustes y `quien_pone` en los documentos |
| `0010_cambio_solo_si_confirmaron.sql` | "Qué cambió" (fecha, lugar, hora) solo se guarda si alguien ya había confirmado |
| `0011_arreglos_auditoria.sql` | Arreglos de la auditoría: "Borrar sus datos" choca con un Riders abierto, guardar en un evento borrado es choque, los invitados de un evento borrado se borran, nadie crea invitados en otro ministerio y el mapa viejo se quita al cambiar el lugar |
| `0012_link_notas.sql` | La página del músico muestra las notas del evento (las que van al rider, nunca las internas) |

**No cargues** `seed.sql` ni `seed-contratacion.sql`: son datos de prueba.

### Entrar a la app

En *Authentication*:
- activa **link mágico por correo** y **Google**;
- en *URL Configuration*, pon como direcciones de regreso las de Management y Riders publicadas;
- revisa el texto del correo de invitación (lo reciben los coordinadores).

### Funciones del servidor

Despliega las cuatro funciones de `supabase/functions/`:

```bash
supabase functions deploy link --no-verify-jwt
```

```bash
supabase functions deploy cliente --no-verify-jwt
```

```bash
supabase functions deploy link-lider
```

```bash
supabase functions deploy coordinadores
```

- `link` (músicos) y `cliente` (clientes de la contratación) son **públicas**: se abren desde WhatsApp sin cuenta. Por eso van con `--no-verify-jwt`; cada una revisa la llave de su link.
- `link-lider` y `coordinadores` piden sesión.

### Secretos de las funciones

En *Edge Functions › Secrets*:

| Variable | Qué es |
|---|---|
| `LINK_SECRETO` | Una cadena larga al azar (por ejemplo, `openssl rand -base64 48`). Firma todos los links: de grupo, personales y de clientes. |
| `URL_MANAGEMENT` | La dirección pública de Management, sin `/` al final. Con ella se arman los links. |
| `SUPABASE_DB_URL` | La conexión directa a la base (Supabase suele ponerla sola; revisa que exista). |

**Sobre `LINK_SECRETO`:**
- **Si se filtra:** cualquiera podría armar links válidos. Cámbialo.
- **Si se cambia:** dejan de servir **todos** los links, también los de clientes con contrato firmado. Hay que reenviarlos con "Sacar link nuevo" (grupos) y "Nuevo link" (clientes). El cliente conserva el PDF que ya descargó.

La contratación no agrega variables nuevas: usa `LINK_SECRETO` y `URL_MANAGEMENT`.

## 2. Las apps

Las dos son páginas estáticas (React + Vite). **Cada app va en su propio dominio** (Memo, 2026-12-02; cierra P11): Riders en `riders.tiempodedios.mx` y Management en el suyo. Las dos usan la misma base, así que la cuenta es la misma; la primera vez que alguien abre "Ver rider" entra una vez en Riders y su sesión queda guardada ahí.

```bash
cd app && npm ci && npm run build
```

Sube `app/dist/`. Variables de Management (en el hosting, al construir):

| Variable | Qué es |
|---|---|
| `VITE_SUPABASE_URL` | La dirección del proyecto de Supabase |
| `VITE_SUPABASE_ANON_KEY` | La llave pública (anon) |
| `VITE_URL_RIDERS` | Dónde vive Riders, para "Ver rider" |

Sin `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, Management corre en **modo demo** (datos de prueba en el navegador).

Riders usa las mismas `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` para su modo servidor.

## 3. Lista de revisión (lo que las pruebas automáticas no cubren)

Las pruebas corren con PGlite, que imita Supabase pero no es Supabase. Ya desplegado, revisa a mano:

**Etapa 1**
- [ ] Entrar con correo y con Google.
- [ ] Invitar a un coordinador y que pueda entrar.
- [ ] Abrir el link del grupo desde WhatsApp, en iPhone y en Android.
- [ ] Que las funciones respondan desde el navegador (CORS).
- [ ] "Ver rider" sin volver a entrar.
- [ ] El modo servidor de Riders con un **ministerio de prueba**, antes de subir datos reales.

**Contratación**
- [ ] En Ajustes, encender la contratación y llenar tarifas y cláusulas.
- [ ] Mandar un link de cliente por WhatsApp; abrirlo en un teléfono **sin sesión** y contestar.
- [ ] Mandar la cotización, aceptarla desde el teléfono, mandar el contrato y firmarlo con el dedo.
- [ ] Descargar el PDF en el teléfono (con logo, si el ministerio tiene).
- [ ] Anotar un pago y ver que se quita "Anticipo sin anotar".
- [ ] "Descargar todo" en Ajustes.
- [ ] Desde Riders, intentar borrar un ministerio que ya mandó documentos: debe salir el aviso "sin permiso" y el ministerio vuelve a aparecer.
- [ ] Antes de usar las cláusulas de ejemplo, que las revise un abogado (P1: el valor legal de la firma).
