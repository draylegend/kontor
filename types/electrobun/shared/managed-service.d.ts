/** Shared hosted service for Electrobun Managed Deploys and Insights. */
export declare const ELECTROBUN_API_URL = "https://api.electrobun.dev";
/** A verified managed hostname serves one app at its root. Paths remain part
 * of the ordinary self-hosted baseUrl contract, not custom managed origins. */
export declare function normalizeManagedCustomOrigin(value: unknown): string;
