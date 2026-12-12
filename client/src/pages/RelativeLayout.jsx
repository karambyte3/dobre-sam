import { NavLink, Outlet, useLocation } from 'react-router';
import { AppShell, Button, Group, Menu, Text, UnstyledButton, Stack } from '@mantine/core';
import { IconChevronDown, IconHome, IconHistory, IconLogout, IconSettings } from '@tabler/icons-react';
import { useAuth } from '../auth.jsx';

const items = [
  { to: '/dashboard', label: 'Табло', Icon: IconHome },
  { to: '/history', label: 'История', Icon: IconHistory },
  { to: '/settings', label: 'Настройки', Icon: IconSettings },
];

export default function RelativeLayout() {
  const { user, logout } = useAuth();
  const { pathname, search } = useLocation();

  return (
    <AppShell header={{ height: 60 }} footer={{ height: 72 }} padding="md">
      <AppShell.Header px="md">
        <Group h="100%" justify="space-between">
          <Text fw={700} size="lg">
            Добре съм
          </Text>
          {/* click-hover: отваря се при посочване с мишката, а на телефон и с клавиатура — при натискане */}
          <Menu trigger="click-hover" openDelay={100} closeDelay={300} position="bottom-end">
            <Menu.Target>
              <Button variant="subtle" color="gray" size="sm" rightSection={<IconChevronDown size={16} aria-hidden />}>
                {user.name}
              </Button>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item leftSection={<IconLogout size={18} aria-hidden />} onClick={logout}>
                Изход
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </AppShell.Header>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>

      <AppShell.Footer component="nav" aria-label="Основно меню">
        <Group h="100%" grow gap={0}>
          {items.map(({ to, label, Icon }) => (
            <UnstyledButton
              key={to}
              component={NavLink}
              to={to + search}
              h="100%"
              style={{
                color: pathname === to ? 'var(--mantine-color-green-8)' : 'var(--mantine-color-gray-7)',
                fontWeight: pathname === to ? 700 : 400,
              }}
            >
              <Stack gap={2} align="center">
                <Icon size={26} aria-hidden />
                <Text size="sm" inherit>
                  {label}
                </Text>
              </Stack>
            </UnstyledButton>
          ))}
        </Group>
      </AppShell.Footer>
    </AppShell>
  );
}
