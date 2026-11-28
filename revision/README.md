# Revisión del diseño (Elephant Goldfish) — cerrada el 2026-11-28

**Diseño revisado:** [docs/designs/organizacion-ministerio.md](../docs/designs/organizacion-ministerio.md)

| Etapa | Reporte | Resultado |
| --- | --- | --- |
| 5 · Alejarse (zoom-out + catalizador) | [zoom_out_report.md](zoom_out_report.md) | 2 bloqueantes corregidos; el autor cambió a avisos en vez de cambios automáticos y quitó la cookie |
| 6 · Comprensión | [comprehension_report.md](comprehension_report.md) | Sin bloqueantes; 7 huecos de claridad corregidos |
| 7 · Crítica, ronda 1 | [critic_report.md](critic_report.md) | 3 bloqueantes corregidos |
| 7 · Crítica, ronda 2 | [critic_report_ronda2.md](critic_report_ronda2.md) | Sin bloqueantes; mayores corregidos; el autor pasó a la etapa 8 |
| 8 · Alejarse otra vez | [intermediate_zoom_out_report.md](intermediate_zoom_out_report.md) | Sin bloqueantes; el diseño se simplificó |
| 9 · Listo para construir | [implementation_readiness_report.md](implementation_readiness_report.md) | El autor eligió la opción A (Riders en piezas, sin romper nada) |
| 9 · Re-revisión | [implementation_readiness_report_re.md](implementation_readiness_report_re.md) | 6 bloqueantes finos corregidos; el autor aprobó aplicar todo y cerrar |

**Lo que queda abierto:**
- **P13, Riders sin internet:** la decide el autor.
- **P7, P8, P11 y P12:** son para quien despliega o para antes de publicar.

**Cómo se verifica lo que la revisión ya no volvió a mirar:** con las pruebas del plan.
- La ida y vuelta de los datos de Riders: con el respaldo de prueba y con el de Memo, solo en local.
- Las pruebas actuales de Riders, que tienen que pasar sin tocarlas.
- El modo local, con `/probar-riders`.
