// Hand-in: copy game/ + screenshots/ to /output and write dossier.json.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
mkdirSync("/output", { recursive: true });
cpSync(new URL("./game", import.meta.url), "/output/game", { recursive: true });
cpSync(new URL("./screenshots", import.meta.url), "/output/screenshots", { recursive: true });
writeFileSync("/output/dossier.json", JSON.stringify({
  title: "Hammer & House — Curling",
  summary: "Complete offline curling championship: 4/8-end formats, 8 stones a side, three rival difficulties, draw/guard/freeze/takeout shot calls, hog-line and free-guard rules, sweeping, scorecard table.",
  controls: "Menu arrows + ENTER; 1-4 shot call, mouse aim, wheel power, A/D curl, SPACE throw and sweep, M mute.",
}, null, 2));
console.log("entry written to /output");
