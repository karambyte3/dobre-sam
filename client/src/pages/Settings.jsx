import { useEffect, useState } from 'react';
import { Alert, Button, Loader, Stack, Text, TextInput, Title } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { api } from '../api.js';
import { useElders } from '../useElders.js';

export default function Settings() {
  const { selected, error: listError } = useElders();
  const [deadline, setDeadline] = useState('');
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!selected) return;
    api(`/settings/${selected.id}`)
      .then((d) => {
        setName(d.name);
        setDeadline(d.deadline);
      })
      .catch((err) => setError(err.message));
  }, [selected?.id]);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const d = await api(`/settings/${selected.id}`, { method: 'PUT', body: { deadline } });
      notifications.show({ color: 'green', message: `Записано: краен час ${d.deadline}` });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (listError) return <Alert color="red">{listError}</Alert>;
  if (!name) return error ? <Alert color="red">{error}</Alert> : <Loader />;

  return (
    <Stack component="form" onSubmit={save} maw={420}>
      <Title order={2}>Настройки: {name}</Title>
      <TextInput
        type="time"
        label="Краен час за „Добре съм“"
        description="Ако до този час няма отговор, таблото ще ви предупреди."
        value={deadline}
        onChange={(e) => setDeadline(e.currentTarget.value)}
        size="lg"
        required
      />
      {error && (
        <Alert color="red" role="alert">
          {error}
        </Alert>
      )}
      <Button type="submit" size="lg" loading={saving}>
        Запази
      </Button>
      <Text size="sm" c="dimmed">
        Известията се виждат само в таблото. SMS и push известия не са част от прототипа.
      </Text>
    </Stack>
  );
}
