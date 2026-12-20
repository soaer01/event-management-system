import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** In development the events function runs as middleware, as it will once deployed. */
function eventsApiDuringDev() {
  return {
    name: 'events-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/events', async (req, res, next) => {
        try {
          const { default: handler } = await server.ssrLoadModule('./api/events.js');
          const out = await handler(new Request(`http://localhost${req.url}`, { headers: req.headers }));
          res.statusCode = out.status;
          out.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await out.arrayBuffer()));
        } catch (err) { next(err); }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), eventsApiDuringDev()],
  server: { port: 5179 },
});
