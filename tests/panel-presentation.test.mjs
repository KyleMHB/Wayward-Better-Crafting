import assert from "node:assert/strict";
import test from "node:test";
import { loadTypeScriptModule } from "./load-typescript-module.mjs";

const itemState = loadTypeScriptModule(new URL("../src/itemState.ts", import.meta.url));
const presentation = loadTypeScriptModule(
    new URL("../src/dialog/PanelPresentation.ts", import.meta.url),
    { "../itemState": itemState },
);

test("panel presentation keeps distinct tab identities and mode frame classes", () => {
    assert.deepEqual(presentation.getPanelChrome("craft", "normal"), {
        panelClasses: ["bc-panel-craft", "bc-panel-normal"],
        frameClasses: ["bc-craft-frame"],
        footerClasses: ["bc-normal-footer"],
        normalTabClasses: ["bc-tab-btn", "bc-tab-normal", "bc-tab-active"],
        bulkTabClasses: ["bc-tab-btn", "bc-tab-bulk"],
        safeTogglePlacement: undefined,
    });
    assert.deepEqual(presentation.getPanelChrome("craft", "bulk"), {
        panelClasses: ["bc-panel-craft", "bc-panel-bulk"],
        frameClasses: ["bc-craft-frame"],
        footerClasses: ["bc-bulk-footer"],
        normalTabClasses: ["bc-tab-btn", "bc-tab-normal"],
        bulkTabClasses: ["bc-tab-btn", "bc-tab-bulk", "bc-tab-active"],
        safeTogglePlacement: "bulk-footer",
    });
    assert.deepEqual(presentation.getPanelChrome("dismantle", "normal"), {
        panelClasses: ["bc-panel-dismantle"],
        frameClasses: ["bc-craft-frame", "bc-craft-frame-neutral"],
        footerClasses: ["bc-dismantle-footer"],
        normalTabClasses: ["bc-tab-btn", "bc-tab-normal"],
        bulkTabClasses: ["bc-tab-btn", "bc-tab-bulk"],
        safeTogglePlacement: undefined,
    });
});

test("row presentation reports fixed counters, durability hints, and selection enablement", () => {
    assert.equal(presentation.getSectionCounterText(2, 3), "2/3");
    assert.equal(presentation.getRemainingUsesText(10, 3, false), "uses remaining 4");
    assert.equal(presentation.getRemainingUsesText(10, 3, true), "uses remaining 3");
    assert.equal(presentation.getRemainingUsesText(undefined, 3, true), "");
    assert.equal(presentation.canToggleRowSelection(false, false), true);
    assert.equal(presentation.canToggleRowSelection(true, false), false);
    assert.equal(presentation.canToggleRowSelection(false, true), false);
});

test("panel status presentation formats progress and rejects non-decimal quantities", () => {
    assert.deepEqual(presentation.getProgressPresentation(2, 4, "Dismantling"), {
        text: "Dismantling 2 / 4",
    });
    assert.equal(presentation.parseStrictQuantity(" 12 "), 12);
    assert.equal(Number.isNaN(presentation.parseStrictQuantity("12x")), true);
    assert.equal(Number.isNaN(presentation.parseStrictQuantity("1.5")), true);
    assert.equal(Number.isNaN(presentation.parseStrictQuantity("")), true);
});

test("dismantle limits apply safe stamina independently from protected durability", () => {
    assert.equal(presentation.getDismantleStaminaMax(3.9, true), 3);
    assert.equal(presentation.getDismantleStaminaMax(0, false), Number.MAX_SAFE_INTEGER);
    assert.equal(presentation.getDismantleQuantityMax(8, 3, 5), 3);
    assert.equal(presentation.getDismantleQuantityMax(8, Number.MAX_SAFE_INTEGER, 1), 1);
});
