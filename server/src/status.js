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

function lastCheckInOn(day, checkIns) {
  const from = startOfDay(day);
  const to = addDays(from, 1);
  return checkIns
    .map((c) => new Date(c.createdAt))
    .filter((t) => t >= from && t < to)
    .sort((a, b) => b - a)[0] || null;
}

function allCheckInsOn(day, checkIns) {
  const from = startOfDay(day);
  const to = addDays(from, 1);
  return checkIns
    .map((c) => new Date(c.createdAt))
    .filter((t) => t >= from && t < to)
    .sort((a, b) => a - b);
}

// Последното зададено настроение за деня (good | ok | bad) или null
function moodOn(day, checkIns) {
  const from = startOfDay(day);
  const to = addDays(from, 1);
  const withMood = checkIns
    .filter((c) => c.mood && new Date(c.createdAt) >= from && new Date(c.createdAt) < to)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return withMood[0]?.mood ?? null;
}

// ok = има check-in днес; waiting = няма, но крайният час не е минал; missed = крайният час мина
// export function todayStatus({ checkIns, deadline, now = new Date() }) {
//   const at = firstCheckInOn(now, checkIns);
//   if (at) return { status: 'ok', at: at.toISOString(), deadline };
//   return { status: now > deadlineOn(now, deadline) ? 'missed' : 'waiting', at: null, deadline };
// }

export function todayStatus({ checkIns, deadline, now = new Date() }) {
  const first = firstCheckInOn(now, checkIns);
  if (first) {
    const last = lastCheckInOn(now, checkIns);
    return { status: 'ok', at: first.toISOString(), lastAt: last.toISOString(), mood: moodOn(now, checkIns), deadline };
  }
  return { status: now > deadlineOn(now, deadline) ? 'missed' : 'waiting', at: null, lastAt: null, mood: null, deadline };
}

// Един ден от историята: статус, първи час, всички часове и настроение
function dayInfo(day, checkIns, deadline, now) {
  const at = firstCheckInOn(day, checkIns);
  let status;
  if (at) status = 'ok';
  else if (dateKey(day) === dateKey(now) && now <= deadlineOn(day, deadline)) status = 'waiting';
  else status = 'missed';
  const times = allCheckInsOn(day, checkIns).map((t) => t.toISOString());
  return { date: dateKey(day), status, at: at ? at.toISOString() : null, times, mood: moodOn(day, checkIns) };
}

// Последните `days` дни, най-новият първи
export function historyDays({ checkIns, deadline, days = 7, now = new Date() }) {
  const result = [];
  for (let i = 0; i < days; i++) result.push(dayInfo(addDays(startOfDay(now), -i), checkIns, deadline, now));
  return result;
}

// Дните на месеца `month` (ГГГГ-ММ) от 1-во число до края му или до днес, най-старият първи
export function monthDays({ checkIns, deadline, month, now = new Date() }) {
  const [y, m] = month.split('-').map(Number);
  const today = startOfDay(now);
  const result = [];
  for (let day = new Date(y, m - 1, 1); day.getMonth() === m - 1 && day <= today; day = addDays(day, 1)) {
    result.push(dayInfo(day, checkIns, deadline, now));
  }
  return result;
}

// Поредни дни с check-in назад от днес. Ако днес още няма check-in, броенето започва от вчера.
export function streak({ checkIns, now = new Date() }) {
  const days = new Set(checkIns.map((c) => dateKey(new Date(c.createdAt))));
  let day = startOfDay(now);
  if (!days.has(dateKey(day))) day = addDays(day, -1);
  let count = 0;
  while (days.has(dateKey(day))) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}
