import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// Error visto en ministerios.tiempodedios.mx (2026-12-14): sin esto Hostinger manda el .wasm como text/plain.
test('el .htaccess publicado sirve el WebAssembly como application/wasm', () => {
  expect(readFileSync(new URL('../public/.htaccess', import.meta.url), 'utf8')).toMatch(/^AddType application\/wasm \.wasm$/m);
});
