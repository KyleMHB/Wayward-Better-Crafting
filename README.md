# Better Crafting

Better Crafting is a Wayward mod for exact single-item crafting, bulk crafting, and controlled dismantling. It lets players choose the ingredients, tools, base items, required items, and dismantle targets used by each action.

Version 1.8.0 targets Wayward 2.15.5-beta only. Multiplayer requires Better Crafting 1.8.0 on the server and every client.

## Features

- Exact material, tool, base-item, and target selection.
- Smart auto-fill with filtering and Best for Crafting sorting.
- Bulk crafting with quantity controls, exclusions, and pinned reusable items.
- Controlled dismantling with explicit targets and required-item handling.
- Separate session-only `Allow protected items` options for bulk crafting and dismantling.
- Safe crafting and durability protections, including preserve-one-use behavior.
- Server-authoritative multiplayer validation bound to the exact approved action order.
- Visible status messages and input isolation while typing in filters.

## Installation

### Steam Workshop

1. Subscribe to [Better Crafting on Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3701391059).
2. Start Wayward and enable Better Crafting in the Mods menu.

### GitHub release

1. Download the versioned ZIP from the [GitHub releases page](https://github.com/kylosu/Wayward-Better-Crafting/releases).
2. Extract it to `Wayward/mods/Better Crafting`.
3. Confirm the folder contains `mod.json`, `betterCrafting.js`, `mod.png`, and the packaged runtime modules.
4. Enable the mod in Wayward.

Steam publication is handled separately from GitHub release packaging.

## Usage

Open Wayward's crafting menu and choose an item to craft or dismantle. Use Normal for an exact single craft, Bulk for repeated crafting, and Dismantle for controlled dismantling.

Protected items stay excluded from bulk crafting and dismantling by default. Each mode has its own `Allow protected items` option. These options last only until the dialog closes. Safe crafting also returns to its safe setting when the dialog closes.

By default, holding Shift bypasses Better Crafting and uses Wayward's normal crafting flow. Activation mode, activation hotkey, close hotkey, safe crafting, and diagnostic logging are available in the in-game mod settings.

## Multiplayer

Better Crafting 1.8.0 uses a strict operation protocol. The server approves an ordered list of exact item selections before inventory mutation and rejects altered, duplicated, reordered, expired, or mismatched actions.

The server and every client must run Better Crafting 1.8.0. The 1.7.x protocol is not supported.

## Building from source

Requirements:

- Node.js 22 or newer
- npm
- Git

From a clean clone:

```powershell
npm ci
npm run verify
npm run build
```

The build commands automatically acquire and verify WaywardGame/types commit `257c6ea6cb41ace337394b58026b4a624e785a11`, corresponding to Wayward 2.15.5-beta.

Useful commands:

- `npm run setup:types` prepares the pinned Wayward declarations.
- `npm run typecheck` checks TypeScript without emitting files.
- `npm test` runs the executable regression tests.
- `npm run build` rebuilds committed JavaScript and declarations.
- `node ./scripts/stage-runtime-package.mjs` prepares the runtime-only package.
- `npm run deploy` deploys to a configured local Wayward install.
- `npm run ci:local` runs the Validate workflow's steps on a clean clone of the last commit.

See [TESTING.md](TESTING.md) for the release acceptance matrix.

## Contributing

Issues, fixes, tests, and feature proposals are welcome. Keep changes focused, preserve server authority, and include validation appropriate to the affected behavior.

## Links

- [Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3701391059)
- [GitHub repository](https://github.com/kylosu/Wayward-Better-Crafting)
- [Useful Chests](https://steamcommunity.com/sharedfiles/filedetails/?id=3155748803)
- [Useful Backpacks and Wheelbarrows](https://steamcommunity.com/sharedfiles/filedetails/?id=3155572127)
- [Support Kyle on Ko-fi](https://ko-fi.com/I7L525WMJ6)

- [Useful Boats](https://steamcommunity.com/sharedfiles/filedetails/?id=3814519170)

- [Better Storage](https://steamcommunity.com/sharedfiles/filedetails/?id=3814545025)

## License

Copyright (C) 2026 Kyle MHB.

Better Crafting is licensed under the GNU General Public License version 3 only. See [LICENSE](LICENSE).

## Credits

Better Crafting is an original project by Kyle MHB. Thanks to Chiri and Drathy for advice and assistance.
