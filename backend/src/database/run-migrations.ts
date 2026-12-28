import 'dotenv/config';
import { AppDataSource } from './data-source';

async function runMigrations() {
  await AppDataSource.initialize();
  const executed = await AppDataSource.runMigrations();
  if (executed.length === 0) {
    console.log('Database migrations up to date (0 pending migrations).');
  } else {
    console.log(
      `Executed ${executed.length} migration(s): ${executed.map((m) => m.name).join(', ')}`,
    );
  }
  await AppDataSource.destroy();
}

runMigrations().catch((err) => {
  console.error('Migration runner failed:', err);
  process.exit(1);
});
