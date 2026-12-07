// The Vite dev server the window loads in development (moon task desktop:desktop): one fixed port,
// shared by vite.config.ts (`strictPort`, so Vite fails instead of moving) and the main process.

const DEV_SERVER_PORT = 5173;
const DEV_SERVER_URL = `http://localhost:${DEV_SERVER_PORT}`;

export { DEV_SERVER_PORT, DEV_SERVER_URL };
