// Създава server/.env при първото `npm install`, ако още го няма.
// Така проектът тръгва без ръчни настройки, а всяка инсталация получава собствен таен ключ.
import { existsSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const envPath = fileURLToPath(new URL('../.env', import.meta.url));

if (!existsSync(envPath)) {
  const lines = [
    'DATABASE_URL="file:./dev.db"',
    `JWT_SECRET="${randomBytes(32).toString('hex')}"`,
    'JWT_ALG="HS256"',
    'PORT=3001',
    '',
  ];
  writeFileSync(envPath, lines.join('\n'));
  console.log('Създаден е server/.env с настройки по подразбиране.');
}
