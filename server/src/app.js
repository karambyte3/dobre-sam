import express from 'express';
import { z } from 'zod';
import { prisma } from './db.js';
import { createToken, requireAuth, requireRole } from './auth.js';
import { todayStatus, monthDays, streak } from './status.js';
import { now, setNow, resetClock, isSimulated } from './clock.js';

export const app = express();
app.use(express.json());

const loginSchema = z.object({ code: z.string().trim().min(4).max(12) });
// z.object премахва непознати полета: подаден elderId в тялото просто се игнорира
const checkInSchema = z.object({ id: z.uuid() });
const moodSchema = z.object({ mood: z.enum(['good', 'ok', 'bad'], 'Невалидно настроение') });
const monthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Месецът трябва да е във формат ГГГГ-ММ')
  .optional();
const settingsSchema = z.object({
  deadline: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Часът трябва да е във формат ЧЧ:ММ'),
});

const recentCheckIns = (elderId, days = 7) =>
  prisma.checkIn.findMany({
    where: { elderId, createdAt: { gte: new Date(now().getTime() - (days + 1) * 864e5) } },
  });

// Достатъчно назад, за да се преброи серията от поредни дни
const STREAK_DAYS = 366;

const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

// Връзката между близкия и възрастния или 403
async function linkFor(req, res) {
  const elderId = Number(req.params.elderId);
  const link = Number.isInteger(elderId)
    ? await prisma.link.findUnique({
        where: { elderId_relativeId: { elderId, relativeId: req.user.id } },
        include: { elder: true },
      })
    : null;
  if (!link) res.status(403).json({ error: 'Нямате достъп до този човек' });
  return link;
}

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/login', async (req, res) => {
  const { code } = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { code } });
  if (!user) return res.status(401).json({ error: 'Грешен код' });
  res.json({ token: await createToken(user), user: { id: user.id, name: user.name, role: user.role } });
});

// --- Възрастен ---

app.post('/api/checkins', requireAuth, requireRole('elder'), async (req, res) => {
  const { id } = checkInSchema.parse(req.body);
  const existing = await prisma.checkIn.findUnique({ where: { id } });
  if (existing) {
    // Повторно изпращане на същия запис (напр. след връзка): не се дублира
    if (existing.elderId !== req.user.id) return res.status(409).json({ error: 'Конфликт на идентификатора' });
    return res.status(200).json(existing);
  }
  const checkIn = await prisma.checkIn.create({ data: { id, elderId: req.user.id, createdAt: now() } });
  res.status(201).json(checkIn);
});

app.put('/api/checkins/:id/mood', requireAuth, requireRole('elder'), async (req, res) => {
  const { mood } = moodSchema.parse(req.body);
  const checkIn = await prisma.checkIn.findUnique({ where: { id: req.params.id } });
  if (!checkIn || checkIn.elderId !== req.user.id) return res.status(404).json({ error: 'Няма такъв запис' });
  res.json(await prisma.checkIn.update({ where: { id: checkIn.id }, data: { mood } }));
});

app.get('/api/elder/today', requireAuth, requireRole('elder'), async (req, res) => {
  const checkIns = await recentCheckIns(req.user.id, 1);
  const { status, at, lastAt, mood } = todayStatus({ checkIns, deadline: '23:59', now: now() });
  res.json({ checkedIn: status === 'ok', at, lastAt, mood });
});

// --- Близък ---

app.get('/api/dashboard', requireAuth, requireRole('relative'), async (req, res) => {
  const links = await prisma.link.findMany({
    where: { relativeId: req.user.id },
    include: { elder: true },
    orderBy: { id: 'asc' },
  });
  const elders = await Promise.all(
    links.map(async (link) => {
      const checkIns = await recentCheckIns(link.elderId, STREAK_DAYS);
      return {
        id: link.elder.id,
        name: link.elder.name,
        ...todayStatus({ checkIns, deadline: link.deadline, now: now() }),
        streak: streak({ checkIns, now: now() }),
      };
    }),
  );
  res.json({ elders });
});

