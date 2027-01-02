// Bundle the ES modules into one inline script so game/index.html plays
// straight from file:// with no server and no network (module CORS would
// otherwise block it). Source stays modular for reading and tests.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const order = ["config", "physics", "ai", "audio", "render", "main"];
let bundle = "";
for (const name of order) {
  let src = readFileSync(`${root}/game/src/${name}.js`, "utf8");
  src = src.replace(/^import[\s\S]*?;\n/gm, "").replace(/^export /gm, "");
  bundle += `\n// ===== src/${name}.js =====\n${src}`;
}
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Hammer &amp; House — Curling</title>
<style>
  html,body{margin:0;height:100%;background:#060b12;display:grid;place-items:center}
  canvas{width:min(100vw,177.78vh);height:auto;display:block}
</style>
</head>
<body>
<canvas id="game" width="1280" height="720"></canvas>
<script>
"use strict";${bundle}
</script>
</body>
</html>
`;
writeFileSync(`${root}/game/index.html`, html);
console.log("built game/index.html", html.length, "bytes");
