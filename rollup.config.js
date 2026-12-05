/* eslint-disable indent */
import commonjs from "@rollup/plugin-commonjs";
import resolve from "@rollup/plugin-node-resolve";
import typescript from "@rollup/plugin-typescript";
import external from "rollup-plugin-peer-deps-external";
import postcss from "rollup-plugin-postcss";

const external_deps = ["react", "react-dom", "react/jsx-runtime"];

const sharedPlugins = (extractCss) => [
    external(),
    postcss({
        modules: false,
        extract: extractCss ? "styles.css" : false,
        inject: false,
        minimize: true
    }),
    resolve({
        extensions: [".js", ".jsx", ".ts", ".tsx"],
        mainFields: ["module", "jsnext:main", "main"],
        browser: true,
        preferBuiltins: false
    }),
    commonjs({
        transformMixedEsModules: true,
        include: [/node_modules/],
        requireReturnsDefault: "auto"
    }),
    typescript({
        tsconfig: "./tsconfig.json",
        exclude: ["example/**/*", "src/**/__tests__/**", "src/**/*.test.ts", "src/**/*.test.tsx"],
        declaration: false
    })
];

const cjs_config = {
    input: "src/index.ts",
    output: {
        file: "dist/index.cjs",
        format: "cjs",
        sourcemap: true,
        exports: "named",
        interop: "compat"
    },
    external: external_deps,
    plugins: sharedPlugins(true)
};

const esm_config = {
    input: "src/index.ts",
    output: {
        file: "dist/index.esm.js",
        format: "esm",
        sourcemap: true,
        exports: "named"
    },
    external: external_deps,
    plugins: sharedPlugins(false)
};

export default [cjs_config, esm_config];
