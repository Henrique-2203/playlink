// Ponto de entrada na Vercel: uma funcao que atende tudo em /api/*
import { criarApp } from '../src/app.js';
import { conectar } from '../src/db.js';
const segredo = process.env.SESSION_SECRET;
if (!segredo || segredo.length < 32) throw new Error('Defina SESSION_SECRET com pelo menos 32 caracteres.');
const app = criarApp({ db: conectar(process.env.DATABASE_URL), segredo });
export default app;
