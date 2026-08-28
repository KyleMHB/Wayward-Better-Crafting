import { execFileSync } from "node:child_process";
import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const REPOSITORY = "https://github.com/WaywardGame/types.git";
const COMMIT = "257c6ea6cb41ace337394b58026b4a624e785a11";
const EXPECTED_VERSION = "2.15.5-beta";
const targetDir = path.join(process.cwd(), "mod-reference", "wayward-types-2.15.5");

function git(args, cwd = process.cwd()) {
    return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

async function isCurrentCheckout() {
    try {
        const head = git(["rev-parse", "HEAD"], targetDir);
        const packageJson = JSON.parse(await readFile(path.join(targetDir, "package.json"), "utf8"));
        return head === COMMIT && packageJson.version === EXPECTED_VERSION;
    } catch {
        return false;
    }
}

async function main() {
    if (await isCurrentCheckout()) {
        console.log(`Wayward types already prepared at ${COMMIT}.`);
        return;
    }

    await rm(targetDir, { recursive: true, force: true });
    git(["clone", "--filter=blob:none", "--no-checkout", REPOSITORY, targetDir]);
    git(["fetch", "--depth", "1", "origin", COMMIT], targetDir);
    git(["checkout", "--detach", COMMIT], targetDir);

    if (!(await isCurrentCheckout())) {
        throw new Error(`Wayward types checkout did not resolve to ${COMMIT} (${EXPECTED_VERSION}).`);
    }

    console.log(`Prepared Wayward types ${EXPECTED_VERSION} at ${COMMIT}.`);
}

main().catch(error => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
