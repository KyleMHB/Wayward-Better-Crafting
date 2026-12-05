// Replays the Validate workflow locally against a clean clone of the committed HEAD,
// so a push can be checked before GitHub runs it.
//
// Usage: node ./scripts/ci-local.mjs [--shell pwsh|bash] [--node <node.exe or its folder>] [--keep]
//
// Steps run the way GitHub runs them: in a fresh clone (uncommitted and untracked files are
// not included), with CI=true, in the job's default shell for this OS (pwsh on Windows, bash
// elsewhere). `uses:` steps are not executed; setup-node's version is compared with the Node
// that will run the steps.

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workflowPath = path.join(repoRoot, ".github", "workflows", "validate.yml");

/**
 * Reads the steps of a workflow's single job. Supports the subset of YAML the repository's
 * workflows use: `- name:` step items with `uses:`, `run:` (single line or `|` block),
 * `shell:`, `if:`, and one-level `with:`/`env:` maps.
 */
export function parseWorkflowSteps(source) {
    const lines = source.replace(/\r\n/g, "\n").split("\n");
    const stepsIndex = lines.findIndex(line => /^\s+steps:\s*$/.test(line));
    if (stepsIndex < 0) throw new Error("The workflow has no steps.");

    const steps = [];
    let step;
    let stepIndent = -1;
    for (let i = stepsIndex + 1; i < lines.length; i++) {
        const line = lines[i];
        if (line.trim() === "" || line.trim().startsWith("#")) continue;
        const indent = line.length - line.trimStart().length;

        const item = /^(\s*)- (\w[\w-]*):\s*(.*)$/.exec(line);
        if (item && (stepIndent < 0 || indent === stepIndent)) {
            stepIndent = indent;
            step = {};
            steps.push(step);
            i = readKey(lines, i, item[2], item[3], indent + 2, step);
            continue;
        }
        if (stepIndent >= 0 && indent <= stepIndent) break;

        const key = /^\s*(\w[\w-]*):\s*(.*)$/.exec(line);
        if (!key || !step) throw new Error(`Unsupported workflow line ${i + 1}: ${line.trim()}`);
        i = readKey(lines, i, key[1], key[2], indent, step);
    }
    return steps;
}

function readKey(lines, index, key, rawValue, keyIndent, step) {
    const value = rawValue.trim();
    if (value === "|") {
        const block = [];
        let blockIndent = -1;
        let i = index + 1;
        for (; i < lines.length; i++) {
            const line = lines[i];
            const indent = line.length - line.trimStart().length;
            if (line.trim() !== "" && indent <= keyIndent) break;
            if (blockIndent < 0 && line.trim() !== "") blockIndent = indent;
            block.push(line.slice(Math.max(blockIndent, 0)));
        }
        step[key] = `${block.join("\n").trimEnd()}\n`;
        return i - 1;
    }
    if (value === "") {
        const map = {};
        let i = index + 1;
        for (; i < lines.length; i++) {
            const line = lines[i];
            if (line.trim() === "") continue;
            const indent = line.length - line.trimStart().length;
            if (indent <= keyIndent) break;
            const entry = /^\s*(\w[\w-]*):\s*(.*)$/.exec(line);
            if (!entry) throw new Error(`Unsupported workflow line ${i + 1}: ${line.trim()}`);
            map[entry[1]] = unquote(entry[2].trim());
        }
        step[key] = map;
        return i - 1;
    }
    step[key] = unquote(value);
    return index;
}

