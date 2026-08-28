[h1]Description[/h1]
[b]Better Crafting 1.8.0[/b] gives you direct control over Wayward crafting and dismantling. Choose the exact ingredients, tools, base items, required items, and dismantle targets you want to use, or prepare larger batches with built-in safety controls.

[h1]Features[/h1]
[list]
[*][b]Exact crafting:[/b] Choose every consumed ingredient, base item, tool, and reusable requirement for a single craft.
[*][b]Bulk crafting:[/b] Set a quantity, exclude materials, and pin tools or reusable items for the batch.
[*][b]Controlled dismantling:[/b] Select the exact targets and required item used for dismantling.
[*][b]Smart item lists:[/b] Search by name and sort by Best for Crafting, quality, weight, durability, decay, worth, and more.
[*][b]Protected-item controls:[/b] Protected items are excluded from bulk crafting and dismantling unless you explicitly allow them for that dialog session.
[*][b]Tool safeguards:[/b] Preserve the final use of tools and dismantling requirements when protection is enabled.
[*][b]Safe batch controls:[/b] Stop for low stamina, movement, damage, missing materials, broken tools, closing the dialog, or pressing Stop.
[*][b]Multiplayer validation:[/b] The server checks each approved craft or dismantle action against the exact selected items and action order.
[*][b]Focused filters:[/b] Typing in a search field does not trigger Wayward movement or action controls.
[/list]

[h1]How to Use[/h1]
Open Wayward's normal crafting menu and select something to craft or dismantle. Better Crafting opens automatically.

[list]
[*]Use [b]Normal[/b] for one exact craft.
[*]Use [b]Bulk[/b] to choose a quantity, exclusions, and reusable items.
[*]Use [b]Dismantle[/b] to choose targets and any required item.
[*]Use the [b]Safe[/b] control in the dialog to enforce stamina and interruption safeguards. It returns to safe whenever the dialog closes.
[*]Enable [b]Allow protected items[/b] only when you intentionally want protected inventory to be eligible. Bulk crafting and dismantling have separate options, and both reset when the dialog closes.
[/list]

By default, holding [b]Shift[/b] bypasses Better Crafting and uses Wayward's normal crafting flow.

[h1]What's New in 1.8.0[/h1]
[list]
[*]Updated for Wayward 2.15.5-beta.
[*]Added separate, session-only protected-item options for bulk crafting and dismantling, with an on-screen warning while enabled.
[*]Hardened multiplayer so the server approves the complete ordered action sequence and rejects changed, duplicated, reordered, mismatched, or expired actions.
[*]Improved Stop, disconnect, player replacement, dialog close, and mod unload cleanup.
[*]Fixed filter typing reaching game controls.
[*]Fixed overlapping status messages so each remains visible for its intended lifetime.
[/list]

[h1]Settings and Configuration[/h1]
Open Better Crafting's entry in Wayward's Mods settings to configure:

[list]
[*][b]Activation mode:[/b] Choose whether the activation hotkey bypasses Better Crafting or opens it.
[*][b]Activation hotkey:[/b] Choose Shift, Control, or Alt.
[*][b]Close UI hotkey:[/b] Choose the key that closes the Better Crafting dialog.
[*][b]Diagnostics:[/b] Enable detailed crafting logs and bulk-calculation metrics for troubleshooting.
[/list]

The Safe and Allow protected items controls are inside the crafting dialog and are not persistent mod settings.

[h1]Compatibility, Load Order, Multiplayer, and Save Safety[/h1]
[list]
[*][b]Game version:[/b] Wayward 2.15.5-beta only.
[*][b]Multiplayer:[/b] Better Crafting 1.8.0 must be installed on the server and every client. The 1.7.x multiplayer protocol is not supported.
[*][b]Save safety:[/b] The mod is marked unloadable and does not add persistent save data for its protected-item controls.
[*][b]Compatibility:[/b] Mods that replace Wayward's crafting prompt or the same crafting and dismantling action hooks may conflict and should be tested separately.
[/list]

[h1]Credits[/h1]
Better Crafting is an original project by Kyle MHB.

Thanks to Chiri and Drathy for advice and assistance.

[h1]License and Forking Policy[/h1]
Copyright (C) 2026 Kyle MHB.

Better Crafting is licensed under the GNU General Public License version 3 only. Commercial use is allowed. Distributed modified versions must remain under GPLv3 and make corresponding source available as required by the license.

If your fork primarily consists of bug fixes or feature additions that align with the core vision of this mod, I reserve the right to request that your changes be submitted as a Pull Request to my existing codebase rather than being published as a completely separate standalone release.

This is a project request, not an additional GPLv3 restriction.

[h1]Links[/h1]
Support me on Ko-fi.

[url=https://ko-fi.com/I7L525WMJ6][img]https://img.shields.io/badge/Support_me_on_Ko--fi-72a4f2?style=for-the-badge&logo=kofi&logoColor=white[/img][/url]
[url=https://github.com/KyleMHB/Wayward-Better-Crafting][img]https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white[/img][/url]

[list]
[*][url=https://steamcommunity.com/sharedfiles/filedetails/?id=3701391059]Better Crafting on Steam Workshop[/url]
[*][url=https://steamcommunity.com/sharedfiles/filedetails/?id=3155748803]Useful Chests[/url]
[*][url=https://steamcommunity.com/sharedfiles/filedetails/?id=3155572127]Useful Backpacks and Wheelbarrows[/url]
[/list]
