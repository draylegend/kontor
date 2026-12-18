import type EventEmitter from "node:events";
export type NotificationData = null | boolean | number | string | NotificationData[] | {
    [key: string]: NotificationData;
};
export type NotificationOptions = {
    /** The notification title. */
    title: string;
    body?: string;
    /** macOS displays this between the title and body. */
    subtitle?: string;
    /** Disable the notification sound. Defaults to false. */
    silent?: boolean;
    /** Stable identifier for matching click events. Defaults to a UUID. */
    id?: string;
    /** JSON data returned with a macOS notification click. */
    data?: NotificationData;
    /** Present while this app is active on macOS. Defaults to true. */
    showWhenFocused?: boolean;
};
export type NotificationClick = {
    id: string;
    data?: NotificationData;
    actionIdentifier: string;
};
export type NormalizedNotificationOptions = {
    id: string;
    title: string;
    body: string;
    subtitle: string;
    silent: boolean;
    showWhenFocused: boolean;
    data?: NotificationData;
};
export declare const MAX_NOTIFICATION_BYTES: number;
/** Normalize once before crossing FFI so stored metadata cannot change later. */
export declare function normalizeNotificationOptions(options: NotificationOptions): NormalizedNotificationOptions;
export declare function subscribeNotificationClicks(emitter: Pick<EventEmitter, "on" | "off">, callback: (notification: NotificationClick) => void): () => void;
