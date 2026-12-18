import type { LocalUpdateInfo, UpdateInfo, UpdateStatusEntry } from "./UpdaterTypes";
export type UpdaterOperationState = "idle" | "queued" | "running" | "awaitingApproval" | "completed" | "failed" | "cancelled";
export interface UpdaterOperation {
    operationId: string;
    operation: string;
    state: UpdaterOperationState;
    error: string | null;
    updateInfo: UpdateInfo | null;
}
export interface UpdaterState {
    schemaVersion: 1;
    revision: number;
    operationId: string | null;
    operation: string | null;
    operationState: UpdaterOperationState;
    localInfo: LocalUpdateInfo;
    updateInfo: UpdateInfo;
    approval: {
        id: string;
        preparedHash: string;
    } | null;
    quitReady: boolean;
    channelRoot: string;
    operations: UpdaterOperation[];
}
export type UpdaterRequest = {
    schemaVersion: 1;
} & ({
    action: "check" | "download" | "requestApply" | "reconcile";
} | {
    action: "approveApply";
    operationId: string;
    approvalId: string;
    approved: boolean;
} | {
    action: "cancel";
    operationId: string;
});
export interface UpdaterResponse {
    schemaVersion: 1;
    accepted: boolean;
    operationId: string | null;
    error: string | null;
}
export interface UpdaterEvents {
    schemaVersion: 1;
    entries: (UpdateStatusEntry & {
        sequence: number;
        operationId: string | null;
    })[];
    nextSequence: number;
    oldestSequence: number;
    overflow: boolean;
}
export interface UpdaterConfiguration {
    schemaVersion: 1;
    exeDir: string;
    resourcesDir: string;
}
export interface UpdaterNative {
    configure(configuration: UpdaterConfiguration): boolean;
    request(request: UpdaterRequest): UpdaterResponse;
    getState(): UpdaterState;
    getEvents(afterSequence: number, limit: number): UpdaterEvents;
}
/** Only scheduling, public API compatibility and the JS before-quit event live here.
 * Metadata, network requests, prepared state and update transactions belong to core. */
export declare function createUpdaterClient<Approval extends object>(dependencies: {
    native: UpdaterNative;
    configuration(): UpdaterConfiguration;
    requestQuitApproval(): Approval | null;
    cancelQuitApproval(approval: Approval): void;
    quitAfterApproval(approval: Approval, code: number): void;
    pollIntervalMs?: number;
}): {
    updater: {
        updateInfo: () => UpdateInfo;
        getStatusHistory: () => UpdateStatusEntry[];
        clearStatusHistory(): void;
        onStatusChange(listener: ((entry: UpdateStatusEntry) => void) | null): void;
        checkForUpdate: () => Promise<UpdateInfo>;
        downloadUpdate: () => Promise<void>;
        applyUpdate: () => Promise<void>;
        channelBucketUrl: () => Promise<string>;
        appDataFolder: () => Promise<string>;
        localInfo: {
            version: () => Promise<string>;
            hash: () => Promise<string>;
            channel: () => Promise<string>;
            baseUrl: () => Promise<string>;
        };
        getLocalInfo: () => Promise<LocalUpdateInfo>;
        getLocallocalInfo: () => Promise<LocalUpdateInfo>;
    };
    shutdown: () => void;
};
