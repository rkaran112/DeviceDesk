import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    globalSetup: 'tests/globalSetup.js',
    restoreMocks: true,
    reporters: ['verbose'], // list every test by name
    // The first run downloads a MongoDB binary, which can take a few minutes.
    hookTimeout: 300_000,
  },
});
