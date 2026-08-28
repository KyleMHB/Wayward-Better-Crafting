import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

export function loadTypeScriptModule(url) {
    const filename = fileURLToPath(url);
    const source = readFileSync(filename, "utf8");
    const output = ts.transpileModule(source, {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
        },
        fileName: filename,
    }).outputText;
    const module = { exports: {} };
    const require = createRequire(url);
    new Function("exports", "require", "module", "__filename", "__dirname", output)(
        module.exports,
        require,
        module,
        filename,
        dirname(filename),
    );
    return module.exports;
}
