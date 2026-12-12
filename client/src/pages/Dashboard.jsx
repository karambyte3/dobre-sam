import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Alert, Badge, Button, Card, Group, Loader, Stack, Text, Title } from '@mantine/core';
import { api, time } from '../api.js';

const REFRESH_MS = 30_000;

// Статусът се казва с думи, не само с цвят (достъпност)
function statusView(e) {
  if (e.status === 'ok') return { color: 'green', label: `Добре е · ${time(e.at)}` };
  if (e.status === 'waiting') return { color: 'yellow', label: `Чака се · до ${e.deadline}` };
  return { color: 'red', label: `Няма отговор до ${e.deadline}` };
}

export default function Dashboard() {
  const [elders, setElders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = () =>
      api('/dashboard')
        .then((d) => {
          setElders(d.elders);
          setError('');
        })
        .catch((err) => setError(err.message));
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  if (error) return <Alert color="red">{error}</Alert>;
  if (!elders) return <Loader />;

  return (
    <Stack>
      <Title order={2}>Днес</Title>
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
    </Stack>
  );
}
