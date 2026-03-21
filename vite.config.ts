import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { lobsterBridgePlugin } from './vite-plugin-lobster-bridge';

export default defineConfig({
  plugins: [react(), tailwindcss(), lobsterBridgePlugin()],
});
