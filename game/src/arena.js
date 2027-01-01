// The arena around the game: night crowd tiers, floodlights, boards, ice.
// V3: a televised night final — dark stands, lit sheet, painted ice identity.
import { HACK, HOUSE, SHEET, VIEW } from "./config.js";
import { ellipse, label, line, roundRect } from "./drawing.js";

export function drawBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, "#050d18");
  grad.addColorStop(0.45, "#0a1a2c");
  grad.addColorStop(1, "#03080f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawFloodlightRig(ctx, 150, -1);
  drawFloodlightRig(ctx, 1130, 1);
  drawCrowdTier(ctx, 100, 1);
  drawCrowdTier(ctx, 628, -1);
  sideBanner(ctx, 8, "#c8102e", "CURLING");
  sideBanner(ctx, VIEW.width - 44, "#e8a00c", "HAMMER & HOUSE");
}

// Lamp bank on a truss with a visible cone washing the sheet.
function drawFloodlightRig(ctx, x, dir) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const cone = ctx.createLinearGradient(x, 0, x + dir * -260, 470);
  cone.addColorStop(0, "rgba(255,244,205,.30)");
  cone.addColorStop(1, "rgba(255,244,205,0)");
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(x - 46, 6);
  ctx.lineTo(x + 46, 6);
  ctx.lineTo(x + dir * -430, 500);
  ctx.lineTo(x + dir * 60, 500);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#101c28";
  ctx.fillRect(x - 52, 0, 104, 26);
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 5; i++) {
      const lx = x - 38 + i * 19, ly = 7 + r * 11;
      const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 13);
      glow.addColorStop(0, "rgba(255,252,230,1)");
      glow.addColorStop(0.35, "rgba(255,240,190,.85)");
      glow.addColorStop(1, "rgba(255,240,190,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 13, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Layered stands: varied clothing, skin tones, a few raised arms/flags.
function drawCrowdTier(ctx, y, dir) {
  const clothes = ["#c8102e", "#e8a00c", "#2b6cb0", "#e8e4da", "#3d9970",
    "#7a4a9e", "#d96c2c", "#46617c", "#b03a5b", "#5b8a72"];
  const skins = ["#f2c49b", "#d99e6a", "#a96b3f", "#f7d7b5", "#7c4a26"];
  ctx.fillStyle = "rgba(6,16,28,.85)";
  ctx.fillRect(52, dir > 0 ? y - 14 : y - 2, 1176, 16);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 72; i++) {
      const x = 62 + i * 16.3 + (row % 2) * 8;
      const yy = y + dir * row * 6.5 + (((i * 29 + row * 17) % 5) - 2) * 0.5;
      const c = clothes[(i * 7 + row * 3) % clothes.length];
      ctx.fillStyle = c;
      ctx.fillRect(x - 5.5, yy + dir * 3, 11, 7);
      ctx.fillStyle = skins[(i * 11 + row * 5) % skins.length];
      ctx.beginPath();
      ctx.arc(x, yy, 4.4, 0, Math.PI * 2);
      ctx.fill();
      if ((i * 13 + row) % 23 === 0) { // raised arm with a scarf
        line(ctx, x + 4, yy + dir * 4, x + 9, yy - dir * 8, c, 3);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(x + 7, yy - dir * 11, 9, 4);
      }
    }
  }
}

function sideBanner(ctx, x, color, text) {
  const grad = ctx.createLinearGradient(x, SHEET.y, x + 36, SHEET.y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, "#0a1a2c");
  ctx.fillStyle = grad;
  ctx.fillRect(x, SHEET.y, 36, SHEET.height);
  ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.fillRect(x + (color === "#c8102e" ? 33 : 0), SHEET.y, 3, SHEET.height);
  ctx.save();
  ctx.translate(x + 22, SHEET.y + SHEET.height / 2);
  ctx.rotate(-Math.PI / 2);
  label(ctx, text, 0, 0, "#ffffff", 20, "center", 900);
  ctx.restore();
}

export function drawSheet(ctx) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.75)";
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.width, SHEET.height, 18);
  const ice = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.width * 0.7, SHEET.y + SHEET.height);
  ice.addColorStop(0, "#9fc6de");
  ice.addColorStop(0.35, "#c4dfef");
  ice.addColorStop(0.62, "#dceef7");
  ice.addColorStop(1, "#a9cadd");
  ctx.fillStyle = ice;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.width, SHEET.height, 18);
  ctx.clip();
  drawIceDepth(ctx);
  drawPaintedIdentity(ctx);
  drawScratches(ctx);
  drawPebble(ctx);
  drawLaneMarkings(ctx);
  drawBoards(ctx);
  drawIceVignette(ctx);
  ctx.restore();

  ctx.strokeStyle = "rgba(140,190,225,.75)";
  ctx.lineWidth = 3;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.width, SHEET.height, 18);
  ctx.stroke();
  drawHack(ctx);
}

