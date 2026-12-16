import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Alert, Badge, Button, Card, Group, Loader, Stack, Text, Title } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import { api, time } from '../api.js';
import { moodOf, streakText } from '../mood.js';
import DemoPanel from './DemoPanel.jsx';

const REFRESH_MS = 30_000;

// Статусът се казва с думи, не само с цвят (достъпност)
function statusView(e) {
  if (e.status === 'ok') {
    const mood = moodOf(e.mood);
    return { color: 'green', label: mood ? `Добре е · ${mood.emoji} ${mood.label}` : 'Добре е' };
  }
  if (e.status === 'waiting') return { color: 'yellow', label: `Чака се · до ${e.deadline}` };
  return { color: 'red', label: `Няма отговор до ${e.deadline}` };
}

export default function Dashboard() {
  const [elders, setElders] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);

  // manual = true при натискане на бутона (показва се въртящ се индикатор)
  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const d = await api('/dashboard');
      setElders(d.elders);
      setError('');
      setUpdatedAt(new Date().toISOString());
    } catch (err) {
      setError(err.message);
    } finally {
      if (manual) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => load(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  if (!elders && error) return <Alert color="red">{error}</Alert>;
  if (!elders) return <Loader />;

  return (
    <Stack>
      <Group justify="space-between" align="flex-end">
        <Stack gap={0}>
          <Title order={2}>Днес</Title>
          {updatedAt && (
            <Text size="sm" c="dimmed" aria-live="polite">
              Обновено в {time(updatedAt)}
            </Text>
          )}
        </Stack>
        <Button
          variant="light"
          onClick={() => load(true)}
          loading={refreshing}
          leftSection={<IconRefresh size={20} aria-hidden />}
        >
          Обнови
        </Button>
      </Group>

      {error && <Alert color="red">{error}</Alert>}
      {elders.length === 0 && <Text>Все още не следите никого.</Text>}
      {elders.map((e) => {
        const s = statusView(e);
        return (
          <Card key={e.id} withBorder padding="lg">
            <Stack gap="sm">
              <Group justify="space-between">
                <Text fw={700} size="xl">
                  {e.name}
                </Text>
                <Badge color={s.color} size="lg">
                  {s.label}
                </Badge>
              </Group>
              {e.status === 'missed' && (
                <Alert color="red" role="alert">
                  {e.name} не е отбелязал(а) „Добре съм“ до {e.deadline}. Може би е добре да се обадите.
                </Alert>
              )}
              {e.status === 'ok' && (
                <Text c="dimmed">
                  {e.lastAt === e.at
                    ? `Отбелязано в ${time(e.at)}`
                    : `Първо: ${time(e.at)} · Последно: ${time(e.lastAt)}`}
                </Text>
              )}
              {e.streak > 0 && <Text fw={600}>{streakText(e.streak)}</Text>}
              <Group>
                <Button component={Link} to={`/history?elder=${e.id}`} variant="light">
                  История
                </Button>
                <Button component={Link} to={`/settings?elder=${e.id}`} variant="default">
                  Настройки
                </Button>
              </Group>
            </Stack>
          </Card>
        );
      })}

      <DemoPanel onChange={() => load()} />
    </Stack>
  );
}