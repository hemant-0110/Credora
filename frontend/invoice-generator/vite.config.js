import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss()],
    define: {
      __CREDORA_API_URL__: JSON.stringify(
        env.VITE_API_URL || env.VITE_API_BASE_URL || 'http://localhost:8000'
      ),
    },
  };
});
