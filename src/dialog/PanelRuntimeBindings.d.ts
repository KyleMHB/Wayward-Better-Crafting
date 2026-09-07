export interface IPanelEventTarget {
    addEventListener(type: string, listener: (event: MouseEvent) => void): void;
}
export interface IPanelTooltipBinding<TItem> {
    isHotkeyHeld(): boolean;
    setHovered(hovered: {
        item: TItem;
        displayName: string;
        mouseX: number;
        mouseY: number;
    } | undefined): void;
    show(item: TItem, displayName: string, mouseX: number, mouseY: number): void;
    move(mouseX: number, mouseY: number): void;
    hide(): void;
    isVisible(): boolean;
}
export declare function bindPanelRowTooltip<TItem>(row: IPanelEventTarget, item: TItem, displayName: string, binding: IPanelTooltipBinding<TItem>, options?: {
    onEnter?: (event: MouseEvent) => void;
    onLeave?: () => void;
}): void;
interface IHintElement {
    style: {
        cssText: string;
    };
    textContent: string | null;
}
export declare function renderRemainingUsesHint(parent: {
    appendChild(element: any): unknown;
}, text: string, createElement: () => IHintElement): boolean;
export interface IPanelCloseBinding {
    abortActive(): void;
    notifyHide(): void;
    stopWatching(): void;
    resetSession(): void;
    resetSafety(): void;
    resetHelp(): void;
    resetMode(): void;
}
export declare function closePanelSession(binding: IPanelCloseBinding): void;
export {};
