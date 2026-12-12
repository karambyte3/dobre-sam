import { useEffect, useState } from 'react';
import { Button, Stack, Text, Title } from '@mantine/core';
import { IconCheck } from '@tabler/icons-react';
import { api, time, uuid } from '../api.js';
import { useAuth } from '../auth.jsx';

// Един екран, един бутон, без меню (вж. дневника, решение 3)
export default function ElderHome() {
  const { user, logout } = useAuth();
  const [doneAt, setDoneAt] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api('/elder/today')
      .then((d) => d.checkedIn && setDoneAt(d.lastAt || d.at))
      .catch(() => {});
  }, []);

  async function checkIn() {
    setError('');
    setLoading(true);
    try {
      const saved = await api('/checkins', { method: 'POST', body: { id: uuid() } });
      setDoneAt(saved.createdAt);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Stack mih="100dvh" p="lg" justify="space-between" align="center">
      <Title order={1} ta="center" mt="lg">
        Здравейте, {user.name}
      </Title>

      <Stack align="center" w="100%" maw={520}>
        <Button
          onClick={checkIn}
          loading={loading}
          color="green"
          w="100%"
          h="40vh"
          radius="xl"
          leftSection={<IconCheck size={48} aria-hidden />}
          styles={{ label: { fontSize: 40, whiteSpace: 'normal' } }}
        >
          Добре съм
        </Button>

        <Text aria-live="polite" size="xl" ta="center" fw={600} c={error ? 'red' : undefined}>
          {error ||
            (doneAt ? `Записано днес в ${time(doneAt)}. Благодарим!` : 'Натиснете бутона, за да кажете на близките, че сте добре.')}
        </Text>
      </Stack>

      <Button variant="subtle" color="gray" onClick={logout}>
        Изход
      </Button>
    </Stack>
  );
}
