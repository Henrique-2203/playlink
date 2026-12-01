import pg from 'pg';
import { readFile } from 'node:fs/promises';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Defina DATABASE_URL.');
const local = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname);
const destino = new URL(url);
for (const chave of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'ssl']) destino.searchParams.delete(chave);
const ca = process.env.DATABASE_CA_CERT?.replace(/\\n/g, '\n');
const c = new pg.Client({ connectionString: destino.toString(), ssl: local ? false : { rejectUnauthorized: true, ...(ca ? { ca } : {}) } });
try {
  await c.connect();
  await c.query('BEGIN');
  const { rows } = await c.query("SELECT 1 FROM pg_namespace WHERE nspname = 'playlink'");
  if (rows.length) throw new Error('O schema playlink ja existe. Use uma migracao, nao a instalacao.');
  for (const f of ['01_schema.sql', '02_dados_exemplo.sql']) {
    const sql = await readFile(new URL(`../sql/${f}`, import.meta.url), 'utf8');
    await c.query(sql);
  }
  await c.query('COMMIT');
  console.log('Banco inicializado.');
} catch (erro) {
  await c.query('ROLLBACK').catch(() => {});
  console.error(erro.message);
  process.exitCode = 1;
} finally {
  await c.end();
}
