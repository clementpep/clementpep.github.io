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
const entry = '<script type="module" src="/src/main.ts"></script>';
const english = await readFile("index.html", "utf8");
if (!english.includes(entry))
  throw Error("Run npm run prerender before bundling.");
// Keep one WebGL context. Only the alternate reader content is inert.
const templates = await Promise.all(
  ["es", "fr"].map(async (lang) => {
    const page = await readFile(lang + "/index.html", "utf8");
    const body = page.match(/<body>([\s\S]*?)<\/body>/)?.[1];
    if (!body?.includes(entry)) throw Error("Missing " + lang + " reader");
    return `<template data-translation="${lang}">${body.replace(entry, "").trim()}</template>`;
  }),
);
const sounds = await Promise.all(
  ["ambre", "matter"].map(async (name) => {
    const bytes = await readFile("public/audio/" + name + ".mp3");
    return `<script type="audio/mpeg" id="audio-${name}">${bytes.toString("base64")}</script>`;
  }),
);
let html = english.replace(
  entry,
  () => [...templates, ...sounds].join("\n") + entry,
);
const licenses = await Promise.all(
  [
    "three",
    "@fontsource-variable/raleway",
    "@fontsource/cormorant-garamond",
  ].map((path) => readFile("node_modules/" + path + "/LICENSE", "utf8")),
);
const references =
  /(?:src|href)="(\/(?:(?:logos|profile|badges|events|studies)\/[^"]+|favicon\.svg))"/g;
const images = new Map();
for (const [, path] of html.matchAll(references)) {
  if (images.has(path)) continue;
  if (
    !/^\/(?:favicon\.svg|(?:logos|profile|badges|events|studies(?:\/(?:es|fr))?)\/[\w.-]+\.(?:png|jpe?g|svg))$/.test(
      path,
    )
  )
    throw Error(path);
  const bytes = await readFile("public" + path);
  const mime = path.endsWith(".svg")
    ? "svg+xml"
    : path.endsWith(".png")
      ? "png"
      : "jpeg";
  images.set(
    path,
    "data:image/" + mime + ";base64," + bytes.toString("base64"),
  );
}
html = html.replace(references, (attr, path) =>
  attr.replace(path, images.get(path)),
);
if (/<img\b[^>]*\bsrc="(?!data:image\/)/i.test(html))
  throw Error("An image still needs an external resource.");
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
