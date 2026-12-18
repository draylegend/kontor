export type { LocalUpdateInfo, UpdateInfo, UpdateStatusDetails, UpdateStatusEntry, UpdateStatusType } from "./UpdaterTypes";
export declare const Updater: {
    updateInfo: () => import("./UpdaterTypes").UpdateInfo;
    getStatusHistory: () => import("./UpdaterTypes").UpdateStatusEntry[];
    clearStatusHistory(): void;
    onStatusChange(listener: ((entry: import("./UpdaterTypes").UpdateStatusEntry) => void) | null): void;
    checkForUpdate: () => Promise<import("./UpdaterTypes").UpdateInfo>;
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
    getLocalInfo: () => Promise<import("./UpdaterTypes").LocalUpdateInfo>;
    getLocallocalInfo: () => Promise<import("./UpdaterTypes").LocalUpdateInfo>;
};
