/**
 * Script de Migración de Colecciones Bingotenango
 * Copia las 10 colecciones de Bingo desde el proyecto Firebase de origen
 * (ej. lluviadeideas-educativo) hacia el nuevo proyecto Firebase independiente,
 * conservando exactamente los mismos IDs de documento.
 *
 * Uso:
 *   1. Crea un archivo `.env.migrate` junto a este proyecto con las variables
 *      SOURCE_* y TARGET_* descritas abajo.
 *   2. Ejecuta: npm run migrate:bingo
 */
import fs from 'node:fs';
import path from 'node:path';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs, doc, writeBatch } from 'firebase/firestore';

const BINGO_COLLECTIONS = [
  'bingo_games',
  'bingo_cards',
  'bingo_winners_history',
  'bingo_codes',
  'bingo_promoters',
  'bingo_orders',
  'bingo_access_tokens',
  'bingo_scheduled_games',
  'bingo_players',
  'bingo_settings',
];

function loadMigrateEnv() {
  const candidates = ['.env.migrate', '.env'];
  for (const filename of candidates) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      const val = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

function readFirebaseEnv(prefix) {
  return {
    apiKey: process.env[`${prefix}_API_KEY`],
    authDomain: process.env[`${prefix}_AUTH_DOMAIN`],
    projectId: process.env[`${prefix}_PROJECT_ID`],
    storageBucket: process.env[`${prefix}_STORAGE_BUCKET`],
    messagingSenderId: process.env[`${prefix}_MESSAGING_SENDER_ID`],
    appId: process.env[`${prefix}_APP_ID`],
  };
}

async function main() {
  loadMigrateEnv();

  const sourceConfig = readFirebaseEnv('SOURCE_FIREBASE');
  const targetConfig = readFirebaseEnv('TARGET_FIREBASE');

  if (!sourceConfig.projectId || !targetConfig.projectId) {
    console.error(`
❌ Faltan variables SOURCE_FIREBASE_* o TARGET_FIREBASE_*.
Crea un archivo .env.migrate en bingotenango-standalone/ con este formato:

SOURCE_FIREBASE_API_KEY=...
SOURCE_FIREBASE_AUTH_DOMAIN=...
SOURCE_FIREBASE_PROJECT_ID=lluviadeideas-educativo
SOURCE_FIREBASE_STORAGE_BUCKET=...
SOURCE_FIREBASE_MESSAGING_SENDER_ID=...
SOURCE_FIREBASE_APP_ID=...
SOURCE_ADMIN_EMAIL=lluviadeideaseditorial@gmail.com
SOURCE_ADMIN_PASSWORD=...

TARGET_FIREBASE_API_KEY=...
TARGET_FIREBASE_AUTH_DOMAIN=...
TARGET_FIREBASE_PROJECT_ID=...
TARGET_FIREBASE_STORAGE_BUCKET=...
TARGET_FIREBASE_MESSAGING_SENDER_ID=...
TARGET_FIREBASE_APP_ID=...
TARGET_ADMIN_EMAIL=lluviadeideaseditorial@gmail.com
TARGET_ADMIN_PASSWORD=...
`);
    process.exit(1);
  }

  const sourceApp = initializeApp(sourceConfig, 'source');
  const targetApp = initializeApp(targetConfig, 'target');

  const sourceAuth = getAuth(sourceApp);
  const targetAuth = getAuth(targetApp);

  if (process.env.SOURCE_ADMIN_EMAIL && process.env.SOURCE_ADMIN_PASSWORD) {
    await signInWithEmailAndPassword(sourceAuth, process.env.SOURCE_ADMIN_EMAIL, process.env.SOURCE_ADMIN_PASSWORD);
    console.log(`🔐 Autenticado en origen (${sourceConfig.projectId})`);
  }
  if (process.env.TARGET_ADMIN_EMAIL && process.env.TARGET_ADMIN_PASSWORD) {
    await signInWithEmailAndPassword(targetAuth, process.env.TARGET_ADMIN_EMAIL, process.env.TARGET_ADMIN_PASSWORD);
    console.log(`🔐 Autenticado en destino (${targetConfig.projectId})`);
  }

  const sourceDb = getFirestore(sourceApp);
  const targetDb = getFirestore(targetApp);

  let totalDocs = 0;

  for (const colName of BINGO_COLLECTIONS) {
    const snap = await getDocs(collection(sourceDb, colName));
    if (snap.empty) {
      console.log(`⚪ ${colName}: 0 documentos (omitida)`);
      continue;
    }

    const docs = snap.docs;
    const chunkSize = 400;
    for (let i = 0; i < docs.length; i += chunkSize) {
      const batch = writeBatch(targetDb);
      const chunk = docs.slice(i, i + chunkSize);
      for (const docSnap of chunk) {
        batch.set(doc(targetDb, colName, docSnap.id), docSnap.data());
      }
      await batch.commit();
    }

    totalDocs += docs.length;
    console.log(`✅ ${colName}: ${docs.length} documentos migrados.`);
  }

  console.log(`\n🎉 Migración completada. Total de documentos copiados: ${totalDocs}`);
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Error durante la migración:', err);
  process.exit(1);
});
