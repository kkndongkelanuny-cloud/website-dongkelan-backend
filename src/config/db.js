const { Pool } = require('pg');
const env = require('./env');

const pgPool = new Pool({
  connectionString: env.databaseUrl,
});

pgPool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

module.exports = pgPool;
