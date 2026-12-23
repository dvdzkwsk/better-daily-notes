import esbuild from "esbuild";

const watch = process.argv.includes("--watch");

const context = await esbuild.context({
  entryPoints: ["src/main.ts"],
  outfile: "main.js",
  bundle: true,
  // Obsidian provides these at runtime.
  external: ["obsidian", "electron"],
  format: "cjs",
  target: "es2022",
  sourcemap: watch ? "inline" : false,
  logLevel: "info",
});

if (watch) {
  await context.watch();
} else {
  await context.rebuild();
  await context.dispose();
}
