import { defineConfig } from 'vite';

// Relative addresses, so that the game can lie in any folder. Televisions and phones may be old.
export default defineConfig({ base: './', build: { target: ['safari14', 'chrome87'] } });
