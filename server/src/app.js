import express from 'express';
import { z } from 'zod';
import { prisma } from './db.js';
import { createToken, requireAuth, requireRole } from './auth.js';
import { todayStatus, historyDays } from './status.js';

export const app = express();
app.use(express.json());

const loginSchema = z.object({ code: z.string().trim().min(4).max(12) });
// z.object премахва непознати полета: подаден elderId в тялото просто се игнорира
const checkInSchema = z.object({ id: z.uuid() });
const settingsSchema = z.object({
  deadline: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Часът трябва да е във формат ЧЧ:ММ'),
});

const recentCheckIns = (elderId, days = 7) =>
  prisma.checkIn.findMany({
    where: { elderId, createdAt: { gte: new Date(Date.now() - (days + 1) * 864e5) } },
  });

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
  const checkIn = await prisma.checkIn.create({ data: { id, elderId: req.user.id } });
  res.status(201).json(checkIn);
});

app.get('/api/elder/today', requireAuth, requireRole('elder'), async (req, res) => {
  const checkIns = await recentCheckIns(req.user.id, 1);
  const { status, at, lastAt } = todayStatus({ checkIns, deadline: '23:59' });
  res.json({ checkedIn: status === 'ok', at, lastAt });
});

// --- Близък ---

app.get('/api/dashboard', requireAuth, requireRole('relative'), async (req, res) => {
  const links = await prisma.link.findMany({
    where: { relativeId: req.user.id },
    include: { elder: true },
    orderBy: { id: 'asc' },
  });
  const elders = await Promise.all(
    links.map(async (link) => ({
      id: link.elder.id,
      name: link.elder.name,
      ...todayStatus({ checkIns: await recentCheckIns(link.elderId, 1), deadline: link.deadline }),
    })),
  );
  res.json({ elders });
});

app.get('/api/history/:elderId', requireAuth, requireRole('relative'), async (req, res) => {
  const link = await linkFor(req, res);
  if (!link) return;
  const days = historyDays({ checkIns: await recentCheckIns(link.elderId), deadline: link.deadline });
  res.json({ name: link.elder.name, deadline: link.deadline, days });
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

// --- Грешки ---

app.use((err, req, res, next) => {
  if (err instanceof z.ZodError) {
    return res.status(400).json({ error: err.issues[0]?.message || 'Невалидни данни' });
  }
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Невалиден JSON' });
  console.error(err);
  res.status(500).json({ error: 'Вътрешна грешка' });
});
