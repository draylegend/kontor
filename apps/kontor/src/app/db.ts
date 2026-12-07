// Spike: the Sp00ky client against the local stack (`spky dev`, docker-compose.singlenode.yml).

import type { SyncedDbConfig } from '@spooky-sync/client-angular';

import { SURQL_SCHEMA, schema } from './schema.gen.ts';

export const DB_CONFIG: SyncedDbConfig<typeof schema> = {
  database: {
    database: 'main',
    endpoint: 'ws://localhost:8666/rpc',
    namespace: 'main',
    store: 'indexeddb',
    workers: {
      surreal: () =>
        new Worker(new URL('sp00ky-surreal.worker.ts', import.meta.url), { type: 'module' }),
    },
  },
  // Matches SPKY_SSP_ANON_LIVE_QUERIES in the compose file: no sign-in yet, so live sync runs anonymously.
  enableAnonymousLiveQueries: true,
  logLevel: 'info',
  schema,
  schemaSurql: SURQL_SCHEMA,
};
