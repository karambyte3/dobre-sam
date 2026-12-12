import { useEffect, useState } from 'react';
import { Alert, Badge, Loader, Stack, Table, Text, Title } from '@mantine/core';
import { api, time } from '../api.js';
import { useElders } from '../useElders.js';

const labels = {
  ok: { color: 'green', text: 'Добре' },
  waiting: { color: 'yellow', text: 'Чака се' },
  missed: { color: 'red', text: 'Пропуснат' },
};

const day = (key) =>
  new Date(`${key}T12:00:00`).toLocaleDateString('bg-BG', { weekday: 'long', day: 'numeric', month: 'long' });

export default function History() {
  const { selected, error: listError } = useElders();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!selected) return;
    api(`/history/${selected.id}`)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [selected?.id]);

  if (listError || error) return <Alert color="red">{listError || error}</Alert>;
  if (!data) return <Loader />;

  return (
    <Stack>
      <Title order={2}>История: {data.name}</Title>
      <Text c="dimmed">Последните 7 дни, краен час {data.deadline}</Text>
      <Table striped>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Ден</Table.Th>
            <Table.Th>Статус</Table.Th>
            <Table.Th>Час</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {data.days.map((d) => (
            <Table.Tr key={d.date}>
              <Table.Td>{day(d.date)}</Table.Td>
              <Table.Td>
                <Badge color={labels[d.status].color}>{labels[d.status].text}</Badge>
              </Table.Td>
              <Table.Td>{d.times?.length ? d.times.map((t) => time(t)).join(' · ') : '–'}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Stack>
  );
}
