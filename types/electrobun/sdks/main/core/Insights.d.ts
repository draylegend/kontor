import { type InsightsConfig, type InsightsProperties } from "./InsightsConfig";
export type { InsightsConfig, InsightsProperties } from "./InsightsConfig";
/** Called by native bootstrap; configuration only performs bounded local work. */
export declare function initializeInsights(): boolean;
declare function configure(config: InsightsConfig): boolean;
export declare const Insights: {
    /** Initialize public ingestion settings before automatic startup runs. */
    configure: typeof configure;
    /** Queue an event. False means disabled, unsupported or outside ingestion limits. */
    track(name: string, properties?: InsightsProperties): boolean;
    /** Associate future custom events with an opaque app user ID; app sessions are unchanged. */
    identify(userId: string): void;
    /** Clear user association for future custom events, preserving the app session and installation ID. */
    reset(): void;
    /** Disable collection, or resume it. This does not enable the updater. */
    setEnabled(enabled: boolean): void;
    getInstallationId(): string | null;
    /** Request background delivery without waiting for the network. */
    flush(): void;
};
