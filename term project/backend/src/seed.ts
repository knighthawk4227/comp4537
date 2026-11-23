import bcrypt from 'bcrypt';
import { initDb, pool } from './db';

const accounts = [
  { email: 'john@john.com', password: '123', role: 'user' },
  { email: 'admin@admin.com', password: '111', role: 'admin' },
];

async function main() {
  await initDb();
  for (const a of accounts) {
    const hash = await bcrypt.hash(a.password, 12);
    await pool.query(
      'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING',
      [a.email, hash, a.role],
    );
  }
  console.log('Seeded demo accounts');
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
