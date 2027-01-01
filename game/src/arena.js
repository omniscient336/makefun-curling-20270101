// The arena around the game: crowd, side banners, boards, ice and house.
import { HACK, HOUSE, SHEET, VIEW } from "./config.js";
import { ellipse, label, line, roundRect } from "./drawing.js";

export function drawBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, "#16395a");
  grad.addColorStop(0.5, "#0d2740");
  grad.addColorStop(1, "#071626");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const x of [190, 640, 1090]) {
    const light = ctx.createRadialGradient(x, 60, 10, x, 60, 340);
    light.addColorStop(0, "rgba(255,240,200,.20)");
    light.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = light;
    ctx.fillRect(x - 340, 0, 680, 420);
  }
  drawCrowd(ctx, 104, 1);
  drawCrowd(ctx, 624, -1);
  sideBanner(ctx, 10, "#d7263d", "CURLING");
  sideBanner(ctx, VIEW.width - 46, "#f4b41a", "HAMMER & HOUSE");
}

// Rows of spectator heads in the strips between scoreboard, sheet and bar.
function drawCrowd(ctx, y, dir) {
  const tones = ["#2c5378", "#3a6a96", "#24486b", "#4a7ca6", "#31597f"];
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 64; i++) {
      const x = 66 + i * 18.4 + (row ? 9 : 0);
      const bob = ((i * 37 + row * 13) % 5) - 2;
      ctx.fillStyle = tones[(i + row * 2) % tones.length];
      ctx.beginPath();
      ctx.arc(x, y + dir * row * 7 + bob * 0.4, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - 6, y + dir * (row * 7 + 4), 12, 5);
    }
  }
}

function sideBanner(ctx, x, color, text) {
  ctx.fillStyle = color;
  roundRect(ctx, x, SHEET.y, 36, SHEET.height, 4);
  ctx.fill();
  ctx.save();
  ctx.translate(x + 23, SHEET.y + SHEET.height / 2);
  ctx.rotate(-Math.PI / 2);
  label(ctx, text, 0, 0, "rgba(255,255,255,.92)", 19, "center", 900);
  ctx.restore();
}

export function drawSheet(ctx) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.5)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.width, SHEET.height, 26);
  const ice = ctx.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.width, SHEET.y + SHEET.height);
  ice.addColorStop(0, "#d9ecf6");
  ice.addColorStop(0.45, "#f2f9fc");
  ice.addColorStop(0.75, "#e2f0f8");
  ice.addColorStop(1, "#cfe5f2");
  ctx.fillStyle = ice;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.width, SHEET.height, 26);
  ctx.clip();
  drawIceSheen(ctx);
  drawPebble(ctx);
  drawLaneMarkings(ctx);
  drawBoards(ctx);
  ctx.restore();

  ctx.strokeStyle = "rgba(38,84,124,.6)";
  ctx.lineWidth = 3;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.width, SHEET.height, 26);
  ctx.stroke();
  drawHack(ctx);
}

