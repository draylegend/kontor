export type InsightsProperties = Record<string, string | number | boolean | null>;
/** Public ingestion configuration. Never include a deploy API key in an app. */
export interface InsightsConfig {
    appId: string;
    /** Advanced endpoint override for staging/local testing. */
    apiUrl?: string;
    /** Defaults to false on every channel; the user's persisted setEnabled choice wins. */
    enabled?: boolean;
}
export interface InsightsVersion {
    version?: string;
    hash?: string;
    channel?: string;
    updateAuthority?: "direct" | "external" | "none";
    distribution?: string;
    /** Packaged managed update configuration; custom domains also receive Insights. */
    managed?: {
        appId: string;
        baseUrl?: string;
    };
}
export declare function validInsightsEventName(name: unknown): name is string;
export declare function resolveInsightsConfiguration(config: InsightsConfig, version: InsightsVersion, storagePath: string, platform: string, arch: string, updateAuthority?: "direct" | "external" | "none", distribution?: string): {
    appId: string;
    apiUrl: string;
    enabled: boolean;
    storagePath: string;
    version: string;
    buildHash: string;
    channel: string;
    platform: string;
    arch: string;
    distribution: string;
    updateAuthority: "direct" | "external" | "none";
};
/** Keep custom events inside the public ingestion limits before crossing FFI. */
export declare function serializeInsightsProperties(properties: InsightsProperties): string | null;
