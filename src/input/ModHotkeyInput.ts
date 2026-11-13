export interface IModHotkeyInput {
    phase: "down" | "up";
    key: string;
    configuredKey: string;
    editable: boolean;
}

/** Applies document keyboard input without letting text controls mutate mod-level state. */
export function updateHeldHotkeyState(current: boolean, input: IModHotkeyInput): boolean {
    if (input.key !== input.configuredKey) return current;
    if (input.phase === "up") return false;
    return input.editable ? current : true;
}
