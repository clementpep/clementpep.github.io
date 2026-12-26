/** Build a single-file local portfolio for offline review, separate from dist. */
import { build } from "vite";
import { readFile, writeFile } from "node:fs/promises";

const out = process.argv[2];
if (!out) throw Error("Provide an unused path for the HTML portfolio.");
const result = await build({
  configFile: false,
  build: {
    target: "es2022",
    write: false,
    cssCodeSplit: false,
    lib: { entry: "src/main.ts", formats: ["iife"], name: "Portfolio" },
  },
});
const files = [result].flat().flatMap((bundle) => bundle.output);
const js = files.find((f) => f.type === "chunk");
const css = files.find(
  (f) => f.type === "asset" && f.fileName.endsWith(".css"),
);
if (!js || !css || files.length !== 2)
  throw Error("Expected only the script and the stylesheet.");
let html = await readFile("index.html", "utf8");
const entry = '<script type="module" src="/src/main.ts"></script>';
if (!html.includes(entry))
  throw Error("Run npm run prerender before bundling.");
const licenses = await Promise.all(
  [
    "three",
    "@fontsource-variable/raleway",
    "@fontsource/cormorant-garamond",
  ].map((path) => readFile("node_modules/" + path + "/LICENSE", "utf8")),
);
const references = new Set(
  Array.from(
    html.matchAll(/(?:src|href)="(\/(?:(?:logos|screens|studies)\/[^"]+|favicon.svg))"/g),
    (m) => m[1],
  ),
);
for (const path of references) {
  if (!/^\/(?:(?:logos|screens|studies)\/)?[\w.-]+\.(?:png|svg)$/.test(path)) throw Error(path);
  const bytes = await readFile("public" + path);
  const mime = path.endsWith(".svg") ? "image/svg+xml" : "image/png";
  html = html.replaceAll(
    '"' + path + '"',
    '"data:' + mime + ";base64," + bytes.toString("base64") + '"',
  );
}
const notice = licenses.join("\n\n").replaceAll("--", "–");
html = html
  .replace("</head>", () => "<style>" + css.source + "</style></head>")
  .replace(
    entry,
    () =>
      "<!--\n" +
      notice +
      "\n-->\n<script>" +
      js.code.replace(/<\/script/gi, "<\\/script") +
      "</script>",
  );
await writeFile(out, html, { flag: "wx" });
