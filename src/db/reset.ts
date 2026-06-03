import { resetDatabase, pool } from './init';

async function main(): Promise<void> {
  try {
    await resetDatabase();
    console.log('Database reset completed successfully');
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('Database reset failed:', error);
    await pool.end();
    process.exit(1);
  }
}

main();
