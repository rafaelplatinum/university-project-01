const fs = require('fs');
const os = require('os');
const path = require('path');

const DEFAULT_UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
const BUNDLED_UPLOADS_DIR = path.resolve(__dirname, '../../public/uploads');

function resolveUploadsDir() {
  if (process.env.UPLOADS_DIR) {
    return path.resolve(process.env.UPLOADS_DIR);
  }
  // On Vercel serverless runtime (/var/task is read-only), fall back to OS tmpdir.
  if (process.env.VERCEL && process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.resolve(os.tmpdir(), 'hextitanium-uploads');
  }
  try {
    fs.mkdirSync(DEFAULT_UPLOADS_DIR, { recursive: true });
    fs.accessSync(DEFAULT_UPLOADS_DIR, fs.constants.W_OK);
    return DEFAULT_UPLOADS_DIR;
  } catch {
    return path.resolve(os.tmpdir(), 'hextitanium-uploads');
  }
}

const UPLOADS_DIR = resolveUploadsDir();

// Resolve public upload URLs inside the configured storage root, including in tests.
function uploadPath(url) {
  if (!url?.startsWith('/uploads/')) throw new Error('URL unggahan tidak valid.');
  const target = path.resolve(UPLOADS_DIR, url.slice('/uploads/'.length));
  const relative = path.relative(UPLOADS_DIR, target);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('Lokasi unggahan tidak valid.');
  }
  return target;
}

module.exports = { UPLOADS_DIR, BUNDLED_UPLOADS_DIR, uploadPath };
