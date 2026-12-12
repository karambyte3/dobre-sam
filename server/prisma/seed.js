// Синтетични данни за демото. Пуска се при всеки `npm start`, но добавя данни само в празна база.
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  if ((await prisma.user.count()) > 0) {
    console.log('Базата вече има данни, seed се пропуска.');
    return;
  }

  const elder = await prisma.user.create({ data: { name: 'Баба Мария', role: 'elder', code: '111111' } });
  const relative = await prisma.user.create({ data: { name: 'Иван', role: 'relative', code: '222222' } });
  await prisma.link.create({ data: { elderId: elder.id, relativeId: relative.id, deadline: '11:00' } });

  // Check-in за последните 6 дни, с един пропуснат ден (преди 3 дни). Днес няма, за да се види статусът "чака се".
  for (let daysAgo = 1; daysAgo <= 6; daysAgo++) {
    if (daysAgo === 3) continue;
    const at = new Date();
    at.setDate(at.getDate() - daysAgo);
    at.setHours(8 + (daysAgo % 2), 10 + daysAgo * 7, 0, 0);
    await prisma.checkIn.create({ data: { id: randomUUID(), elderId: elder.id, createdAt: at } });
  }

  console.log('Seed: Баба Мария (код 111111) и Иван (код 222222).');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
