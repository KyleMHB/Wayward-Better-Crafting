import assert from "node:assert/strict";
import test from "node:test";
import { loadTypeScriptModule } from "./load-typescript-module.mjs";

const { isolateTextInputKeyboardEvent } = loadTypeScriptModule(
    new URL("../src/dialog/inputIsolation.ts", import.meta.url),
);

test("text-input isolation stops propagation without preventing editing", () => {
    let propagationStopped = false;
    let defaultPrevented = false;
    isolateTextInputKeyboardEvent({
        stopPropagation() {
            propagationStopped = true;
        },
        preventDefault() {
            defaultPrevented = true;
        },
    });
    assert.equal(propagationStopped, true);
    assert.equal(defaultPrevented, false);
});
