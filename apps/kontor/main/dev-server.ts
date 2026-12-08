// The Vite dev server the window loads in development (moon task kontor:desktop): one fixed port,
// shared by vite.config.ts (`strictPort`, so Vite fails instead of moving) and the main process.

export const DEV_SERVER_PORT = 5173;
export const DEV_SERVER_URL = `http://localhost:${DEV_SERVER_PORT}`;
