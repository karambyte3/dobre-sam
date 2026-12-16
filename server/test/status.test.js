import { describe, it, expect } from 'vitest';
import { todayStatus, historyDays, monthDays, streak } from '../src/status.js';

const at = (y, mo, d, h, mi) => new Date(y, mo - 1, d, h, mi);

describe('todayStatus', () => {
  it('е "ok", когато има check-in днес', () => {
    const r = todayStatus({ checkIns: [{ createdAt: at(2026, 12, 12, 9, 14) }], deadline: '11:00', now: at(2026, 12, 12, 10, 0) });
    expect(r.status).toBe('ok');
  });

  it('е "waiting" преди крайния час без check-in', () => {
    const r = todayStatus({ checkIns: [], deadline: '11:00', now: at(2026, 12, 12, 10, 59) });
    expect(r.status).toBe('waiting');
  });

  it('е "missed" след крайния час без check-in', () => {
    const r = todayStatus({ checkIns: [], deadline: '11:00', now: at(2026, 12, 12, 11, 1) });
    expect(r.status).toBe('missed');
  });

  it('не брои check-in от вчера', () => {
    const r = todayStatus({ checkIns: [{ createdAt: at(2026, 12, 11, 23, 50) }], deadline: '11:00', now: at(2026, 12, 12, 12, 0) });
    expect(r.status).toBe('missed');
  });

  it('при няколко check-in днес: at е първият, lastAt е последният', () => {
    const r = todayStatus({
      checkIns: [
        { createdAt: at(2026, 12, 12, 14, 30) },
        { createdAt: at(2026, 12, 12, 8, 5) },
        { createdAt: at(2026, 12, 12, 11, 45) },
      ],
      deadline: '11:00',
      now: at(2026, 12, 12, 15, 0),
    });
    expect(r.status).toBe('ok');
    expect(r.at).toBe(at(2026, 12, 12, 8, 5).toISOString());
    expect(r.lastAt).toBe(at(2026, 12, 12, 14, 30).toISOString());
  });

  it('при един check-in at и lastAt са еднакви', () => {
    const r = todayStatus({ checkIns: [{ createdAt: at(2026, 12, 12, 9, 14) }], deadline: '11:00', now: at(2026, 12, 12, 10, 0) });
    expect(r.lastAt).toBe(r.at);
  });

  it('lastAt не взима check-in от вчера', () => {
    const r = todayStatus({
      checkIns: [{ createdAt: at(2026, 12, 11, 23, 50) }, { createdAt: at(2026, 12, 12, 9, 0) }],
      deadline: '11:00',
      now: at(2026, 12, 12, 12, 0),
    });
    expect(r.lastAt).toBe(at(2026, 12, 12, 9, 0).toISOString());
  });

  it('lastAt е null, когато няма check-in днес', () => {
    const waiting = todayStatus({ checkIns: [], deadline: '11:00', now: at(2026, 12, 12, 10, 0) });
    const missed = todayStatus({ checkIns: [{ createdAt: at(2026, 12, 11, 9, 0) }], deadline: '11:00', now: at(2026, 12, 12, 12, 0) });
    expect(waiting.lastAt).toBeNull();
    expect(missed.lastAt).toBeNull();
  });
});

describe('historyDays', () => {
  it('маркира пропуснатите дни и започва от днес', () => {
    const days = historyDays({
      checkIns: [{ createdAt: at(2026, 12, 11, 9, 0) }],
      deadline: '11:00',
      days: 3,
      now: at(2026, 12, 12, 10, 0),
    });
    expect(days.map((d) => d.date)).toEqual(['2026-12-12', '2026-12-11', '2026-12-10']);
    expect(days.map((d) => d.status)).toEqual(['waiting', 'ok', 'missed']);
  });

  it('times съдържа всички check-in за деня, подредени по час', () => {
    const days = historyDays({
      checkIns: [
        { createdAt: at(2026, 12, 11, 18, 0) },
        { createdAt: at(2026, 12, 12, 9, 30) },
        { createdAt: at(2026, 12, 11, 7, 15) },
        { createdAt: at(2026, 12, 11, 12, 0) },
      ],
      deadline: '11:00',
      days: 3,
      now: at(2026, 12, 12, 10, 0),
    });
    expect(days[0].times).toEqual([at(2026, 12, 12, 9, 30).toISOString()]);
    expect(days[1].times).toEqual([
      at(2026, 12, 11, 7, 15).toISOString(),
      at(2026, 12, 11, 12, 0).toISOString(),
      at(2026, 12, 11, 18, 0).toISOString(),
    ]);
    expect(days[1].at).toBe(days[1].times[0]);
  });

  it('times е празен списък за ден без check-in', () => {
    const days = historyDays({ checkIns: [], deadline: '11:00', days: 2, now: at(2026, 12, 12, 10, 0) });
    expect(days.map((d) => d.times)).toEqual([[], []]);
  });
});

