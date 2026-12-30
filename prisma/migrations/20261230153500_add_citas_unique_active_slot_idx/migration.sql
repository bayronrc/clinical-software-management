-- Prevent double-booking a doctor on the same active appointment slot
CREATE UNIQUE INDEX IF NOT EXISTS "citas_medico_fecha_activa_idx"
ON "citas" ("medico_id", "fecha")
WHERE "estado" IN ('PENDIENTE', 'CONFIRMADA', 'EN_SALA_DE_ESPERA', 'EN_ATENCION');
