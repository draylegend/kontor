export declare function createMenuActionScope(): {
    serialize(action: string, data: unknown): string;
    dispose(): void;
};
export declare function deserializeMenuAction(encoded: string): {
    action: string;
    data: unknown;
    stale?: boolean;
};
export declare const retainedMenuDataCount: () => number;
