// The local SurrealDB engine's worker; the app bundles it (Sp00ky Angular guide).

// oxlint-disable-next-line import/no-unassigned-import -- importing the module starts the engine; it exports nothing to assign.
import '@surrealdb/wasm/worker';
