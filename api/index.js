const app = require('../server/src/app');
const prisma = require('../server/src/db');
const { syncPermissionCatalog } = require('../server/src/utils/permissions');

let initPromise = null;

function ensureInitialized() {
  if (!initPromise) {
    initPromise = syncPermissionCatalog(prisma).catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

module.exports = async (req, res) => {
  try {
    await ensureInitialized();
  } catch (err) {
    console.error('Gagal menyelaraskan daftar hak akses:', err.message);
    if (req.url && req.url.startsWith('/api/health')) {
      return app(req, res);
    }
    return res.status(500).json({
      error: 'Koneksi database gagal saat inisialisasi server. Periksa konfigurasi DATABASE_URL.',
    });
  }
  return app(req, res);
};
