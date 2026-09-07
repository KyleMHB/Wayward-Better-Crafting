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
export declare function getPanelChrome(mode: PanelMode, activeTab: CraftTab): IPanelChrome;
export declare function canToggleRowSelection(autoExcluded: boolean, reserved: boolean): boolean;
export declare function getSectionCounterText(selected: number, required: number): string;
export declare function getRemainingUsesText(durability: number | undefined, perUseLoss: number, protect: boolean): string;
export declare function getProgressPresentation(current: number, total: number, verb: string): {
    text: string;
};
export declare function parseStrictQuantity(raw: string): number;
export declare function getDismantleStaminaMax(currentStamina: number, safeCrafting: boolean): number;
export declare function getDismantleQuantityMax(targetMax: number, staminaMax: number, durabilityMax: number): number;
