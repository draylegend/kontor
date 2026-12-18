/** Native core owns persistence, sessions, timing, queueing and HTTP. */
export declare const insightsNative: {
    configure(json: string): boolean;
    track(name: string, properties: string): boolean;
    identify(userId: string | null): void;
    reset(): void;
    setEnabled(enabled: boolean): void;
    getInstallationId(): string | null;
    flush(): void;
    shutdown(): void;
};
