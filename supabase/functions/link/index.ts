// Función pública (sin sesión): se despliega con --no-verify-jwt. La lógica está en ../_shared/link.ts.
import { manejarLink } from '../_shared/link.ts';
import { entorno } from '../_deno/entorno.ts';

Deno.serve((req) => manejarLink(req, entorno));
