import babel from "@babel/core";
import path from "path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const srcRoot = path.join(root, "src") + path.sep;

function shouldInstrument(id) {
    const filename = id.split("?")[0];
    if (!filename.startsWith(srcRoot)) return false;
    if (filename.includes(`${path.sep}__tests__${path.sep}`)) return false;
    if (filename === path.join(root, "src", "index.ts")) return false;
    return /\.[cm]?[tj]sx?$/.test(filename);
}

/** Instrument original TypeScript before Vite strips types, so coverage maps to src lines. */
export function istanbulOriginalSource() {
    return {
        name: "istanbul-original-source",
        enforce: "pre",
        transform(code, id) {
            if (process.env.COVERAGE !== "1" || !shouldInstrument(id)) return null;
            const filename = id.split("?")[0];
            const result = babel.transformSync(code, {
                filename,
                cwd: root,
                babelrc: false,
                configFile: false,
                parserOpts: {
                    plugins: ["typescript", "jsx"],
                },
                plugins: [[
                    "babel-plugin-istanbul",
                    {
                        cwd: root,
                        coverageGlobalScope: "globalThis",
                        coverageGlobalScopeFunc: false,
                    },
                ]],
                sourceMaps: true,
            });
            if (!result?.code) return null;
            return { code: result.code, map: result.map };
        },
    };
}
