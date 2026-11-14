// Drives a running Wayward instance through the Chrome DevTools Protocol for in-game checks and screenshots.
// Wayward is an Electron app, so starting it with --remote-debugging-port exposes its page to this script.
// Nothing here changes game settings; the port only exists for the instance started by `launch`.
//
// Usage: node scripts/wayward-cdp.mjs <command> [args]
//   launch                          start Wayward with the debugging port and wait until it answers
//   eval "<js expression>"          evaluate in the game page (promises are awaited), print JSON
//   evalfile <file.js>              same, with the expression read from a file
//   shot [name] [selector]          screenshot to .test-tmp/screenshots/<name>.png, optionally clipped to a selector
//   click <x> <y>                   left click at CSS pixel coordinates
//   drag <x1> <y1> <x2> <y2>        press, move in steps and release
//   key <key> [code]                key press, e.g. `key c KeyC` or `key Escape`
//   viewport <width> <height>       emulate a viewport size and fire resize; `viewport clear` restores it
//
// Environment: CDP_PORT (default 9222); WAYWARD_DIR overrides the game folder, which otherwise is the
// parent of the `mods` folder named by config.toml's deploy target.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const port = process.env.CDP_PORT ?? "9222";
const rootDir = process.cwd();
const screenshotDir = path.join(rootDir, ".test-tmp", "screenshots");

function resolveGameDir() {
    if (process.env.WAYWARD_DIR) return process.env.WAYWARD_DIR;
    const config = readFileSync(path.join(rootDir, "config.toml"), "utf8");
    const target = /^\s*target\s*=\s*"([^"]+)"/m.exec(config)?.[1];
    if (!target) throw new Error("Set WAYWARD_DIR or a deploy target in config.toml.");
    return path.resolve(target, "..", "..");
}

async function isUp() {
    try {
        return (await fetch(`http://127.0.0.1:${port}/json/version`)).ok;
    } catch {
        return false;
    }
}

async function launch() {
    if (await isUp()) {
        console.log(`Wayward already answers on port ${port}`);
        return;
    }
    const gameDir = resolveGameDir();
    spawn(path.join(gameDir, "wayward.exe"), [`--remote-debugging-port=${port}`], { cwd: gameDir, detached: true, stdio: "ignore" }).unref();
    for (let attempt = 0; attempt < 60; attempt++) {
        if (await isUp()) {
            console.log(`Wayward started with DevTools on port ${port}`);
            return;
        }
        await new Promise(resolve => setTimeout(resolve, 2000));
    }
    throw new Error("Wayward did not open the debugging port within 2 minutes. Is another instance already running without it?");
}

async function connect() {
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const page = targets.find(target => target.type === "page");
    if (!page) throw new Error("No Wayward page target found");

    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
    let nextId = 1;
    const pending = new Map();
    ws.onmessage = event => {
        const message = JSON.parse(event.data);
        const waiter = pending.get(message.id);
        if (!waiter) return;
        pending.delete(message.id);
        message.error ? waiter.reject(new Error(JSON.stringify(message.error))) : waiter.resolve(message.result);
    };
    const send = (method, params = {}) => new Promise((resolve, reject) => {
        const id = nextId++;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
    });
    const evaluate = async expression => {
        const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
        if (result.exceptionDetails) {
            throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
        }
        return result.result.value;
    };
    return { send, evaluate, close: () => ws.close() };
}

const virtualKeyCodes = { Escape: 27, Enter: 13, Tab: 9, Shift: 16, Control: 17 };

async function run(command, args) {
    if (command === "launch") return launch();

    const cdp = await connect();
    try {
        switch (command) {
            case "eval":
                console.log(JSON.stringify(await cdp.evaluate(args[0]), null, 2));
                break;
            case "evalfile":
                console.log(JSON.stringify(await cdp.evaluate(readFileSync(args[0], "utf8")), null, 2));
                break;
            case "shot": {
                const [name = `shot-${Date.now()}`, selector] = args;
                const params = { format: "png" };
                if (selector) {
                    const box = await cdp.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect(); return r && { x: r.x, y: r.y, width: r.width, height: r.height }; })()`);
                    if (!box) throw new Error(`Selector not found: ${selector}`);
                    params.clip = { ...box, scale: 1 };
                }
                const { data } = await cdp.send("Page.captureScreenshot", params);
                mkdirSync(screenshotDir, { recursive: true });
                const file = path.join(screenshotDir, `${name}.png`);
                writeFileSync(file, Buffer.from(data, "base64"));
                console.log(file);
                break;
            }
            case "click": {
                const [x, y] = args.map(Number);
                await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
                await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
                await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
                break;
            }
            case "drag": {
                const [x1, y1, x2, y2] = args.map(Number);
                await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x1, y: y1 });
                await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: x1, y: y1, button: "left", buttons: 1, clickCount: 1 });
                for (let step = 1; step <= 10; step++) {
                    const x = x1 + (x2 - x1) * step / 10;
                    const y = y1 + (y2 - y1) * step / 10;
                    await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "left", buttons: 1 });
                    await new Promise(resolve => setTimeout(resolve, 30));
                }
                await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: x2, y: y2, button: "left", buttons: 0, clickCount: 1 });
                break;
            }
            case "key": {
                const [key, code = key] = args;
                const windowsVirtualKeyCode = virtualKeyCodes[key] ?? (key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0);
                await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key, code, windowsVirtualKeyCode, text: key.length === 1 ? key : undefined });
                await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode });
                break;
            }
            case "viewport": {
                // Shrinking the viewport moves and resizes every open dialog, vanilla ones included; restore
                // with `viewport clear` and reset any dialog layout the test changed.
                if (args[0] === "clear") await cdp.send("Emulation.clearDeviceMetricsOverride");
                else await cdp.send("Emulation.setDeviceMetricsOverride", { width: Number(args[0]), height: Number(args[1]), deviceScaleFactor: 0, mobile: false });
                console.log(await cdp.evaluate("new Promise(r => { window.dispatchEvent(new Event('resize')); setTimeout(() => r([innerWidth, innerHeight]), 800); })"));
                break;
            }
            default:
                throw new Error(`Unknown command: ${command}. See the usage comment at the top of scripts/wayward-cdp.mjs.`);
        }
    } finally {
        cdp.close();
    }
}

await run(process.argv[2], process.argv.slice(3));
