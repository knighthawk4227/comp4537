import bcrypt from 'bcrypt';
import { initDb, pool } from './db';

const accounts = [
  { name: 'John', email: 'john@john.com', password: '123', role: 'user' },
  { name: 'Admin', email: 'admin@admin.com', password: '111', role: 'admin' },
];

async function main() {
  await initDb();
  for (const a of accounts) {
    const hash = await bcrypt.hash(a.password, 12);
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE SET name = COALESCE(users.name, EXCLUDED.name)`,
      [a.name, a.email, hash, a.role],
    );
  }
  console.log('Seeded demo accounts');
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
