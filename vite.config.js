import { defineConfig } from 'vite';

// public/sw.js is a self-unregistering worker that retires the pre-2.5 offline worker.
export default defineConfig({ base: './', build: { target: 'es2022' } });