function unquote(value) {
    return /^(["']).*\1$/.test(value) ? value.slice(1, -1) : value;
}

/** Wraps a step script the way GitHub's default shells do and returns the command to run it. */
export function buildShellCommand(shell, scriptFile) {
    if (shell === "bash") {
        return { command: "bash", args: ["--noprofile", "--norc", "-eo", "pipefail", scriptFile] };
    }
    return { command: resolvePowerShell(), args: ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", scriptFile] };
}

function resolvePowerShell() {
    const probe = spawnSync("pwsh", ["-NoProfile", "-Command", "exit 0"], { stdio: "ignore", shell: false });
    return probe.status === 0 ? "pwsh" : "powershell";
}

function wrapScript(shell, script) {
    if (shell === "bash") return script;
    // Mirrors GitHub's pwsh wrapper: stop on errors and return the last native exit code.
    return `$ErrorActionPreference = 'stop'\n${script}\nif ((Test-Path -LiteralPath variable:\\LASTEXITCODE)) { exit $LASTEXITCODE }\n`;
}

function git(args, cwd) {
    const result = spawnSync("git", args, { cwd, encoding: "utf8", shell: false });
    if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${result.stderr.trim()}`);
    return result.stdout.trim();
}

function parseArgs(argv) {
    const options = { shell: process.platform === "win32" ? "pwsh" : "bash", node: undefined, keep: false };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === "--keep") options.keep = true;
        else if (arg === "--shell") options.shell = argv[++i];
        else if (arg === "--node") options.node = argv[++i];
        else throw new Error(`Unknown option ${arg}.`);
    }
    if (options.shell !== "pwsh" && options.shell !== "bash") throw new Error("--shell must be pwsh or bash.");
    return options;
}

function resolveNodeDir(nodeOption) {
    if (!nodeOption) return undefined;
    const resolved = path.resolve(nodeOption);
    if (!existsSync(resolved)) throw new Error(`--node path not found: ${resolved}`);
    return statSync(resolved).isDirectory() ? resolved : path.dirname(resolved);
}

function main() {
    const options = parseArgs(process.argv.slice(2));
    const steps = parseWorkflowSteps(readFileSync(workflowPath, "utf8"));

    for (const step of steps) {
        if (step.if !== undefined || /\$\{\{/.test(step.run ?? "")) {
            throw new Error(`Step "${step.name}" uses workflow expressions, which this harness does not evaluate.`);
        }
    }

    const head = git(["rev-parse", "HEAD"], repoRoot);
    const dirty = git(["status", "--porcelain", "--untracked-files=no"], repoRoot);
    const nodeDir = resolveNodeDir(options.node);
    const env = { ...process.env, CI: "true" };
    if (nodeDir) env.PATH = `${nodeDir}${path.delimiter}${env.PATH ?? env.Path ?? ""}`;
    if (process.platform === "win32") delete env.Path;

    const localNode = spawnSync("node", ["--version"], { env, encoding: "utf8", shell: false }).stdout?.trim() ?? "unknown";
    const workflowNode = steps.find(step => step.uses?.startsWith("actions/setup-node"))?.with?.["node-version"];
    const nodeMatches = workflowNode === undefined || localNode.replace(/^v/, "").split(".")[0] === String(workflowNode).split(".")[0];

    console.log(`Workflow: ${path.relative(repoRoot, workflowPath)}`);
    console.log(`Commit:   ${head.slice(0, 7)}${dirty ? " (uncommitted changes to tracked files are NOT included)" : ""}`);
    console.log(`Shell:    ${options.shell} (CI uses pwsh on windows-latest, bash on ubuntu-latest)`);
    console.log(`Node:     ${localNode} (workflow sets up ${workflowNode ?? "default"})${nodeMatches ? "" : "  << MISMATCH: results may differ from CI; pass --node"}`);

    const workDir = mkdtempSync(path.join(os.tmpdir(), "better-crafting-ci-"));
    const scriptDir = mkdtempSync(path.join(os.tmpdir(), "better-crafting-ci-scripts-"));
    const results = [];
    try {
        git(["clone", "--quiet", "--no-local", repoRoot, workDir], repoRoot);
        git(["checkout", "--quiet", "--detach", head], workDir);
        console.log(`Clone:    ${workDir}\n`);

        for (const [index, step] of steps.entries()) {
            const name = step.name ?? step.uses ?? step.run;
            if (step.run === undefined) {
                console.log(`- ${name}: skipped (uses ${step.uses})`);
                results.push({ name, status: "skipped" });
                continue;
            }

            const shell = step.shell ?? options.shell;
            const scriptFile = path.join(scriptDir, `step-${index}.${shell === "bash" ? "sh" : "ps1"}`);
            writeFileSync(scriptFile, wrapScript(shell, step.run));
            const { command, args } = buildShellCommand(shell, scriptFile);

            console.log(`\n=== ${name} (${shell}): ${step.run.trim()}`);
            const started = Date.now();
            const result = spawnSync(command, args, { cwd: workDir, env: { ...env, ...step.env }, stdio: "inherit", shell: false });
            const seconds = ((Date.now() - started) / 1000).toFixed(1);
            const passed = result.status === 0;
            results.push({ name, status: passed ? "passed" : `FAILED (exit ${result.status ?? result.error?.message})`, seconds });
            if (!passed) break;
        }
    } finally {
        if (!options.keep) {
            rmSync(workDir, { recursive: true, force: true, maxRetries: 3 });
        }
        rmSync(scriptDir, { recursive: true, force: true, maxRetries: 3 });
    }

    console.log("\nSummary");
    for (const result of results) {
        console.log(`  ${result.status.padEnd(18)} ${result.name}${result.seconds ? ` (${result.seconds}s)` : ""}`);
    }
    const skippedRuns = steps.filter(step => step.run !== undefined).length - results.filter(result => result.status !== "skipped").length;
    if (skippedRuns > 0) console.log(`  not run            ${skippedRuns} later step(s)`);
    if (options.keep) console.log(`Clone kept at ${workDir}`);

    const failed = results.some(result => result.status.startsWith("FAILED"));
    console.log(failed ? "\nResult: FAIL" : `\nResult: PASS${nodeMatches ? "" : " (on a different Node major than CI)"}`);
    process.exitCode = failed ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    try {
        main();
    } catch (error) {
        console.error(error instanceof Error ? error.message : error);
        process.exitCode = 1;
    }
}
