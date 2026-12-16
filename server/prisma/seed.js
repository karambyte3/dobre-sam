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

  // 60 дни история с 3 пропуснати дни и смесени настроения. Днес няма check-in, за да се види „Чака се“.
  // Последният пропуск е преди 21 дни, така серията е 20 поредни дни.
  const missed = new Set([21, 34, 47]);
  const moods = ['good', 'good', 'ok', 'good', null, 'good', 'bad', 'good', 'ok', 'good', 'good'];
  for (let daysAgo = 1; daysAgo <= 60; daysAgo++) {
    if (missed.has(daysAgo)) continue;
    const at = new Date();
    at.setDate(at.getDate() - daysAgo);
    at.setHours(7 + (daysAgo % 3), (daysAgo * 7) % 60, 0, 0);
    await prisma.checkIn.create({
      data: { id: randomUUID(), elderId: elder.id, createdAt: at, mood: moods[daysAgo % moods.length] },
    });
  }

  console.log('Seed: Баба Мария (код 111111) и Иван (код 222222).');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
