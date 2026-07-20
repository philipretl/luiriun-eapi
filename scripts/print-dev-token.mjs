/**
 * Imprime un JWT S2S válido para pruebas locales (firmado con S2S_JWT_SECRET).
 * Uso:  pnpm token:dev      (carga .env automáticamente)
 */
import { createHmac } from 'node:crypto';

const b64url = (input) =>
  Buffer.from(input).toString('base64')
    .replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

const secret = process.env.S2S_JWT_SECRET;
if (!secret) {
  console.error('Falta S2S_JWT_SECRET. Corre: pnpm token:dev (usa .env).');
  process.exit(1);
}

const now = Math.floor(Date.now() / 1000);
const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
const payload = b64url(JSON.stringify({ sub: 'luriun-api', iat: now, exp: now + 60 * 60 * 12 }));
const data = `${header}.${payload}`;
const sig = b64url(createHmac('sha256', secret).update(data).digest());
console.log(`${data}.${sig}`);
