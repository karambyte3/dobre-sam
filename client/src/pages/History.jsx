import { useEffect, useState } from 'react';
import { ActionIcon, Alert, Badge, Card, Group, Loader, SimpleGrid, Stack, Text, Title, UnstyledButton } from '@mantine/core';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { api, time } from '../api.js';
import { useElders } from '../useElders.js';
import { moodOf, streakText } from '../mood.js';

// Статусът се казва с думи и знак, не само с цвят (достъпност)
const labels = {
  ok: { color: 'green', text: 'Добре', mark: '✓' },
  waiting: { color: 'yellow', text: 'Чака се', mark: '…' },
  missed: { color: 'red', text: 'Пропуснат', mark: '✕' },
};

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

const dateOf = (key) => new Date(`${key}T12:00:00`);
const longDay = (key) => dateOf(key).toLocaleDateString('bg-BG', { weekday: 'long', day: 'numeric', month: 'long' });
const monthTitle = (month) => {
  const t = dateOf(`${month}-01`).toLocaleDateString('bg-BG', { month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// Клетките на месеца: празни в началото (за да започне от понеделник), после всички дни
function monthCells(month) {
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const count = new Date(y, m, 0).getDate();
  const blanks = Array.from({ length: (first.getDay() + 6) % 7 }, () => null);
  const days = Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  return [...blanks, ...days];
}

function DayCell({ dateKey, day, selected, onSelect }) {
  const number = Number(dateKey.slice(8));
  if (!day) {
    return (
      <Stack align="center" justify="center" gap={0} h={64} c="gray.4" aria-hidden>
        <Text size="sm">{number}</Text>
      </Stack>
    );
  }
  const s = labels[day.status];
  const mood = moodOf(day.mood);
  return (
    <UnstyledButton
      onClick={() => onSelect(day.date)}
      aria-pressed={selected}
      aria-label={`${longDay(day.date)}: ${s.text}${mood ? `, ${mood.label}` : ''}`}
      h={64}
      style={{
        borderRadius: 'var(--mantine-radius-md)',
        background: `var(--mantine-color-${s.color}-1)`,
        border: `2px solid ${selected ? `var(--mantine-color-${s.color}-8)` : 'transparent'}`,
      }}
    >
      <Stack align="center" justify="center" gap={0} h="100%">
        <Text size="sm" fw={600}>
          {number}
        </Text>
        <Text size="lg" lh={1.2} c={mood ? undefined : `${s.color}.8`} aria-hidden>
          {mood ? mood.emoji : s.mark}
        </Text>
      </Stack>
    </UnstyledButton>
  );
}

export default function History() {
  const { selected, error: listError } = useElders();
  const [month, setMonth] = useState(null); // null = текущият месец по часовника на сървъра
  const [currentMonth, setCurrentMonth] = useState(null);
  const [data, setData] = useState(null);
  const [picked, setPicked] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!selected) return;
    setError('');
    api(`/history/${selected.id}${month ? `?month=${month}` : ''}`)
      .then((d) => {
        setData(d);
        if (!month) setCurrentMonth(d.month);
        setPicked(d.days.at(-1)?.date ?? null);
      })
      .catch((err) => setError(err.message));
  }, [selected?.id, month]);

  if (listError || error) return <Alert color="red">{listError || error}</Alert>;
  if (!data) return <Loader />;

  const byDate = Object.fromEntries(data.days.map((d) => [d.date, d]));
  const pickedDay = picked && byDate[picked];
  const pickedMood = pickedDay && moodOf(pickedDay.mood);

  return (
    <Stack>
      <Stack gap={2}>
        <Title order={2}>История: {data.name}</Title>
        <Text c="dimmed">Краен час {data.deadline}</Text>
        {data.streak > 0 && (
          <Text fw={700} size="lg">
            {streakText(data.streak)}
          </Text>
        )}
      </Stack>

      <Group justify="space-between">
        <ActionIcon variant="light" size="lg" aria-label="Предишен месец" onClick={() => setMonth(shiftMonth(data.month, -1))}>
          <IconChevronLeft size={20} aria-hidden />
        </ActionIcon>
        <Text fw={700} size="lg" aria-live="polite">
          {monthTitle(data.month)}
        </Text>
        <ActionIcon
          variant="light"
          size="lg"
          aria-label="Следващ месец"
          disabled={data.month >= currentMonth}
          onClick={() => setMonth(shiftMonth(data.month, 1))}
        >
          <IconChevronRight size={20} aria-hidden />
        </ActionIcon>
      </Group>

      <SimpleGrid cols={7} spacing={6} verticalSpacing={6}>
        {WEEKDAYS.map((w) => (
          <Text key={w} size="sm" c="dimmed" ta="center" fw={600}>
            {w}
          </Text>
        ))}
        {monthCells(data.month).map((key, i) =>
          key ? (
            <DayCell key={key} dateKey={key} day={byDate[key]} selected={key === picked} onSelect={setPicked} />
          ) : (
            <div key={`blank-${i}`} />
          ),
        )}
      </SimpleGrid>

      <Group gap="xs">
        {Object.values(labels).map((l) => (
          <Badge key={l.text} color={l.color} variant="light">
            {l.mark} {l.text}
          </Badge>
        ))}
      </Group>

      {pickedDay && (
        <Card withBorder padding="md" aria-live="polite">
          <Stack gap={4}>
            <Text fw={700}>{longDay(pickedDay.date)}</Text>
            <Group gap="xs">
              <Badge color={labels[pickedDay.status].color}>{labels[pickedDay.status].text}</Badge>
              {pickedMood && (
                <Text>
                  {pickedMood.emoji} {pickedMood.label}
                </Text>
              )}
            </Group>
            <Text c="dimmed">
              {pickedDay.times.length ? `Отбелязано в ${pickedDay.times.map((t) => time(t)).join(' · ')}` : 'Няма отбелязване'}
            </Text>
          </Stack>
        </Card>
      )}
    </Stack>
  );
}
