import ElectrobunEvent from "./event";
import type { NotificationClick } from "../core/notificationOptions";
type MenuClickedData = {
    id?: number;
    action: string;
    data?: unknown;
};
type OpenUrlData = {
    url: string;
};
declare const _default: {
    applicationMenuClicked: (data: MenuClickedData) => ElectrobunEvent<MenuClickedData, {
        allow: boolean;
    }>;
    dockMenuClicked: (data: MenuClickedData) => ElectrobunEvent<MenuClickedData, void>;
    contextMenuClicked: (data: MenuClickedData) => ElectrobunEvent<MenuClickedData, {
        allow: boolean;
    }>;
    openUrl: (data: OpenUrlData) => ElectrobunEvent<OpenUrlData, void>;
    notificationClicked: (data: NotificationClick) => ElectrobunEvent<NotificationClick, void>;
    reopen: (data: {}) => ElectrobunEvent<{}, void>;
    beforeQuit: (data: {}) => ElectrobunEvent<{}, {
        allow: boolean;
    }>;
};
export default _default;
