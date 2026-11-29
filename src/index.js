const env = require('./config/env');
const app = require('./app');
const prisma = require('./config/prisma');
const pgPool = require('./config/db');

const server = app.listen(env.port, () => {
  console.log(
    `[Server] Website Padukuhan Dongkelan Backend berjalan di http://localhost:${env.port} (${env.nodeEnv})`
  );
});

async function shutdown(signal) {
  console.log(`\n[Server] Menerima ${signal}, menutup koneksi dengan aman...`);
  server.close(async () => {
    await prisma.$disconnect();
    await pgPool.end();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
