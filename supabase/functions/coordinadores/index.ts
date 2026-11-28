// Solo para el líder (con sesión). La lógica está en ../_shared/lider.ts.
import { manejarCoordinadores } from '../_shared/lider.ts';
import { auth, entorno } from '../_deno/entorno.ts';

Deno.serve((req) => manejarCoordinadores(req, entorno, auth));
