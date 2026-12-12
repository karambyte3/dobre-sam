import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Alert, Button, Center, Paper, PinInput, Stack, Text, Title } from '@mantine/core';
import { useAuth } from '../auth.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(code);
      navigate(user.role === 'elder' ? '/elder' : '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Center mih="100dvh" p="md">
      <Paper withBorder p="xl" w="100%" maw={420} component="form" onSubmit={submit}>
        <Stack>
          <Title order={1} ta="center">
            Добре съм
          </Title>
          <Text ta="center" c="dimmed">
            Въведете своя код за вход
          </Text>
          <Center>
            <PinInput
              length={6}
              type="number"
              size="lg"
              value={code}
              onChange={setCode}
              aria-label="Код за вход"
              oneTimeCode
            />
          </Center>
          {error && (
            <Alert color="red" role="alert">
              {error}
            </Alert>
          )}
          <Button type="submit" size="lg" loading={loading} disabled={code.length < 6}>
            Вход
          </Button>
          <Text size="sm" c="dimmed" ta="center">
            Демо: 111111 (Баба Мария) или 222222 (Иван)
          </Text>
        </Stack>
      </Paper>
    </Center>
  );
}
