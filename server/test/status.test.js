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
});
