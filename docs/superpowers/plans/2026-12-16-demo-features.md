# Настроение, демо режим и календар — план за изпълнение

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Настроение към check-in, демо режим с превъртане на часовника и месечен календар със серия.

**Architecture:** Общ `now()` в `server/src/clock.js` замества `new Date()` / `Date.now()` в сървъра. Логиката за дни
остава в `server/src/status.js` (чисти функции с `now` параметър). Нови маршрути в `server/src/app.js`.
Клиентът получава нов компонент `DemoPanel` и календар в `History.jsx`.

**Tech Stack:** Express 5, Zod 4, Prisma 6 (SQLite), Vitest + Supertest, React 19, Mantine 9.

**Spec:** `docs/superpowers/specs/2026-12-16-demo-features-design.md`

## Global Constraints

- Настроение: точно `good` | `ok` | `bad` → 😊 | 😐 | 😟.
- `DEMO_MODE=true` включва демо маршрутите; иначе те връщат 404.
- Сървърът е с `TZ=Europe/Sofia`.
- Статусът се казва с думи, не само с цвят (достъпност), както в съществуващия код.
- Целият потребителски текст е на български.

## Review Focus

1. Check-in без настроение — таблото и календарът не показват емоджи и не се чупят (`mood: null`).
2. „Нов ден“ следобед (реален час след крайния) — статусът трябва да е „Чака се“, не „Няма отговор“.
3. Настроение за чужд check-in — 404, нищо не се променя.
4. `?month=` с невалиден формат — 400; бъдещ месец — празен списък дни.
5. Серия, когато днес още няма check-in — брои от вчера, не пада на 0.

---

### Task 1: Часовник и часова зона

**Files:** Create `server/src/clock.js`; Modify `server/src/app.js`, `docker-compose.yml`; Test `server/test/clock.test.js`

**Interfaces — Produces:** `now(): Date`, `setNow(date: Date): void`, `resetClock(): void`, `isSimulated(): boolean`.

- [ ] Тест: `setNow(d)` → `now()` е ±50 ms от `d`; `resetClock()` → `isSimulated() === false`.
- [ ] Реализация с отместване в паметта.
- [ ] `app.js`: `recentCheckIns`, `/api/elder/today`, check-in `createdAt` използват `now()`; `todayStatus` получава `now: now()`.
- [ ] `docker-compose.yml` (server): `TZ: Europe/Sofia`, `DEMO_MODE: ${DEMO_MODE:-true}`.
- [ ] `npm test` — всичко минава.

### Task 2: Настроение

**Files:** Modify `server/prisma/schema.prisma`, `server/src/status.js`, `server/src/app.js`, `client/src/pages/ElderHome.jsx`, `client/src/pages/Dashboard.jsx`; Test `server/test/status.test.js`, `server/test/api.test.js`

**Interfaces — Produces:** `CheckIn.mood String?`; `moodOn(day, checkIns): string|null` (последното ненулево настроение за деня); `todayStatus` връща и `mood`; `PUT /api/checkins/:id/mood` `{ mood }` → обновения check-in.

- [ ] Тестове: `todayStatus(...).mood` е последното зададено за деня; `null` без настроение.
- [ ] Тестове API: собствен check-in → 200 и `mood` записан; чужд → 404; `mood: 'great'` → 400; близък → 403.
- [ ] Реализация + `npx prisma generate`.
- [ ] ElderHome: след запис „Как се чувствате?“ с 3 бутона (aria-label „Добре“, „Горе-долу“, „Зле“); избраното е `filled`; презареждане на днешния статус на 30 сек и при `focus`.
- [ ] Dashboard: емоджи до „Добре е“.

### Task 3: Календар и серия

**Files:** Modify `server/src/status.js`, `server/src/app.js`, `client/src/pages/History.jsx`, `client/src/pages/Dashboard.jsx`, `server/prisma/seed.js`; Test `server/test/status.test.js`, `server/test/api.test.js`

**Interfaces — Produces:** `monthDays({ checkIns, deadline, month: 'YYYY-MM', now }): Day[]` (възходящо, от 1-во число до края на месеца или днес); `streak({ checkIns, deadline, now }): number`; `Day = { date, status, at, times, mood }`. `/api/history/:elderId?month=YYYY-MM` → `{ name, deadline, month, days, streak }`; `/api/dashboard` добавя `streak`.

- [ ] Тестове `monthDays`: текущ месец спира на днес; минал месец има всички дни; бъдещ → `[]`.
- [ ] Тестове `streak`: 3 поредни до днес → 3; днес няма, вчера и онзи ден има → 2; пропуск вчера и днес няма → 0.
- [ ] Тестове API: `?month=2026-13` → 400; без параметър → текущият месец, последният ден е днес; `streak` в таблото.
- [ ] Реализация (check-in-и за последните 366 дни за серията).
- [ ] History: мрежа 7 колони Пн–Нд, клетка с число, емоджи/статус и `aria-label`; ← → по месеци (→ забранена за текущия); избран ден показва часовете; легенда; „🔥 N поредни дни добре“. Dashboard: същият ред в картата при N > 0.
- [ ] Seed: 60 дни, пропуски 21, 34 и 47 дни назад, настроения по шаблон, днес — няма.

### Task 4: Демо режим

**Files:** Modify `server/src/app.js`, `client/src/pages/Dashboard.jsx`; Create `client/src/pages/DemoPanel.jsx`; Test `server/test/api.test.js`

**Interfaces — Consumes:** `clock.js`. **Produces:** `GET /api/demo` → `{ enabled, now, simulated }`; `POST /api/demo/new-day|pass-deadline|reset-clock` (близък, `DEMO_MODE=true`) → същия формат.

- [ ] Тестове: `new-day` → днешните check-in-и изтрити, статус `waiting`; `pass-deadline` → `missed`; `reset-clock` → `simulated: false`; възрастен → 403; `DEMO_MODE=false` → 404.
- [ ] Реализация.
- [ ] DemoPanel: карта „Демо режим“, симулиран час, три бутона, `onChange` → презарежда таблото.
- [ ] `npm test`, после ръчна проверка в браузъра с двата демо кода.
