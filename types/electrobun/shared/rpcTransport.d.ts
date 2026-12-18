export type RpcTransport = "websocket" | "native";
/** Invalid explicit values must fail rather than silently open a listener. */
export declare function resolveRpcTransport(value: unknown): RpcTransport;
export declare function rpcTransportFromBuildConfig(config: unknown): RpcTransport;
