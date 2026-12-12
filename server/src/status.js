// Статусът се изчислява при всяка заявка, без фонова задача (вж. дневника, решение 4).

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function deadlineOn(day, deadline) {
  const [h, m] = deadline.split(':').map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
}

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function firstCheckInOn(day, checkIns) {
  const from = startOfDay(day);
  const to = addDays(from, 1);
  return checkIns
    .map((c) => new Date(c.createdAt))
    .filter((t) => t >= from && t < to)
    .sort((a, b) => a - b)[0] || null;
}

// ok = има check-in днес; waiting = няма, но крайният час не е минал; missed = крайният час мина
export function todayStatus({ checkIns, deadline, now = new Date() }) {
  const at = firstCheckInOn(now, checkIns);
  if (at) return { status: 'ok', at: at.toISOString(), deadline };
  return { status: now > deadlineOn(now, deadline) ? 'missed' : 'waiting', at: null, deadline };
}

// Последните `days` дни, най-новият първи
export function historyDays({ checkIns, deadline, days = 7, now = new Date() }) {
  const result = [];
  for (let i = 0; i < days; i++) {
    const day = addDays(startOfDay(now), -i);
    const at = firstCheckInOn(day, checkIns);
    let status;
    if (at) status = 'ok';
    else if (i === 0 && now <= deadlineOn(day, deadline)) status = 'waiting';
    else status = 'missed';
    result.push({ date: dateKey(day), status, at: at ? at.toISOString() : null });
  }
  return result;
}
