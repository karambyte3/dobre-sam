import { useCallback, useEffect, useState } from 'react';
import { Button, Group, Stack, Text, Title } from '@mantine/core';
import { IconCheck } from '@tabler/icons-react';
import { api, time, uuid } from '../api.js';
import { useAuth } from '../auth.jsx';
import { MOODS } from '../mood.js';

const REFRESH_MS = 30_000;

// Един екран, един бутон, без меню (вж. дневника, решение 3).
// Настроението се пита след записа и не е задължително — „Добре съм“ остава едно докосване.
export default function ElderHome() {
  const { user, logout } = useAuth();
  const [doneAt, setDoneAt] = useState(null);
  const [checkInId, setCheckInId] = useState(null);
  const [mood, setMood] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Презарежда днешния статус (напр. след „Нов ден“ в демо режима на другия телефон)
  const load = useCallback(() => {
    api('/elder/today')
      .then((d) => {
        if (d.checkedIn) {
          setDoneAt(d.lastAt || d.at);
          setMood(d.mood);
        } else {
          setDoneAt(null);
          setCheckInId(null);
          setMood(null);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    window.addEventListener('focus', load);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, [load]);

  async function checkIn() {
    setError('');
    setLoading(true);
    try {
      const saved = await api('/checkins', { method: 'POST', body: { id: uuid() } });
      setDoneAt(saved.createdAt);
      setCheckInId(saved.id);
      setMood(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function chooseMood(value) {
    setError('');
    try {
      await api(`/checkins/${checkInId}/mood`, { method: 'PUT', body: { mood: value } });
      setMood(value);
    } catch (err) {
      setError(err.message);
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
          h={checkInId ? '28vh' : '40vh'}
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

        {checkInId && (
          <Stack align="center" gap="xs" w="100%">
            <Text size="xl">Как се чувствате?</Text>
            <Group grow w="100%" role="group" aria-label="Как се чувствате?">
              {MOODS.map((m) => (
                <Button
                  key={m.value}
                  onClick={() => chooseMood(m.value)}
                  variant={mood === m.value ? 'filled' : 'light'}
                  color={m.value === 'bad' ? 'orange' : m.value === 'ok' ? 'yellow' : 'green'}
                  h={104}
                  px={4}
                  radius="lg"
                  aria-pressed={mood === m.value}
                  aria-label={m.label}
                  styles={{
                    label: { flexDirection: 'column', gap: 4, fontSize: 17, lineHeight: 1.2, height: 'auto', overflow: 'visible', whiteSpace: 'normal' },
                  }}
                >
                  <span style={{ fontSize: 36, lineHeight: 1 }} aria-hidden>
                    {m.emoji}
                  </span>
                  {m.label}
                </Button>
              ))}
            </Group>
          </Stack>
        )}
      </Stack>

      <Button variant="subtle" color="gray" onClick={logout}>
        Изход
      </Button>
    </Stack>
  );
}
