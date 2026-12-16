import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { app } from '../src/app.js';
import { prisma } from '../src/db.js';

let elder, otherElder, relative, elderToken, relativeToken;

async function login(code) {
  const res = await request(app).post('/api/login').send({ code });
  return res.body.token;
}

beforeAll(async () => {
  elder = await prisma.user.create({ data: { name: 'Тест Баба', role: 'elder', code: '900001' } });
  otherElder = await prisma.user.create({ data: { name: 'Чужд Дядо', role: 'elder', code: '900002' } });
  relative = await prisma.user.create({ data: { name: 'Тест Внук', role: 'relative', code: '900003' } });
  await prisma.link.create({ data: { elderId: elder.id, relativeId: relative.id, deadline: '23:59' } });
  elderToken = await login('900001');
  relativeToken = await login('900003');
});

afterAll(() => prisma.$disconnect());

describe('вход', () => {
  it('отказва грешен код', async () => {
    const res = await request(app).post('/api/login').send({ code: '000000' });
    expect(res.status).toBe(401);
  });

  it('отказва заявка без вход', async () => {
    const res = await request(app).get('/api/dashboard');
    expect(res.status).toBe(401);
  });
});

describe('check-in', () => {
  it('записва check-in и показва "ok" в таблото на близкия', async () => {
    const res = await request(app)
      .post('/api/checkins')
      .set('Authorization', `Bearer ${elderToken}`)
      .send({ id: randomUUID() });
    expect(res.status).toBe(201);

    const dash = await request(app).get('/api/dashboard').set('Authorization', `Bearer ${relativeToken}`);
    expect(dash.body.elders[0].status).toBe('ok');
  });

  it('не дублира запис при повторно изпращане със същия id', async () => {
    const id = randomUUID();
    const send = () =>
      request(app).post('/api/checkins').set('Authorization', `Bearer ${elderToken}`).send({ id });
    expect((await send()).status).toBe(201);
    expect((await send()).status).toBe(200);
    expect(await prisma.checkIn.count({ where: { id } })).toBe(1);
  });

  it('STRIDE/Spoofing: игнорира чужд elderId в тялото на заявката', async () => {
    const id = randomUUID();
    await request(app)
      .post('/api/checkins')
      .set('Authorization', `Bearer ${elderToken}`)
      .send({ id, elderId: otherElder.id });
    const saved = await prisma.checkIn.findUnique({ where: { id } });
    expect(saved.elderId).toBe(elder.id);
    expect(await prisma.checkIn.count({ where: { elderId: otherElder.id } })).toBe(0);
  });

  it('не позволява на близък да прави check-in', async () => {
    const res = await request(app)
      .post('/api/checkins')
      .set('Authorization', `Bearer ${relativeToken}`)
      .send({ id: randomUUID() });
    expect(res.status).toBe(403);
  });

  it('отказва id, което не е UUID', async () => {
    const res = await request(app)
      .post('/api/checkins')
      .set('Authorization', `Bearer ${elderToken}`)
      .send({ id: '123' });
    expect(res.status).toBe(400);
  });
});

describe('първо и последно отбелязване (lastAt, times)', () => {
  // Дотук възрастният вече има няколко check-in днес от тестовете по-горе
  const todaysCheckIns = async () => {
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    const rows = await prisma.checkIn.findMany({
      where: { elderId: elder.id, createdAt: { gte: from } },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((r) => r.createdAt.toISOString());
  };

  it('/api/elder/today връща първото и последното отбелязване за днес', async () => {
    const times = await todaysCheckIns();
    expect(times.length).toBeGreaterThan(1);

    const res = await request(app).get('/api/elder/today').set('Authorization', `Bearer ${elderToken}`);
    expect(res.status).toBe(200);
    expect(res.body.checkedIn).toBe(true);
    expect(res.body.at).toBe(times[0]);
    expect(res.body.lastAt).toBe(times[times.length - 1]);
  });

  it('lastAt се обновява след ново отбелязване', async () => {
    const before = await request(app).get('/api/elder/today').set('Authorization', `Bearer ${elderToken}`);
    await new Promise((r) => setTimeout(r, 5));
    await request(app).post('/api/checkins').set('Authorization', `Bearer ${elderToken}`).send({ id: randomUUID() });

    const after = await request(app).get('/api/elder/today').set('Authorization', `Bearer ${elderToken}`);
    expect(after.body.at).toBe(before.body.at);
    expect(new Date(after.body.lastAt) > new Date(before.body.lastAt)).toBe(true);
  });

  it('таблото на близкия показва lastAt', async () => {
    const times = await todaysCheckIns();
    const dash = await request(app).get('/api/dashboard').set('Authorization', `Bearer ${relativeToken}`);
    expect(dash.body.elders[0].lastAt).toBe(times[times.length - 1]);
  });

  it('историята показва всички отбелязвания за днес в times', async () => {
    const times = await todaysCheckIns();
    const res = await request(app).get(`/api/history/${elder.id}`).set('Authorization', `Bearer ${relativeToken}`);
    expect(res.body.days[0].times).toEqual(times);
    expect(res.body.days.slice(1).every((d) => Array.isArray(d.times) && d.times.length === 0)).toBe(true);
  });

  it('/api/elder/today връща lastAt: null за възрастен без отбелязване', async () => {
    const token = await login('900002');
    const res = await request(app).get('/api/elder/today').set('Authorization', `Bearer ${token}`);
    expect(res.body.checkedIn).toBe(false);
    expect(res.body.lastAt).toBeNull();
  });
});

describe('история и настройки', () => {
  it('връща 7 дни история за свързания възрастен', async () => {
    const res = await request(app).get(`/api/history/${elder.id}`).set('Authorization', `Bearer ${relativeToken}`);
    expect(res.status).toBe(200);
    expect(res.body.days).toHaveLength(7);
  });

  it('не дава история за човек, който не е свързан с близкия', async () => {
    const res = await request(app)
      .get(`/api/history/${otherElder.id}`)
      .set('Authorization', `Bearer ${relativeToken}`);
    expect(res.status).toBe(403);
  });

  it('сменя крайния час и отказва невалиден формат', async () => {
    const ok = await request(app)
      .put(`/api/settings/${elder.id}`)
      .set('Authorization', `Bearer ${relativeToken}`)
      .send({ deadline: '10:30' });
    expect(ok.body.deadline).toBe('10:30');

    const bad = await request(app)
      .put(`/api/settings/${elder.id}`)
      .set('Authorization', `Bearer ${relativeToken}`)
      .send({ deadline: '25:00' });
    expect(bad.status).toBe(400);
  });
});
