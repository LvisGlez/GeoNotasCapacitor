import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = resolve(root, '.env');
const exampleFile = resolve(root, '.env.example');
const outputFile = resolve(root, 'src/environments/environment.ts');
const requiredKeys = ['SUPABASE_URL', 'SUPABASE_ANON_KEY'];

/** Convierte el contenido de un archivo .env en un objeto clave-valor. */
function parseEnv(text) {
  const values = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match) {
      values[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
  return values;
}

/** Detiene el proceso si la llave es una service_role o secret key. */
function assertPublicKey(key) {
  const payload = key.split('.')[1];
  let role = null;
  if (payload) {
    try {
      role = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')).role;
    } catch {
      role = null;
    }
  }
  if (key.startsWith('sb_secret_') || role === 'service_role') {
    console.error('[set-env] SUPABASE_ANON_KEY no puede ser una service_role ni una secret key.');
    process.exit(1);
  }
}

const source = existsSync(envFile) ? envFile : exampleFile;
if (source === exampleFile) {
  console.warn('[set-env] No existe .env; se usan los valores ficticios de .env.example.');
}

const env = parseEnv(readFileSync(source, 'utf8'));
for (const key of requiredKeys) {
  env[key] = process.env[key] ?? env[key];
  if (!env[key]) {
    console.error(`[set-env] Falta ${key} en ${source}.`);
    process.exit(1);
  }
}
assertPublicKey(env.SUPABASE_ANON_KEY);

const content = `// Archivo generado por scripts/set-env.mjs a partir de .env. No lo edites ni lo subas a git.
export const environment = {
  supabaseUrl: ${JSON.stringify(env.SUPABASE_URL)},
  supabaseAnonKey: ${JSON.stringify(env.SUPABASE_ANON_KEY)},
};
`;

mkdirSync(dirname(outputFile), { recursive: true });
writeFileSync(outputFile, content);
console.log(
  `[set-env] src/environments/environment.ts generado desde ${source === envFile ? '.env' : '.env.example'}.`,
);