// Glossy diagonal light bands so the ice reads as a polished arena surface.
function drawIceSheen(ctx) {
  ctx.fillStyle = "rgba(255,255,255,.20)";
  for (const [x, w] of [[180, 190], [620, 120], [980, 230]]) {
    ctx.beginPath();
    ctx.moveTo(x, SHEET.y + SHEET.height);
    ctx.lineTo(x + w, SHEET.y + SHEET.height);
    ctx.lineTo(x + w + 260, SHEET.y);
    ctx.lineTo(x + 260, SHEET.y);
    ctx.closePath();
    ctx.fill();
  }
  const glow = ctx.createRadialGradient(HOUSE.x, HOUSE.y, 40, HOUSE.x, HOUSE.y, 330);
  glow.addColorStop(0, "rgba(255,255,255,.35)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(HOUSE.x - 340, SHEET.y, 680, SHEET.height);
}

function drawPebble(ctx) {
  ctx.fillStyle = "rgba(110,165,205,.10)";
  for (let i = 0; i < 460; i++) {
    const x = SHEET.x + ((i * 173) % SHEET.width);
    const y = SHEET.y + ((i * 97) % SHEET.height);
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLaneMarkings(ctx) {
  const top = SHEET.y + 30, bottom = SHEET.y + SHEET.height - 30;
  // Side lines and centre line.
  line(ctx, SHEET.x + 16, 232, SHEET.x + SHEET.width - 16, 232, "rgba(43,108,176,.20)", 3);
  line(ctx, SHEET.x + 16, 504, SHEET.x + SHEET.width - 16, 504, "rgba(43,108,176,.20)", 3);
  line(ctx, SHEET.x + 18, HOUSE.y, SHEET.x + SHEET.width - 18, HOUSE.y, "rgba(38,84,124,.30)", 2);
  // Hog, tee and back lines.
  line(ctx, 470, top, 470, bottom, "rgba(215,38,61,.65)", 5);
  line(ctx, HOUSE.x, top, HOUSE.x, bottom, "rgba(38,84,124,.42)", 2);
  line(ctx, HOUSE.x + HOUSE.radii[0] + 34, top, HOUSE.x + HOUSE.radii[0] + 34, bottom, "rgba(38,84,124,.42)", 2);
  label(ctx, "HOG LINE", 470, top + 18, "#b01e35");
  label(ctx, "TEE LINE", HOUSE.x, top + 18, "#26547c");
  label(ctx, "GUARD ZONE", 800, 232 - 10, "rgba(38,84,124,.55)", 12);
  // Distance ticks down the centre line.
  ctx.fillStyle = "rgba(38,84,124,.4)";
  for (let x = 300; x < 900; x += 100) ctx.fillRect(x, HOUSE.y - 7, 3, 14);
  // Hack circles at the delivery end.
  for (const r of [52, 34]) {
    ctx.beginPath();
    ctx.arc(HACK.x, HACK.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(43,108,176,.28)";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

// Advertising boards along both long sides of the sheet, like a real rink.
function drawBoards(ctx) {
  boardStrip(ctx, SHEET.y, ["#12314d", "#d7263d", "#12314d", "#b8860b", "#12314d"]);
  boardStrip(ctx, SHEET.y + SHEET.height - 27, ["#b8860b", "#12314d", "#d7263d", "#12314d", "#12314d"]);
}

function boardStrip(ctx, y, colors) {
  const words = ["HAMMER & HOUSE", "CURLING", "DRAW · GUARD · TAKEOUT", "END BY END", "HAMMER & HOUSE"];
  const seg = SHEET.width / colors.length;
  colors.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(SHEET.x + i * seg, y, seg, 27);
    label(ctx, words[i], SHEET.x + seg * (i + 0.5), y + 19, "rgba(255,255,255,.94)", 15, "center", 900);
  });
  ctx.fillStyle = "rgba(255,209,102,.9)";
  ctx.fillRect(SHEET.x, y === SHEET.y ? y + 27 : y - 3, SHEET.width, 3);
}

function drawHack(ctx) {
  ctx.fillStyle = "#26547c";
  roundRect(ctx, HACK.x - 36, HACK.y - 10, 72, 20, 9);
  ctx.fill();
  ctx.fillStyle = "#dceef7";
  roundRect(ctx, HACK.x - 26, HACK.y - 4, 20, 8, 4);
  ctx.fill();
  roundRect(ctx, HACK.x + 6, HACK.y - 4, 20, 8, 4);
  ctx.fill();
  label(ctx, "HACK", HACK.x, HACK.y + 74, "#26547c");
}

export function drawHouse(ctx) {
  ellipse(ctx, HOUSE.x + 5, HOUSE.y + 9, HOUSE.radii[0], HOUSE.radii[0] * 0.98, "rgba(30,70,110,.18)");
  const rings = ["#2b6cb0", "#ffffff", "#d7263d", "#ffffff"];
  HOUSE.radii.forEach((radius, i) => {
    const grad = ctx.createRadialGradient(
      HOUSE.x - radius * 0.35, HOUSE.y - radius * 0.4, radius * 0.15,
      HOUSE.x, HOUSE.y, radius);
    grad.addColorStop(0, rings[i]);
    grad.addColorStop(1, i === 1 || i === 3 ? "#e8f1f7" : rings[i]);
    ctx.beginPath();
    ctx.arc(HOUSE.x, HOUSE.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = "rgba(20,50,80,.4)";
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.arc(HOUSE.x, HOUSE.y, 6, 0, Math.PI * 2);
  ctx.fillStyle = "#12314d";
  ctx.fill();
  label(ctx, "HOUSE", HOUSE.x, HOUSE.y + HOUSE.radii[0] + 52, "#26547c");
}
