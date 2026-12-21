import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the built site works on GitHub Pages (/gpa-planner/) and on any other static host.
  base: './',
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
