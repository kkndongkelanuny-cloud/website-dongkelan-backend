const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const prisma = require('./config/prisma');
const sessionMiddleware = require('./config/session');
const authRoutes = require('./routes/auth.routes');
const mediaRoutes = require('./routes/media.routes');
const postRoutes = require('./routes/post.routes');
const adminPostRoutes = require('./routes/adminPost.routes');
const adminUserRoutes = require('./routes/adminUser.routes');
const contentRoutes = require('./routes/content.routes');
const adminContentRoutes = require('./routes/adminContent.routes');
const { LOCAL_UPLOAD_DIR } = require('./services/media.service');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

const app = express();

// Diperlukan saat deploy di belakang reverse proxy (Render/Railway/Nginx)
if (env.isProduction) {
  app.set('trust proxy', 1);
}

// Keamanan HTTP headers dasar (izinkan gambar diakses lintas origin oleh frontend)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Konfigurasi CORS (izinkan cookies/session dari frontend)
app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  })
);

// Parser body JSON & URL-encoded
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Static file untuk fallback upload lokal saat development
app.use('/uploads', express.static(LOCAL_UPLOAD_DIR));

// Session disimpan di tabel PostgreSQL `sessions`
app.use(sessionMiddleware);

// Endpoint Health Check (memastikan API dan koneksi database aktif)
app.get('/api/health', async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      success: true,
      message: 'Backend Website Padukuhan Dongkelan berjalan normal.',
      environment: env.nodeEnv,
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/admin/posts', adminPostRoutes);
app.use('/api/admin/users', adminUserRoutes);
app.use('/api', contentRoutes);
app.use('/api/admin', adminContentRoutes);

// 404 & Global Error Handler
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
