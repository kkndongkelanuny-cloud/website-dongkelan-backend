const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const env = require('./env');
const pgPool = require('./db');

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const sessionMiddleware = session({
  store: new pgSession({
    pool: pgPool,
    tableName: 'sessions',
    createTableIfMissing: false, // Tabel sessions sudah dibuat lewat migrasi Prisma
  }),
  name: 'dongkelan.sid',
  secret: env.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true, // Tidak bisa dibaca JavaScript browser (mencegah pencurian cookie via XSS)
    secure: env.isProduction, // Wajib HTTPS di production, boleh HTTP di localhost dev
    sameSite: env.isProduction ? 'none' : 'lax',
    maxAge: ONE_DAY_MS,
  },
});

module.exports = sessionMiddleware;
