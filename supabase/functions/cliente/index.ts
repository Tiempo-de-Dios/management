// Función pública (sin sesión): se despliega con --no-verify-jwt. La lógica está en ../_shared/cliente.ts.
import { manejarCliente } from '../_shared/cliente.ts';
import { entorno } from '../_deno/entorno.ts';

Deno.serve((req) => manejarCliente(req, entorno));
