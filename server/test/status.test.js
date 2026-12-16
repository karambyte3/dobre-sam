import { describe, it, expect } from 'vitest';
import { todayStatus, historyDays } from '../src/status.js';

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
