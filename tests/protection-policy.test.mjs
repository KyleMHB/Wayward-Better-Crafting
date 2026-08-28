import assert from "node:assert/strict";
import test from "node:test";
import { loadTypeScriptModule } from "./load-typescript-module.mjs";

const { isProtectedSelectionAllowed } = loadTypeScriptModule(
    new URL("../src/multiplayer/protectionPolicy.ts", import.meta.url),
);

test("protected selections require an explicit request opt-in", () => {
    assert.equal(isProtectedSelectionAllowed(false, false), true);
    assert.equal(isProtectedSelectionAllowed(true, false), false);
    assert.equal(isProtectedSelectionAllowed(true, undefined), false);
    assert.equal(isProtectedSelectionAllowed(true, true), true);
});
