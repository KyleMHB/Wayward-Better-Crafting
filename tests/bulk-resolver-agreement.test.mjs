// AUDIT-101 (review 2026-11-09.md): remote-client bulk crafting works only when the
// server's pre-approval resolver (`BetterCrafting.resolveBulkSelection`) and the client's
// execution resolver (`BetterCraftingPanel.resolveForBulkCraft`) choose the same items in
// the same order for every iteration. `actionFingerprintsEqual` is order-sensitive, and the
// first mismatch deletes the whole server operation.
//
// This test runs the real resolver methods from betterCrafting.ts and
// src/BetterCraftingDialog.ts against shared inventory fixtures, with Wayward modules stubbed.
// The baseline case must agree. The divergence cases are marked `todo` until the resolvers
// share one selection policy: they report the mismatch without failing the suite.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// ── Wayward module stubs ──────────────────────────────────────────────────────

/** Permissive stand-in for any Wayward export the resolvers never really use. */
function makeStub(name) {
    const cache = new Map();
    const target = function () {};
    return new Proxy(target, {
        get(t, property) {
            if (property === "prototype") return t.prototype;
            if (property === "__esModule") return true;
            if (property === Symbol.toPrimitive) return () => name;
            if (typeof property === "symbol") return undefined;
            if (!cache.has(property)) cache.set(property, makeStub(`${name}.${property}`));
            return cache.get(property);
        },
        apply: () => makeStub(`${name}()`),
        construct: () => ({}),
    });
}

const noopDecoratorFactory = () => () => undefined;
class ModStub {}
ModStub.instance = noopDecoratorFactory;
ModStub.globalData = noopDecoratorFactory;
ModStub.register = makeStub("Mod.register");

const ContainerSort = { Recent: 0, Name: 1, Weight: 2, Group: 3, Durability: 4, Quality: 5, Magical: 6, Decay: 7, Worth: 8, BestForCrafting: 9 };
const SortDirection = { Ascending: 0, Descending: 1 };

/** Comparator returned by the stubbed `ItemSort.createSorter` (used for non-Quality sorts). */
let nonQualitySorter = () => 0;

const itemDescriptions = {};

const explicitStubs = {
    "@wayward/game/mod/Mod": { __esModule: true, default: ModStub },
    "@wayward/game/event/EventManager": { __esModule: true, EventHandler: noopDecoratorFactory },
    "@wayward/game/game/item/ItemDescriptions": { __esModule: true, itemDescriptions },
    "@wayward/game/game/item/ItemManager": { __esModule: true, default: { isGroup: () => false } },
    "@wayward/game/game/item/ItemSort": { __esModule: true, default: { createSorter: () => (a, b) => nonQualitySorter(a, b) } },
    "@wayward/game/save/ISaveManager": { __esModule: true, SortDirection },
    "@wayward/game/game/IObject": { __esModule: true, Quality: { None: 0, Random: 1, Superior: 2, Remarkable: 3, Exceptional: 4, Mastercrafted: 5, Relic: 6, 0: "None", 1: "Random", 2: "Superior", 3: "Remarkable", 4: "Exceptional", 5: "Mastercrafted", 6: "Relic" } },
    "@wayward/game/game/item/IItem": {
        __esModule: true,
        ContainerSort,
        ItemType: { 1: "Log", 2: "Hammer", 100: "Plank" },
        ItemTypeGroup: {},
        RecipeLevel: { Simple: 0, Intermediate: 1, Advanced: 2, Expert: 3, Master: 4 },
    },
};

const moduleCache = new Map();

function loadModule(filePath) {
    if (moduleCache.has(filePath)) return moduleCache.get(filePath).exports;

    const output = ts.transpileModule(readFileSync(filePath, "utf8"), {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
            experimentalDecorators: true,
            useDefineForClassFields: false,
        },
        fileName: filePath,
    }).outputText;

    const module = { exports: {} };
    moduleCache.set(filePath, module);
    const requireStub = specifier => {
        if (specifier.startsWith(".")) return loadModule(path.resolve(path.dirname(filePath), `${specifier}.ts`));
        return explicitStubs[specifier] ?? makeStub(specifier);
    };
    new Function("exports", "require", "module", "__filename", "__dirname", output)(
        module.exports, requireStub, module, filePath, path.dirname(filePath),
    );
    return module.exports;
}

const BetterCrafting = loadModule(path.join(root, "betterCrafting.ts")).default;
const BetterCraftingPanel = loadModule(path.join(root, "src", "BetterCraftingDialog.ts")).default;

// ── Fixtures ──────────────────────────────────────────────────────────────────

const OUTPUT = 100;
const LOG = 1;
const HAMMER = 2;

// Plank: consume 1 Log, use 1 Hammer as a tool.
itemDescriptions[OUTPUT] = {
    recipe: {
        level: 0,
        components: [
            { type: LOG, requiredAmount: 1, consumedAmount: 1 },
            { type: HAMMER, requiredAmount: 1, consumedAmount: 0 },
        ],
    },
};

function item(id, type, { quality = 0, name = "Item" } = {}) {
    return { id, type, quality, getName: () => ({ getString: () => name }) };
}

function createPlayer(inventory) {
    const player = { island: undefined };
    player.island = {
        items: {
            getItemsInContainerByType: (container, type) => container === player ? inventory.filter(entry => entry.type === type) : [],
            getItemsInContainerByGroup: () => [],
            getAdjacentContainers: () => [],
        },
    };
    return player;
}

