import { app } from './app';
import { config } from './config';
import { initDb } from './db';
import { startChecker } from './checker';

async function main() {
  await initDb();
  app.listen(config.port, () => console.log(`API listening on ${config.port}`));
  startChecker();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
