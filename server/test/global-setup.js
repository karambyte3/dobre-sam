import { execSync } from 'node:child_process';

// Нулира тестовата база преди всяко пускане на тестовете
export default function setup() {
  execSync('npx prisma db push --force-reset --skip-generate --accept-data-loss', {
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'ignore',
  });
}