describe('настроение', () => {
  it('todayStatus връща последното зададено настроение за деня', () => {
    const r = todayStatus({
      checkIns: [
        { createdAt: at(2026, 12, 12, 8, 0), mood: 'good' },
        { createdAt: at(2026, 12, 12, 14, 0), mood: 'bad' },
        { createdAt: at(2026, 12, 12, 16, 0), mood: null },
        { createdAt: at(2026, 12, 11, 20, 0), mood: 'ok' },
      ],
      deadline: '11:00',
      now: at(2026, 12, 12, 17, 0),
    });
    expect(r.mood).toBe('bad');
  });

  it('todayStatus връща mood: null без зададено настроение', () => {
    const ok = todayStatus({ checkIns: [{ createdAt: at(2026, 12, 12, 8, 0) }], deadline: '11:00', now: at(2026, 12, 12, 9, 0) });
    const waiting = todayStatus({ checkIns: [], deadline: '11:00', now: at(2026, 12, 12, 9, 0) });
    expect(ok.mood).toBeNull();
    expect(waiting.mood).toBeNull();
  });
});

describe('monthDays', () => {
  const checkIns = [
    { createdAt: at(2026, 12, 1, 9, 0), mood: 'good' },
    { createdAt: at(2026, 12, 3, 9, 0), mood: 'ok' },
    { createdAt: at(2026, 11, 30, 9, 0) },
  ];

  it('текущият месец е възходящо от 1-во число до днес', () => {
    const days = monthDays({ checkIns, deadline: '11:00', month: '2026-12', now: at(2026, 12, 4, 10, 0) });
    expect(days.map((d) => d.date)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
    expect(days.map((d) => d.status)).toEqual(['ok', 'missed', 'ok', 'waiting']);
    expect(days.map((d) => d.mood)).toEqual(['good', null, 'ok', null]);
    expect(days[0].times).toEqual([at(2026, 12, 1, 9, 0).toISOString()]);
  });

  it('минал месец съдържа всички дни', () => {
    const days = monthDays({ checkIns, deadline: '11:00', month: '2026-11', now: at(2026, 12, 4, 10, 0) });
    expect(days).toHaveLength(30);
    expect(days[29]).toMatchObject({ date: '2026-11-30', status: 'ok' });
  });

  it('бъдещ месец е празен', () => {
    expect(monthDays({ checkIns, deadline: '11:00', month: '2027-01', now: at(2026, 12, 4, 10, 0) })).toEqual([]);
  });
});

describe('streak', () => {
  const days = (...dates) => dates.map((d) => ({ createdAt: at(2026, 12, d, 9, 0) }));

  it('брои поредните дни до днес включително', () => {
    expect(streak({ checkIns: days(10, 11, 12), deadline: '11:00', now: at(2026, 12, 12, 15, 0) })).toBe(3);
  });

  it('ако днес още няма check-in, брои до вчера', () => {
    expect(streak({ checkIns: days(10, 11), deadline: '11:00', now: at(2026, 12, 12, 9, 0) })).toBe(2);
    expect(streak({ checkIns: days(10, 11), deadline: '11:00', now: at(2026, 12, 12, 15, 0) })).toBe(2);
  });

  it('е 0 при пропуснат вчерашен ден и без check-in днес', () => {
    expect(streak({ checkIns: days(9, 10), deadline: '11:00', now: at(2026, 12, 12, 9, 0) })).toBe(0);
  });

  it('прекъсва се от пропуснат ден', () => {
    expect(streak({ checkIns: days(8, 9, 11, 12), deadline: '11:00', now: at(2026, 12, 12, 15, 0) })).toBe(2);
  });
});
