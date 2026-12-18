import type { UpdaterConfiguration, UpdaterNative } from "../core/UpdaterClient";
/** A launched app can change cwd before importing the updater. Locate its
 * actual runtime bundle first; importing this module does no filesystem work. */
export declare function updaterConfiguration(): UpdaterConfiguration;
/** Core returns owned strings. No worker thread enters the JS runtime. */
export declare const updaterNative: UpdaterNative;
export declare function registerUpdaterShutdown(hook: () => void): void;
/** Stop JS polling before joining core's worker, then release our dlopen ref. */
export declare function shutdownUpdater(): void;