app.get('/api/history/:elderId', requireAuth, requireRole('relative'), async (req, res) => {
  const link = await linkFor(req, res);
  if (!link) return;
  const month = monthSchema.parse(req.query.month) ?? monthKey(now());
  const [y, m] = month.split('-').map(Number);
  const checkIns = await prisma.checkIn.findMany({
    where: { elderId: link.elderId, createdAt: { gte: new Date(y, m - 1, 1), lt: new Date(y, m, 1) } },
  });
  const recent = await recentCheckIns(link.elderId, STREAK_DAYS);
  res.json({
    name: link.elder.name,
    deadline: link.deadline,
    month,
    days: monthDays({ checkIns, deadline: link.deadline, month, now: now() }),
    streak: streak({ checkIns: recent, now: now() }),
  });
});

app.get('/api/settings/:elderId', requireAuth, requireRole('relative'), async (req, res) => {
  const link = await linkFor(req, res);
  if (!link) return;
  res.json({ name: link.elder.name, deadline: link.deadline });
});

app.put('/api/settings/:elderId', requireAuth, requireRole('relative'), async (req, res) => {
  const link = await linkFor(req, res);
  if (!link) return;
  const { deadline } = settingsSchema.parse(req.body);
  const updated = await prisma.link.update({ where: { id: link.id }, data: { deadline } });
  res.json({ name: link.elder.name, deadline: updated.deadline });
});

// --- Демо режим (DEMO_MODE=true): превъртане на часовника за презентации ---

const demoEnabled = () => process.env.DEMO_MODE === 'true';
const demoState = () => ({ enabled: demoEnabled(), now: now().toISOString(), simulated: isSimulated() });

function requireDemo(req, res, next) {
  if (!demoEnabled()) return res.status(404).json({ error: 'Демо режимът е изключен' });
  next();
}

// Най-ранният краен час сред хората, които близкият следи (ЧЧ:ММ → минути от полунощ)
async function earliestDeadline(relativeId) {
  const links = await prisma.link.findMany({ where: { relativeId } });
  const minutes = links.map((l) => l.deadline.split(':').map(Number)).map(([h, m]) => h * 60 + m);
  return { links, minutes: minutes.length ? Math.min(...minutes) : 11 * 60 };
}

function todayAt(minutes) {
  const d = now();
  d.setHours(0, minutes, 0, 0);
  return d;
}

app.get('/api/demo', requireAuth, (req, res) => res.json(demoState()));

// Изтрива днешните check-in-и и връща часовника преди крайния час: статусът става „Чака се“
app.post('/api/demo/new-day', requireAuth, requireRole('relative'), requireDemo, async (req, res) => {
  const { links, minutes } = await earliestDeadline(req.user.id);
  const morning = todayAt(Math.max(0, minutes - 60));
  const from = todayAt(0);
  await prisma.checkIn.deleteMany({
    where: { elderId: { in: links.map((l) => l.elderId) }, createdAt: { gte: from } },
  });
  setNow(morning);
  res.json(demoState());
});

// Часовникът минава 1 минута след крайния час: без check-in статусът става „Няма отговор“
app.post('/api/demo/pass-deadline', requireAuth, requireRole('relative'), requireDemo, async (req, res) => {
  const { minutes } = await earliestDeadline(req.user.id);
  // За краен час 23:59 не се прескача в утрешния ден
  setNow(new Date(Math.min(todayAt(minutes + 1).getTime(), todayAt(24 * 60).getTime() - 1000)));
  res.json(demoState());
});

app.post('/api/demo/reset-clock', requireAuth, requireRole('relative'), requireDemo, (req, res) => {
  resetClock();
  res.json(demoState());
});

// --- Грешки ---

app.use((err, req, res, next) => {
  if (err instanceof z.ZodError) {
    return res.status(400).json({ error: err.issues[0]?.message || 'Невалидни данни' });
  }
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Невалиден JSON' });
  console.error(err);
  res.status(500).json({ error: 'Вътрешна грешка' });
});
