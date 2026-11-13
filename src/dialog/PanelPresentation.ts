import { getRemainingDurabilityUses } from "../itemState";

export type PanelMode = "craft" | "dismantle";
export type CraftTab = "normal" | "bulk";

export interface IPanelChrome {
    panelClasses: string[];
    frameClasses: string[];
    footerClasses: string[];
    normalTabClasses: string[];
    bulkTabClasses: string[];
    safeTogglePlacement: "bulk-footer" | undefined;
}

export function getPanelChrome(mode: PanelMode, activeTab: CraftTab): IPanelChrome {
    const dismantle = mode === "dismantle";
    const bulk = !dismantle && activeTab === "bulk";
    return {
        panelClasses: dismantle
            ? ["bc-panel-dismantle"]
            : ["bc-panel-craft", bulk ? "bc-panel-bulk" : "bc-panel-normal"],
        frameClasses: dismantle
            ? ["bc-craft-frame", "bc-craft-frame-neutral"]
            : ["bc-craft-frame"],
        footerClasses: [dismantle ? "bc-dismantle-footer" : bulk ? "bc-bulk-footer" : "bc-normal-footer"],
        normalTabClasses: ["bc-tab-btn", "bc-tab-normal", ...(!dismantle && !bulk ? ["bc-tab-active"] : [])],
        bulkTabClasses: ["bc-tab-btn", "bc-tab-bulk", ...(!dismantle && bulk ? ["bc-tab-active"] : [])],
        safeTogglePlacement: bulk ? "bulk-footer" : undefined,
    };
}

export function canToggleRowSelection(autoExcluded: boolean, reserved: boolean): boolean {
    return !autoExcluded && !reserved;
}

export function getSectionCounterText(selected: number, required: number): string {
    return `${selected}/${required}`;
}

export function getRemainingUsesText(
    durability: number | undefined,
    perUseLoss: number,
    protect: boolean,
): string {
    const remainingUses = getRemainingDurabilityUses(durability, perUseLoss, protect);
    return remainingUses >= Number.MAX_SAFE_INTEGER || remainingUses <= 0
        ? ""
        : `uses remaining ${remainingUses}`;
}

export function getProgressPresentation(
    current: number,
    total: number,
    verb: string,
): { text: string } {
    const safeTotal = Math.max(0, total);
    const safeCurrent = Math.max(0, Math.min(current, safeTotal));
    return {
        text: `${verb} ${safeCurrent} / ${safeTotal}`,
    };
}

export function parseStrictQuantity(raw: string): number {
    const normalized = raw.trim();
    return /^\d+$/.test(normalized) ? Number(normalized) : Number.NaN;
}

export function getDismantleStaminaMax(currentStamina: number, safeCrafting: boolean): number {
    return safeCrafting ? Math.max(0, Math.floor(currentStamina)) : Number.MAX_SAFE_INTEGER;
}

export function getDismantleQuantityMax(targetMax: number, staminaMax: number, durabilityMax: number): number {
    return Math.max(0, Math.min(targetMax, staminaMax, durabilityMax));
}
