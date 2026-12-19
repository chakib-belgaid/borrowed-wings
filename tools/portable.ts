import { build } from "vite";
import { readFile, mkdir, writeFile } from "node:fs/promises";

// Bundle the production entry, art, stylesheet and license in one file.
// No fetches, external modules or localhost required when opened via file://.
const result = await build({
  configFile: false,
  base: "./",
  build: {
    write: false,
    assetsInlineLimit: 10000000,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
if (Array.isArray(result) || !("output" in result)) throw new Error("Expected a single application");
const js = result.output.find((x) => x.type === "chunk" && x.isEntry);
const css = result.output.find((x) => x.fileName.endsWith(".css"));
if (js?.type !== "chunk" || css?.type !== "asset") throw new Error("Missing browser entry or CSS");
const license = await readFile("node_modules/three/LICENSE", "utf8");
const html = (await readFile("index.html", "utf8"))
  .replace("</head>", () => `<style>${css.source}</style></head>`)
  .replace(
    '<script type="module" src="/src/main.ts"></script>',
    () =>
      `<!-- Three.js\n${license}\n--><script type="module">${js.code.replace(/<\/script/gi, "<\\/script")}</script>`,
  );
if (!html.includes("data:image/png;base64,") || html.includes('src="/src/'))
  throw new Error("Expected inlined assets");
await mkdir("dist", { recursive: true });
await writeFile("dist/Borrowed-Wings.html", html);
