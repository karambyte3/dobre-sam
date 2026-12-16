import { useEffect, useState } from 'react';
import { Alert, Button, Card, Group, Stack, Text } from '@mantine/core';
import { IconClockPlay } from '@tabler/icons-react';
import { api, time } from '../api.js';

// Демо режим за презентации: показва и трите статуса за секунди, без да се чака реалният краен час.
// Вижда се само ако сървърът е пуснат с DEMO_MODE=true.
export default function DemoPanel({ onChange }) {
  const [demo, setDemo] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/demo')
      .then(setDemo)
      .catch(() => {});
  }, []);

  async function run(action) {
    setBusy(action);
    setError('');
    try {
      setDemo(await api(`/demo/${action}`, { method: 'POST' }));
      await onChange();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  if (!demo?.enabled) return null;

  return (
    <Card withBorder padding="md" bg="gray.0">
      <Stack gap="xs">
        <Group gap="xs">
          <IconClockPlay size={20} aria-hidden />
          <Text fw={700}>Демо режим</Text>
        </Group>
        <Text size="sm" c="dimmed" aria-live="polite">
          {demo.simulated ? `Симулиран час: ${time(demo.now)}` : 'Истински час'}
        </Text>
        {error && <Alert color="red">{error}</Alert>}
        <Group gap="xs">
          <Button size="sm" variant="light" loading={busy === 'new-day'} onClick={() => run('new-day')}>
            Нов ден
          </Button>
          <Button size="sm" variant="light" color="red" loading={busy === 'pass-deadline'} onClick={() => run('pass-deadline')}>
            Мини крайния час
          </Button>
          <Button
            size="sm"
            variant="default"
            disabled={!demo.simulated}
            loading={busy === 'reset-clock'}
            onClick={() => run('reset-clock')}
          >
            Истински час
          </Button>
        </Group>
      </Stack>
    </Card>
  );
}