/** Server: the exact per-iteration plan built by processBulkCraftRequest. */
function serverPlan(player, quantity) {
    const server = Object.create(BetterCrafting.prototype);
    server.globalData = { debugLogging: false };
    const request = {
        requestId: 1, itemType: OUTPUT, quantity, excludedIds: [], pinnedToolSelections: [], pinnedUsedSelections: [],
        unsafeCrafting: false, allowProtectedItems: false,
    };

    const plan = [];
    let sessionConsumedIds = new Set();
    const cache = new Map();
    for (let i = 0; i < quantity; i++) {
        const resolved = server.resolveBulkSelection(player, request, sessionConsumedIds, cache);
        if (!resolved.value) {
            plan.push(`rejected: ${resolved.failure?.reason}`);
            break;
        }
        plan.push(fingerprint(resolved.value));
        sessionConsumedIds = resolved.value.sessionConsumedIds;
    }
    return plan;
}

/** Client: the per-iteration actions executeBulkCraft would send. */
function clientPlan(quantity, sections = {}) {
    const panel = Object.create(BetterCraftingPanel.prototype);
    panel.sectionFilterStates = new Map();
    panel.bulkPinnedToolSelections = new Map();
    panel.bulkPinnedUsedSelections = new Map();
    panel.allowProtectedBulkItems = false;
    panel.getSettings = () => ({ debugLogging: false });
    for (const [key, overrides] of Object.entries(sections)) {
        const [slotIndex, semantic] = key.split(":");
        Object.assign(panel.getSectionFilterState("bulk", Number(slotIndex), semantic), overrides);
    }

    const plan = [];
    const sessionConsumedIds = new Set();
    for (let i = 0; i < quantity; i++) {
        const resolved = panel.resolveForBulkCraft(OUTPUT, new Set(), sessionConsumedIds);
        if (!resolved) {
            plan.push("stopped: no selection");
            break;
        }
        plan.push(fingerprint(resolved));
        for (const consumed of resolved.consumed) sessionConsumedIds.add(consumed.id);
        if (resolved.base) sessionConsumedIds.add(resolved.base.id);
    }
    return plan;
}

function fingerprint(selection) {
    return {
        requiredItemIds: selection.required.map(entry => entry.id),
        consumedItemIds: selection.consumed.map(entry => entry.id),
        baseItemId: selection.base?.id,
    };
}

const qualityDescending = { sort: ContainerSort.Quality, sortDirection: SortDirection.Descending };

// ── Tests ─────────────────────────────────────────────────────────────────────

test("bulk resolvers agree when the client sorts by quality and qualities are distinct (harness baseline)", () => {
    nonQualitySorter = () => 0;
    const player = createPlayer([
        item(11, LOG, { quality: 3 }),
        item(12, LOG, { quality: 2 }),
        item(13, LOG, { quality: 1 }),
        item(21, HAMMER),
    ]);
    globalThis.localPlayer = player;

    const server = serverPlan(player, 3);
    assert.deepEqual(server, [
        { requiredItemIds: [11, 21], consumedItemIds: [11], baseItemId: undefined },
        { requiredItemIds: [12, 21], consumedItemIds: [12], baseItemId: undefined },
        { requiredItemIds: [13, 21], consumedItemIds: [13], baseItemId: undefined },
    ]);
    assert.deepEqual(clientPlan(3, { "0:consumed": qualityDescending, "1:tool": qualityDescending }), server);
});

test("bulk resolvers agree when the client has typed a section filter", { todo: "AUDIT-101: the server ignores bulk section filter text" }, () => {
    nonQualitySorter = () => 0;
    const player = createPlayer([
        item(11, LOG, { name: "Fine Log" }),
        item(12, LOG, { name: "Rough Log" }),
        item(13, LOG, { name: "Rough Log" }),
        item(21, HAMMER, { name: "Hammer" }),
    ]);
    globalThis.localPlayer = player;

    assert.deepEqual(clientPlan(2, { "0:consumed": { ...qualityDescending, filterText: "rough" } }), serverPlan(player, 2));
});

test("bulk resolvers agree on equal-quality ties when inventory order differs from item ID order", { todo: "AUDIT-101: the client breaks ties by item ID; the server keeps inventory order" }, () => {
    nonQualitySorter = () => 0;
    const player = createPlayer([
        item(13, LOG),
        item(11, LOG),
        item(12, LOG),
        item(21, HAMMER),
    ]);
    globalThis.localPlayer = player;

    assert.deepEqual(clientPlan(3, { "0:consumed": qualityDescending }), serverPlan(player, 3));
});

test("bulk resolvers agree under the default Best for Crafting section sort", { todo: "AUDIT-101: the server sorts by quality only and ignores the client's section sort" }, () => {
    // Wayward's real BestForCrafting comparator is not available outside the game. Any
    // ordering that differs from quality-descending exposes the divergence, so this stands
    // in with "highest item ID first".
    nonQualitySorter = (a, b) => b.id - a.id;
    const player = createPlayer([
        item(11, LOG, { quality: 3 }),
        item(12, LOG, { quality: 2 }),
        item(13, LOG, { quality: 1 }),
        item(21, HAMMER),
    ]);
    globalThis.localPlayer = player;

    assert.deepEqual(clientPlan(3), serverPlan(player, 3));
});
