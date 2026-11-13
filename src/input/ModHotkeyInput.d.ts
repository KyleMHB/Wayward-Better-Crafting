export interface IModHotkeyInput {
    phase: "down" | "up";
    key: string;
    configuredKey: string;
    editable: boolean;
}
export declare function updateHeldHotkeyState(current: boolean, input: IModHotkeyInput): boolean;
