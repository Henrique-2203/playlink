import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const db = new PGlite();
const ler = f => readFile(new URL(f, import.meta.url), 'utf8');
const q = async (s, p) => (await db.query(s, p)).rows;
try {
  const schema = await ler('01_schema.sql');
  await db.exec(schema);
  await db.exec(await ler('02_dados_exemplo.sql'));
  await db.exec('SET search_path = playlink, public');
  const antes = await q('SELECT usuario_id, nome_usuario FROM usuarios ORDER BY usuario_id');
  await assert.rejects(db.exec(schema), /already exists/i);
  assert.deepEqual(await q('SELECT usuario_id, nome_usuario FROM usuarios ORDER BY usuario_id'), antes);
  const migracao = await ler('04_migracao_integridade.sql');
  await db.exec(migracao);
  await db.exec(migracao);
  assert.deepEqual(await q('SELECT usuario_id, nome_usuario FROM usuarios ORDER BY usuario_id'), antes);
  await assert.rejects(db.exec("INSERT INTO usuarios(nome_usuario,email,senha_hash) VALUES ('TONIZ2','novo@exemplo.com','h')"), /duplicate|unique/i);
  await assert.rejects(db.exec("INSERT INTO usuarios(nome_usuario,email,senha_hash) VALUES ('novo123','TONIZ2@EXEMPLO.COM','h')"), /duplicate|unique/i);
  await assert.rejects(db.exec("INSERT INTO membros_grupo(grupo_id,usuario_id,cargo) SELECT g.grupo_id,u.usuario_id,'lider' FROM grupos g,usuarios u WHERE g.titulo='Trio de elite' AND u.nome_usuario='Luna.exe'"), /criador/i);
  await db.exec(`UPDATE avaliacoes SET avaliado_id=(SELECT usuario_id FROM usuarios WHERE nome_usuario='Pixel.Sam')
    WHERE avaliador_id=(SELECT usuario_id FROM usuarios WHERE nome_usuario='vitorbr')
      AND avaliado_id=(SELECT usuario_id FROM usuarios WHERE nome_usuario='toniz2')`);
  const rep = async nome => Number((await q('SELECT reputacao FROM usuarios WHERE nome_usuario=$1',[nome]))[0].reputacao);
  assert.equal(await rep('toniz2'),4);
  assert.equal(await rep('Pixel.Sam'),5);
  await db.exec("DELETE FROM avaliacoes WHERE avaliado_id=(SELECT usuario_id FROM usuarios WHERE nome_usuario='Pixel.Sam')");
  assert.equal(await rep('Pixel.Sam'),0);
  console.log('Integridade: instalacao, migracao, duplicidade, lideranca e reputacao OK');
} finally { await db.close(); }
