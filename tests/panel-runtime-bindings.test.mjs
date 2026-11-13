import assert from "node:assert/strict";
import test from "node:test";
import { loadTypeScriptModule } from "./load-typescript-module.mjs";

const bindings = loadTypeScriptModule(
    new URL("../src/dialog/PanelRuntimeBindings.ts", import.meta.url),
);

class FakeEventTarget {
    listeners = new Map();

    addEventListener(type, listener) {
        this.listeners.set(type, listener);
    }

    dispatch(type, event = {}) {
        this.listeners.get(type)?.(event);
    }
}

test("live row bindings track hover, render on held hotkey, move, and clear", () => {
    const row = new FakeEventTarget();
    const item = { id: 7 };
    const view = { hovered: undefined, tooltip: undefined, position: undefined, visible: false };
    bindings.bindPanelRowTooltip(row, item, "Iron Axe", {
        isHotkeyHeld: () => true,
        setHovered: hovered => { view.hovered = hovered; },
        show: (hoveredItem, name, x, y) => {
            view.tooltip = [hoveredItem.id, name];
            view.position = [x, y];
            view.visible = true;
        },
        move: (x, y) => { view.position = [x, y]; },
        hide: () => { view.visible = false; },
        isVisible: () => view.visible,
    });

    row.dispatch("mouseenter", { clientX: 10, clientY: 20 });
    assert.deepEqual(view, {
        hovered: { item, displayName: "Iron Axe", mouseX: 10, mouseY: 20 },
        tooltip: [7, "Iron Axe"],
        position: [10, 20],
        visible: true,
    });
    row.dispatch("mousemove", { clientX: 14, clientY: 25 });
    assert.deepEqual(view.position, [14, 25]);
    row.dispatch("mouseleave");
    assert.equal(view.hovered, undefined);
    assert.equal(view.visible, false);
});

test("remaining-use rendering appends the production hint presentation", () => {
    const appended = [];
    const parent = { appendChild: element => appended.push(element) };
    const createElement = () => ({ style: {}, textContent: "" });

    assert.equal(bindings.renderRemainingUsesHint(parent, "uses remaining 4", createElement), true);
    assert.deepEqual(appended, [{
        style: { cssText: "color:#7a6850;font-size:0.8em;margin-left:6px;white-space:nowrap;" },
        textContent: "uses remaining 4",
    }]);
    assert.equal(bindings.renderRemainingUsesHint(parent, "", createElement), false);
    assert.equal(appended.length, 1);
});

test("panel close bindings restore complete session defaults", () => {
    const state = {
        crafting: true,
        watching: true,
        sessionDirty: true,
        safe: false,
        helpExpanded: true,
        mode: "dismantle",
    };
    bindings.closePanelSession({
        abortActive: () => { state.crafting = false; },
        notifyHide: () => {},
        stopWatching: () => { state.watching = false; },
        resetSession: () => { state.sessionDirty = false; },
        resetSafety: () => { state.safe = true; },
        resetHelp: () => { state.helpExpanded = false; },
        resetMode: () => { state.mode = "craft"; },
    });

    assert.deepEqual(state, {
        crafting: false,
        watching: false,
        sessionDirty: false,
        safe: true,
        helpExpanded: false,
        mode: "craft",
    });
});
