export interface IPanelEventTarget {
    addEventListener(type: string, listener: (event: MouseEvent) => void): void;
}

export interface IPanelTooltipBinding<TItem> {
    isHotkeyHeld(): boolean;
    setHovered(hovered: { item: TItem; displayName: string; mouseX: number; mouseY: number } | undefined): void;
    show(item: TItem, displayName: string, mouseX: number, mouseY: number): void;
    move(mouseX: number, mouseY: number): void;
    hide(): void;
    isVisible(): boolean;
}

export function bindPanelRowTooltip<TItem>(
    row: IPanelEventTarget,
    item: TItem,
    displayName: string,
    binding: IPanelTooltipBinding<TItem>,
    options?: { onEnter?: (event: MouseEvent) => void; onLeave?: () => void },
): void {
    row.addEventListener("mouseenter", event => {
        const hovered = { item, displayName, mouseX: event.clientX, mouseY: event.clientY };
        binding.setHovered(hovered);
        options?.onEnter?.(event);
        if (binding.isHotkeyHeld()) binding.show(item, displayName, event.clientX, event.clientY);
    });
    row.addEventListener("mousemove", event => {
        binding.setHovered({ item, displayName, mouseX: event.clientX, mouseY: event.clientY });
        if (binding.isHotkeyHeld() && binding.isVisible()) binding.move(event.clientX, event.clientY);
    });
    row.addEventListener("mouseleave", () => {
        binding.setHovered(undefined);
        binding.hide();
        options?.onLeave?.();
    });
}

interface IHintElement {
    style: { cssText: string };
    textContent: string | null;
}

export function renderRemainingUsesHint(
    parent: { appendChild(element: any): unknown },
    text: string,
    createElement: () => IHintElement,
): boolean {
    if (!text) return false;
    const hint = createElement();
    hint.style.cssText = "color:#7a6850;font-size:0.8em;margin-left:6px;white-space:nowrap;";
    hint.textContent = text;
    parent.appendChild(hint);
    return true;
}

export interface IPanelCloseBinding {
    abortActive(): void;
    notifyHide(): void;
    stopWatching(): void;
    resetSession(): void;
    resetSafety(): void;
    resetHelp(): void;
    resetMode(): void;
}

export function closePanelSession(binding: IPanelCloseBinding): void {
    binding.abortActive();
    binding.notifyHide();
    binding.stopWatching();
    binding.resetSession();
    binding.resetSafety();
    binding.resetHelp();
    binding.resetMode();
}
