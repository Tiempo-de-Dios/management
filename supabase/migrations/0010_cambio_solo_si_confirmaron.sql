-- 0010 · "Qué cambió" solo si alguien ya había confirmado (Memo, 2026-12-02: "Solo si ya alguien confirmó").
-- Antes se guardaba con cualquier cambio de fecha, lugar u hora, y el link de los músicos decía, por ejemplo,
-- "Cambió el lugar: antes —, ahora Ameca" en un evento recién creado, al que nadie había contestado (R4 es para quien confirmó).
-- Si nadie ha confirmado (ni está por reconfirmar), completar o corregir el evento no deja aviso y borra el que hubiera.
create or replace function antes_de_cambiar_evento() returns trigger language plpgsql as $$
begin
  if new.fecha is distinct from old.fecha or new.fecha_fin is distinct from old.fecha_fin
     or new.lugar is distinct from old.lugar or new.hora_llegada is distinct from old.hora_llegada then
    if exists (select 1 from invitaciones where evento_id = new.id and estado in ('confirmo', 'por_reconfirmar')) then
      new.cambio_anterior := jsonb_build_object(
        'fecha', old.fecha, 'fecha_fin', old.fecha_fin, 'lugar', old.lugar,
        'hora_llegada', to_char(old.hora_llegada, 'HH24:MI'), 'en', now());
    else
      new.cambio_anterior := null;
    end if;
  end if;
  return new;
end $$;
