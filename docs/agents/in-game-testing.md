# In-game testing

`scripts/wayward-cdp.mjs` drives a running Wayward through the Chrome DevTools Protocol, so an agent can check UI behaviour and take screenshots. Its header comment lists the commands. Screenshots go to `.test-tmp/screenshots/`, which Git ignores.

## Running a check

1. Run `npm run deploy`. Wayward loads mod code only at startup, so restart the game after every deploy.
2. Run `node scripts/wayward-cdp.mjs launch`. It starts Wayward with `--remote-debugging-port=9222` and waits until the port answers. A Wayward instance that was started from Steam has no port: quit it first.
3. Load a game. The menus are ordinary DOM, so use `click` or `eval`. Then drive the check and read screenshots back.
4. To restart, run `eval "window.close()"`. The game saves before it closes, and the log shows `Saving game Quit`.

Logs are written to `<Wayward>/logs/wayward*.log`; the newest file belongs to the current run.

## Game facts (Wayward 2.15.5-beta)

- **Finding a dialog.** Find a new-UI dialog with `document.querySelector('[data-dialog-wrapper-id=<DialogName>]')`. Its `.component` is the `Dialog` instance. `edges` holds the Top (0), Right (1), Bottom (2) and Left (3) positions in screen percent. `resetSizeAndPosition()` restores the description's default.
- **Saved positions.** Saved edges live in `saveDataGlobal.ui["Ui:Game:Dialog<id>"]`, keyed by the numeric id. Mod dialog ids are reallocated when a save loads, and `saveDataGlobal.utilitiesEnumsAllocated` shows the current allocation. A reused id can inherit another mod's saved position.
- **Vanilla Crafting window.** It is an old jQuery UI dialog (`#crafting`), not a new-UI `Dialog`. Its saved box is in `saveDataGlobal.savedDialogInfo["crafting-tabs"]`. To restore it, use `jQuery("#crafting").dialog("option", { width, height })` and then set `left` and `top` on `dialog("widget")`.
- **The `c` key.** Vanilla binds `c` to toggle the Crafting window, and `c` is also Better Crafting's default close hotkey, so one key press does both.
- **Tiny viewports.** A `viewport` size smaller than a dialog's minimum resolution pushes every open dialog past the screen edges, vanilla ones included. Note the layout before a viewport test, then restore it with `viewport clear`, `resetSizeAndPosition()` or the old dialog's own API.
- **Background dimming.** Inactive dialogs are see-through. Click a dialog first if a screenshot needs its body opaque.
