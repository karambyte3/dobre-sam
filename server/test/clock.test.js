import { describe, it, expect, afterEach } from 'vitest';
import { now, setNow, resetClock, isSimulated } from '../src/clock.js';

afterEach(() => resetClock());

describe('clock', () => {
  it('без симулация връща реалния час', () => {
    expect(Math.abs(now() - Date.now())).toBeLessThan(50);
    expect(isSimulated()).toBe(false);
  });

  it('setNow премества часовника и той продължава да върви', () => {
    const target = new Date(2026, 11, 12, 11, 1);
    setNow(target);
    expect(Math.abs(now() - target)).toBeLessThan(50);
    expect(isSimulated()).toBe(true);
  });

  it('resetClock връща реалния час', () => {
    setNow(new Date(2020, 0, 1));
    resetClock();
    expect(isSimulated()).toBe(false);
    expect(Math.abs(now() - Date.now())).toBeLessThan(50);
  });
});
