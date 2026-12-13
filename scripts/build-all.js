#!/usr/bin/env node
/**
 * Cross-platform production build script (works on Windows, Linux, and Vercel).
 * 1. Builds Vue frontend (client -> server/public).
 * 2. Generates Prisma Client in server/.
 * 3. When DATABASE_URL is configured (e.g. Vercel + Neon) and SKIP_DB_SEED !== '1',
 *    pushes Prisma schema and runs idempotent prisma/seed.js (honoring DIRECT_URL if provided).
 * 4. Copies server/uploads -> server/public/uploads so Vercel CDN serves product photos,
 *    motor photos, generated SVG illustrations, and 3D .glb models statically at /uploads/*.
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const clientDir = path.join(rootDir, 'client');
const serverDir = path.join(rootDir, 'server');
const uploadsSrc = path.join(serverDir, 'uploads');
const uploadsDest = path.join(serverDir, 'public', 'uploads');

function run(command, cwd, extraEnv = {}) {
  console.log(`\n▶ [${path.relative(rootDir, cwd) || '.'}] ${command}`);
  execSync(command, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
}

// 1. Build Vue frontend into server/public
run('npm run build', clientDir);

// 2. Generate Prisma client (includes rhel-openssl-3.0.x for Vercel + native target)
run('npx prisma generate', serverDir);

// 3. Push schema & run idempotent seed when DATABASE_URL is present
const dbUrl = (process.env.DATABASE_URL || '').trim();
if (dbUrl && process.env.SKIP_DB_SEED !== '1') {
  const migrationUrl = (process.env.DIRECT_URL || '').trim() || dbUrl;
  const dbEnv = {
    DATABASE_URL: migrationUrl,
    UPLOADS_DIR: uploadsSrc,
  };
  run('npx prisma db push --skip-generate', serverDir, dbEnv);
  run('node prisma/seed.js', serverDir, dbEnv);
} else {
  console.log('\nℹ️  Melewati prisma db push & seed (DATABASE_URL kosong atau SKIP_DB_SEED=1).');
}

// 4. Copy static uploads into server/public/uploads for Vercel CDN
if (fs.existsSync(uploadsSrc)) {
  fs.mkdirSync(uploadsDest, { recursive: true });
  fs.cpSync(uploadsSrc, uploadsDest, { recursive: true, force: true });
  console.log(`\n✅ Menyalin aset statis ${path.relative(rootDir, uploadsSrc)} -> ${path.relative(rootDir, uploadsDest)}`);
}

console.log('\n🎉 Build selesai!');
