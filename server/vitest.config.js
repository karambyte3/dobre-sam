import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Тестовете ползват отделна база, за да не пипат данните за демото
    env: { DATABASE_URL: 'file:./test.db', JWT_SECRET: 'test-secret', JWT_ALG: 'HS256', DEMO_MODE: 'true' },
    globalSetup: './test/global-setup.js',
    fileParallelism: false,
  },
});
