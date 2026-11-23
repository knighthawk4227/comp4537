import { app } from './app';
import { config } from './config';
import { initDb } from './db';

async function main() {
  await initDb();
  app.listen(config.port, () => console.log(`API listening on ${config.port}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
