import esbuild from "esbuild";
import { cpSync, mkdirSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const isWatch = process.argv.includes("--watch");

const entryPoints = [
  "src/background.ts",
  "src/popup.ts",
  "src/options.ts",
];

function copyStaticFiles() {
  const dist = resolve(__dirname, "dist");
  if (!existsSync(dist)) mkdirSync(dist, { recursive: true });

  cpSync(resolve(__dirname, "src/popup.html"), resolve(dist, "popup.html"));
  cpSync(resolve(__dirname, "src/popup.css"), resolve(dist, "popup.css"));
  cpSync(resolve(__dirname, "src/options.html"), resolve(dist, "options.html"));
  cpSync(resolve(__dirname, "src/options.css"), resolve(dist, "options.css"));
  cpSync(resolve(__dirname, "manifest.json"), resolve(dist, "manifest.json"));

  const iconsDir = resolve(dist, "icons");
  if (!existsSync(iconsDir)) mkdirSync(iconsDir, { recursive: true });
  cpSync(resolve(__dirname, "icons"), iconsDir, { recursive: true });
}

const buildOptions = {
  entryPoints,
  bundle: true,
  outdir: "dist",
  format: "esm",
  target: "chrome120",
  minify: !isWatch,
  sourcemap: isWatch,
};

if (isWatch) {
  const ctx = await esbuild.context(buildOptions);
  await ctx.watch();
  copyStaticFiles();
  console.log("Watching for changes...");
} else {
  await esbuild.build(buildOptions);
  copyStaticFiles();
  console.log("Build complete.");
}
