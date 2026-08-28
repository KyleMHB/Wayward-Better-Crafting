import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { collectWhitelistedRuntimeFiles } from "./runtime-package.mjs";

async function listFiles(root, current = root) {
    const files = [];
    for (const entry of await readdir(current, { withFileTypes: true })) {
        const absolute = path.join(current, entry.name);
        if (entry.isDirectory()) files.push(...await listFiles(root, absolute));
        else if (entry.isFile()) files.push(path.relative(root, absolute).replaceAll("\\", "/"));
    }
    return files.sort();
}

async function main() {
    const root = process.cwd();
    const stagingDir = path.join(root, "dist", "package");
    const manifest = JSON.parse(await readFile(path.join(root, "mod.json"), "utf8"));
    const packageManifest = JSON.parse(await readFile(path.join(stagingDir, "mod.json"), "utf8"));
    const expected = (await collectWhitelistedRuntimeFiles(root, manifest.file))
        .map(file => file.replaceAll("\\", "/"))
        .sort();
    const actual = await listFiles(stagingDir);

    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        throw new Error(`Staged runtime files differ.\nExpected: ${expected.join(", ")}\nActual: ${actual.join(", ")}`);
    }
    if (packageManifest.version !== manifest.version || packageManifest.waywardVersion !== "2.15.5-beta") {
        throw new Error("Staged manifest version or Wayward compatibility does not match the release manifest.");
    }
    console.log(`Verified ${actual.length} staged runtime files for Better Crafting ${manifest.version}.`);
}

main().catch(error => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
