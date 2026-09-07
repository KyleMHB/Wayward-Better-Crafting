import assert from "node:assert/strict";
import test from "node:test";
import { loadTypeScriptModule } from "./load-typescript-module.mjs";

const { updateHeldHotkeyState } = loadTypeScriptModule(
    new URL("../src/input/ModHotkeyInput.ts", import.meta.url),
);
const { isolateTextInputKeyboardEvent } = loadTypeScriptModule(
    new URL("../src/dialog/inputIsolation.ts", import.meta.url),
);

test("editable controls ignore hotkey presses while normal editing continues", () => {
    assert.equal(updateHeldHotkeyState(false, {
        phase: "down",
        key: "Shift",
        configuredKey: "Shift",
        editable: true,
    }), false);
    assert.equal(updateHeldHotkeyState(true, {
        phase: "up",
        key: "Shift",
        configuredKey: "Shift",
        editable: true,
    }), false);

    let propagationStopped = false;
    let defaultPrevented = false;
    isolateTextInputKeyboardEvent({
        stopPropagation: () => { propagationStopped = true; },
        preventDefault: () => { defaultPrevented = true; },
    });
    assert.equal(propagationStopped, true);
    assert.equal(defaultPrevented, false);
});

test("non-editable configured hotkeys update held state", () => {
    assert.equal(updateHeldHotkeyState(false, {
        phase: "down",
        key: "Control",
        configuredKey: "Control",
        editable: false,
    }), true);
    assert.equal(updateHeldHotkeyState(true, {
        phase: "up",
        key: "Control",
        configuredKey: "Control",
        editable: false,
    }), false);
    assert.equal(updateHeldHotkeyState(true, {
        phase: "down",
        key: "Alt",
        configuredKey: "Control",
        editable: false,
    }), true);
});
