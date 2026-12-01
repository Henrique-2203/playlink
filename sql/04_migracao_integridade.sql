BEGIN;
SET LOCAL search_path = playlink, public;

-- A migração é interrompida se houver nomes ou e-mails ambíguos.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM usuarios GROUP BY lower(nome_usuario) HAVING count(*) > 1) THEN
    RAISE EXCEPTION 'Existem nomes de usuario duplicados sem distinguir maiusculas.';
  END IF;
  IF EXISTS (SELECT 1 FROM usuarios GROUP BY lower(email) HAVING count(*) > 1) THEN
    RAISE EXCEPTION 'Existem e-mails duplicados sem distinguir maiusculas.';
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS ux_usuarios_nome_ci ON usuarios (lower(nome_usuario));
CREATE UNIQUE INDEX IF NOT EXISTS ux_usuarios_email_ci ON usuarios (lower(email));
CREATE INDEX IF NOT EXISTS ix_usuario_jogos_jogo ON usuario_jogos (jogo_id, usuario_id);

-- Apenas o criador pode ocupar a posição de líder.
CREATE OR REPLACE FUNCTION fn_valida_entrada() RETURNS trigger AS $$
DECLARE g grupos%ROWTYPE; total INT;
BEGIN
  SELECT * INTO g FROM grupos WHERE grupo_id = NEW.grupo_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Grupo nao encontrado.'; END IF;
  IF NEW.cargo = 'lider' AND NEW.usuario_id <> g.lider_id THEN
    RAISE EXCEPTION 'Somente o criador pode ser lider.';
  END IF;
  IF NEW.cargo <> 'lider' THEN
    IF g.status = 'fechado' THEN RAISE EXCEPTION 'Este grupo esta fechado.'; END IF;
    SELECT count(*) INTO total FROM membros_grupo WHERE grupo_id = NEW.grupo_id;
    IF total >= g.max_membros THEN RAISE EXCEPTION 'Este grupo ja esta cheio.'; END IF;
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql SET search_path = playlink, public;

-- Recalcula também o destinatário anterior quando uma avaliação é transferida.
CREATE OR REPLACE FUNCTION fn_atualiza_reputacao() RETURNS trigger AS $$
DECLARE anterior INT; atual INT; uid INT;
BEGIN
  IF TG_OP <> 'INSERT' THEN anterior := OLD.avaliado_id; END IF;
  IF TG_OP <> 'DELETE' THEN atual := NEW.avaliado_id; END IF;
  FOR uid IN SELECT DISTINCT x FROM unnest(ARRAY[anterior, atual]) AS t(x)
             WHERE x IS NOT NULL ORDER BY x LOOP
    PERFORM 1 FROM usuarios WHERE usuario_id = uid FOR NO KEY UPDATE;
    UPDATE usuarios SET reputacao = COALESCE(
      (SELECT round(avg(nota)::numeric, 2) FROM avaliacoes WHERE avaliado_id = uid), 0)
    WHERE usuario_id = uid;
  END LOOP;
  RETURN NULL;
END $$ LANGUAGE plpgsql SET search_path = playlink, public;

-- Sincroniza reputações já existentes.
UPDATE usuarios u SET reputacao = COALESCE(
  (SELECT round(avg(a.nota)::numeric, 2) FROM avaliacoes a WHERE a.avaliado_id = u.usuario_id), 0)
WHERE u.reputacao IS DISTINCT FROM COALESCE(
  (SELECT round(avg(a.nota)::numeric, 2) FROM avaliacoes a WHERE a.avaliado_id = u.usuario_id), 0);
COMMIT;
