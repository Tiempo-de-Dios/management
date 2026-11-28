// Para el líder y los coordinadores (con sesión). La lógica está en ../_shared/lider.ts.
import { manejarLinkLider } from '../_shared/lider.ts';
import { auth, entorno } from '../_deno/entorno.ts';

Deno.serve((req) => manejarLinkLider(req, entorno, auth));
