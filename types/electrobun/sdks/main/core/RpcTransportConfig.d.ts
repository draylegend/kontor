import { type RpcTransport } from "../../../shared/rpcTransport";
/** Read separately from BuildConfig's permissive fallback: a malformed
 * configuration must not silently open a listener in a native-IPC app. */
export declare function readRpcTransport(path?: string): RpcTransport;