// Pools of floodlight on the ice and a darker delivery end for depth.
function drawIceDepth(ctx) {
  for (const [x, y, r, a] of [[330, 300, 360, .34], [760, 430, 420, .26], [1040, 330, 340, .40]]) {
    const glow = ctx.createRadialGradient(x, y, 30, x, y, r);
    glow.addColorStop(0, `rgba(255,250,230,${a})`);
    glow.addColorStop(1, "rgba(255,250,230,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const shade = ctx.createLinearGradient(SHEET.x, 0, SHEET.x + 330, 0);
  shade.addColorStop(0, "rgba(18,52,86,.30)");
  shade.addColorStop(1, "rgba(18,52,86,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(SHEET.x, SHEET.y, 330, SHEET.height);
  // Long glossy reflection streaks running down-sheet.
  ctx.fillStyle = "rgba(255,255,255,.16)";
  for (const [x, w] of [[240, 90], [640, 60], [920, 120]]) {
    ctx.beginPath();
    ctx.moveTo(x, SHEET.y + SHEET.height);
    ctx.lineTo(x + w, SHEET.y + SHEET.height);
    ctx.lineTo(x + w + 300, SHEET.y);
    ctx.lineTo(x + 300, SHEET.y);
    ctx.closePath();
    ctx.fill();
  }
}

// Tournament identity painted under the ice, centre sheet.
function drawPaintedIdentity(ctx) {
  ctx.save();
  ctx.translate(640, 368);
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = "#0d3a5f";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, 104, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 88, 0, Math.PI * 2);
  ctx.stroke();
  label(ctx, "H&H", 0, 16, "#0d3a5f", 64, "center", 900);
  label(ctx, "NIGHT FINAL", 0, 52, "#0d3a5f", 19, "center", 900);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.20;
  label(ctx, "HAMMER & HOUSE CHAMPIONSHIP", 640, 196, "#0d3a5f", 21, "center", 900);
  ctx.restore();
}

// Skate and brush scratches: arcs and short strokes frozen into the surface.
function drawScratches(ctx) {
  ctx.lineCap = "round";
  for (let i = 0; i < 130; i++) {
    const x = SHEET.x + 30 + ((i * 211) % (SHEET.width - 60));
    const y = SHEET.y + 44 + ((i * 131) % (SHEET.height - 88));
    const len = 18 + ((i * 37) % 54);
    const ang = ((i * 53) % 40 - 20) * 0.02;
    ctx.strokeStyle = i % 3 ? "rgba(255,255,255,.28)" : "rgba(70,120,160,.22)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y + Math.sin(ang) * len + (i % 5 - 2) * 3,
      x + len, y + Math.sin(ang) * len * 1.6);
    ctx.stroke();
  }
}

function drawPebble(ctx) {
  for (let i = 0; i < 1500; i++) {
    const x = SHEET.x + ((i * 173) % SHEET.width);
    const y = SHEET.y + ((i * 97) % SHEET.height);
    ctx.fillStyle = i % 4 ? "rgba(255,255,255,.20)" : "rgba(70,125,170,.18)";
    ctx.beginPath();
    ctx.arc(x, y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLaneMarkings(ctx) {
  const top = SHEET.y + 38, bottom = SHEET.y + SHEET.height - 38;
  line(ctx, SHEET.x + 16, 232, SHEET.x + SHEET.width - 16, 232, "rgba(21,80,140,.38)", 3);
  line(ctx, SHEET.x + 16, 504, SHEET.x + SHEET.width - 16, 504, "rgba(21,80,140,.38)", 3);
  line(ctx, SHEET.x + 18, HOUSE.y, SHEET.x + SHEET.width - 18, HOUSE.y, "rgba(13,58,95,.45)", 2.5);
  line(ctx, 470, top, 470, bottom, "rgba(200,16,46,.85)", 6);
  line(ctx, HOUSE.x, top, HOUSE.x, bottom, "rgba(13,58,95,.55)", 2.5);
  line(ctx, HOUSE.x + HOUSE.radii[0] + 34, top, HOUSE.x + HOUSE.radii[0] + 34, bottom, "rgba(13,58,95,.55)", 2.5);
  label(ctx, "HOG LINE", 470, top + 20, "#a30d26", 14, "center", 900);
  label(ctx, "TEE LINE", HOUSE.x, top + 20, "#0d3a5f", 14, "center", 900);
  label(ctx, "GUARD ZONE", 800, 220, "rgba(13,58,95,.65)", 13, "center", 900);
  ctx.fillStyle = "rgba(13,58,95,.55)";
  for (let x = 300; x < 900; x += 100) ctx.fillRect(x, HOUSE.y - 8, 3.5, 16);
  for (const r of [54, 35]) {
    ctx.beginPath();
    ctx.arc(HACK.x, HACK.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(21,80,140,.45)";
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
}

// Taller LED-style boards with a white top rail and varied sponsor words.
function drawBoards(ctx) {
  boardStrip(ctx, SHEET.y, true);
  boardStrip(ctx, SHEET.y + SHEET.height - 34, false);
}

function boardStrip(ctx, y, top) {
  const panels = top
    ? [["#0a1a2c", "HAMMER & HOUSE"], ["#c8102e", "NIGHT FINAL"], ["#0d3a5f", "DRAW · GUARD · TAKEOUT"],
       ["#e8a00c", "END BY END"], ["#0a1a2c", "HAMMER & HOUSE"]]
    : [["#e8a00c", "HAMMER & HOUSE"], ["#0d3a5f", "CURLING"], ["#c8102e", "LAST STONE WINS"],
       ["#0a1a2c", "HOUSE PARTY"], ["#0d3a5f", "HAMMER & HOUSE"]];
  const seg = SHEET.width / panels.length;
  panels.forEach(([color, word], i) => {
    const grad = ctx.createLinearGradient(0, y, 0, y + 34);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "#050d18");
    ctx.fillStyle = grad;
    ctx.fillRect(SHEET.x + i * seg, y, seg, 34);
    label(ctx, word, SHEET.x + seg * (i + 0.5), y + 23, "#ffffff", 16, "center", 900);
    ctx.fillStyle = "rgba(255,255,255,.22)";
    ctx.fillRect(SHEET.x + i * seg, y, 2, 34);
  });
  ctx.fillStyle = "#f4f9fc";
  ctx.fillRect(SHEET.x, top ? y + 34 : y - 4, SHEET.width, 4);
}

function drawIceVignette(ctx) {
  const v = ctx.createRadialGradient(640, 368, 380, 640, 368, 820);
  v.addColorStop(0, "rgba(5,20,38,0)");
  v.addColorStop(1, "rgba(5,20,38,.34)");
  ctx.fillStyle = v;
  ctx.fillRect(SHEET.x, SHEET.y, SHEET.width, SHEET.height);
}

function drawHack(ctx) {
  ellipse(ctx, HACK.x + 4, HACK.y + 16, 44, 8, "rgba(13,45,75,.35)");
  ctx.fillStyle = "#123c5e";
  roundRect(ctx, HACK.x - 38, HACK.y - 11, 76, 22, 9);
  ctx.fill();
  ctx.fillStyle = "#eaf5fb";
  roundRect(ctx, HACK.x - 27, HACK.y - 5, 21, 9, 4);
  ctx.fill();
  roundRect(ctx, HACK.x + 6, HACK.y - 5, 21, 9, 4);
  ctx.fill();
  label(ctx, "HACK", HACK.x, HACK.y + 78, "#0d3a5f", 14, "center", 900);
}

export function drawHouse(ctx) {
  ellipse(ctx, HOUSE.x + 8, HOUSE.y + 14, HOUSE.radii[0] + 4, HOUSE.radii[0] * 0.97, "rgba(10,40,70,.38)");
  const rings = ["#155a9e", "#f7fbfe", "#c8102e", "#f7fbfe"];
  HOUSE.radii.forEach((radius, i) => {
    const grad = ctx.createRadialGradient(
      HOUSE.x - radius * 0.4, HOUSE.y - radius * 0.45, radius * 0.1,
      HOUSE.x, HOUSE.y, radius);
    grad.addColorStop(0, i % 2 ? "#ffffff" : rings[i]);
    grad.addColorStop(0.75, rings[i]);
    grad.addColorStop(1, i === 0 ? "#0d3f70" : i === 2 ? "#8f0b21" : "#cfdde8");
    ctx.beginPath();
    ctx.arc(HOUSE.x, HOUSE.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = "rgba(8,35,60,.55)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  });
  // Speckle frozen into the painted rings.
  for (let i = 0; i < 260; i++) {
    const a = (i * 137.5) * Math.PI / 180;
    const r = 8 + ((i * 61) % (HOUSE.radii[0] - 12));
    ctx.fillStyle = i % 3 ? "rgba(255,255,255,.18)" : "rgba(10,45,80,.16)";
    ctx.beginPath();
    ctx.arc(HOUSE.x + Math.cos(a) * r, HOUSE.y + Math.sin(a) * r, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(HOUSE.x, HOUSE.y, 7, 0, Math.PI * 2);
  ctx.fillStyle = "#0a1a2c";
  ctx.fill();
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 2;
  ctx.stroke();
  label(ctx, "HOUSE", HOUSE.x, HOUSE.y + HOUSE.radii[0] + 56, "#0d3a5f", 14, "center", 900);
}
