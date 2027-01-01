// All drawing: the sheet, house, stones, brush trail and scoreboard.
import { HACK, HOUSE, SHEET, STONE_RADIUS, TEAMS, VIEW } from "./config.js";

export function drawScene(ctx, state) {
  drawBackdrop(ctx);
  drawSheet(ctx);
  drawHouse(ctx);
  drawTrails(ctx, state);
  if (state.phase === "aim" && state.turn === 0) drawAimLine(ctx, state);
  for (const stone of state.stones) if (!stone.out) drawStone(ctx, stone);
  if (state.phase === "slide" && state.turn === 0) drawBrush(ctx, state);
  drawScoreboard(ctx, state);
  drawBottomBar(ctx, state);
  if (state.phase === "end" || state.phase === "match") drawBanner(ctx, state);
}

function drawBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, "#12314d");
  grad.addColorStop(1, "#081a2a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSheet(ctx) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.45)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.width, SHEET.height, 26);
  const ice = ctx.createLinearGradient(SHEET.x, 0, SHEET.x + SHEET.width, 0);
  ice.addColorStop(0, "#dceef7");
  ice.addColorStop(0.55, "#eef7fb");
  ice.addColorStop(1, "#d7e9f4");
  ctx.fillStyle = ice;
  ctx.fill();
  ctx.restore();
  drawPebble(ctx);
  ctx.strokeStyle = "rgba(38,84,124,.55)";
  ctx.lineWidth = 3;
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.width, SHEET.height, 26);
  ctx.stroke();
  // Centre line, hog line, tee line and back line.
  line(ctx, SHEET.x + 18, HOUSE.y, SHEET.x + SHEET.width - 18, HOUSE.y, "rgba(38,84,124,.28)", 2);
  line(ctx, 470, SHEET.y + 14, 470, SHEET.y + SHEET.height - 14, "rgba(215,38,61,.65)", 5);
  line(ctx, HOUSE.x, SHEET.y + 14, HOUSE.x, SHEET.y + SHEET.height - 14, "rgba(38,84,124,.4)", 2);
  line(ctx, HOUSE.x + HOUSE.radii[0] + 34, SHEET.y + 14,
       HOUSE.x + HOUSE.radii[0] + 34, SHEET.y + SHEET.height - 14, "rgba(38,84,124,.4)", 2);
  label(ctx, "HOG LINE", 470, SHEET.y + 34, "#b01e35");
  label(ctx, "TEE LINE", HOUSE.x, SHEET.y + 34, "#26547c");
  drawHack(ctx);
}

function drawPebble(ctx) {
  ctx.save();
  roundRect(ctx, SHEET.x, SHEET.y, SHEET.width, SHEET.height, 26);
  ctx.clip();
  ctx.fillStyle = "rgba(120,170,205,.16)";
  for (let i = 0; i < 260; i++) {
    const x = SHEET.x + ((i * 173) % SHEET.width);
    const y = SHEET.y + ((i * 97) % SHEET.height);
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function line(ctx, x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function label(ctx, text, x, y, color) {
  ctx.fillStyle = color;
  ctx.font = "700 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, x, y);
}

function drawHack(ctx) {
  ctx.fillStyle = "#26547c";
  roundRect(ctx, HACK.x - 34, HACK.y - 9, 68, 18, 8);
  ctx.fill();
  label(ctx, "HACK", HACK.x, HACK.y + 42, "#26547c");
}

function drawHouse(ctx) {
  const rings = ["#2b6cb0", "#ffffff", "#d7263d", "#ffffff"];
  HOUSE.radii.forEach((radius, i) => {
    ctx.beginPath();
    ctx.arc(HOUSE.x, HOUSE.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = rings[i];
    ctx.fill();
    ctx.strokeStyle = "rgba(20,50,80,.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.arc(HOUSE.x, HOUSE.y, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#12314d";
  ctx.fill();
  label(ctx, "HOUSE", HOUSE.x, HOUSE.y + HOUSE.radii[0] + 30, "#26547c");
}

function drawTrails(ctx, state) {
  for (const stone of state.stones) {
    if (stone.trail.length < 2) continue;
    for (let i = 1; i < stone.trail.length; i++) {
      const a = stone.trail[i - 1], b = stone.trail[i];
      ctx.strokeStyle = b.swept ? "rgba(255,190,40,.85)" : "rgba(90,140,180,.4)";
      ctx.lineWidth = b.swept ? 15 : 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
}

function drawAimLine(ctx, state) {
  ctx.save();
  ctx.setLineDash([3, 13]);
  ctx.strokeStyle = "rgba(18,49,77,.75)";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  let x = HACK.x, y = HACK.y;
  let vx = Math.cos(state.aimAngle), vy = Math.sin(state.aimAngle);
  ctx.moveTo(x, y);
  for (let i = 0; i < 46; i++) {
    const turn = state.curl * 0.0045 * (i / 46);
    const cos = Math.cos(turn), sin = Math.sin(turn);
    [vx, vy] = [vx * cos - vy * sin, vx * sin + vy * cos];
    x += vx * 17; y += vy * 17;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.strokeStyle = "#d7263d";
  ctx.lineWidth = 4;
  ctx.stroke();
}

export function drawStone(ctx, stone) {
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.shadowColor = "rgba(10,35,60,.4)";
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 4;
  const body = ctx.createRadialGradient(
    stone.x - 6, stone.y - 7, 3, stone.x, stone.y, STONE_RADIUS + 2);
  body.addColorStop(0, "#fdfdfd");
  body.addColorStop(0.65, "#c9d4dc");
  body.addColorStop(1, "#7e93a3");
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_RADIUS - 4.5, 0, Math.PI * 2);
  ctx.fillStyle = team.color;
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Handle across the top, turned by the stone's spin.
  const angle = stone.spin * 0.9 + (stone.moving ? performance.now() / 900 : 0.4);
  ctx.strokeStyle = "#f7fafc";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(stone.x - Math.cos(angle) * 8, stone.y - Math.sin(angle) * 8);
  ctx.lineTo(stone.x + Math.cos(angle) * 8, stone.y + Math.sin(angle) * 8);
  ctx.stroke();
  if (stone.hitFlash > 0) {
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, STONE_RADIUS + 6, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,210,60,${stone.hitFlash})`;
    ctx.lineWidth = 3;
    ctx.stroke();
    stone.hitFlash = Math.max(0, stone.hitFlash - 0.04);
  }
}

function drawBrush(ctx, state) {
  const brush = state.brush;
  if (!brush) return;
  ctx.save();
  ctx.translate(brush.x, brush.y);
  ctx.rotate(state.sweeping ? Math.sin(performance.now() / 55) * 0.5 : -0.4);
  ctx.fillStyle = state.sweeping ? "#ffb020" : "#8aa6ba";
  roundRect(ctx, -34, -8, 68, 16, 7);
  ctx.fill();
  ctx.strokeStyle = "#5b4326";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(58, -58);
  ctx.stroke();
  ctx.restore();
  if (state.sweeping) label(ctx, "SWEEPING!", brush.x, brush.y - 34, "#9a6d05");
}

function drawScoreboard(ctx, state) {
  ctx.fillStyle = "rgba(255,255,255,.96)";
  roundRect(ctx, 44, 18, 1192, 82, 16);
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#12314d";
  ctx.font = "900 34px system-ui, sans-serif";
  ctx.fillText("HAMMER & HOUSE", 68, 58);
  ctx.font = "700 17px system-ui, sans-serif";
  ctx.fillStyle = "#4a6b86";
  ctx.fillText("CURLING  ·  draw, guard, take out", 70, 84);
  scoreBox(ctx, 560, state, 0);
  scoreBox(ctx, 800, state, 1);
  ctx.textAlign = "center";
  ctx.fillStyle = "#12314d";
  ctx.font = "900 26px system-ui, sans-serif";
  ctx.fillText(`END ${state.end} / 4`, 1136, 54);
  ctx.font = "800 16px system-ui, sans-serif";
  ctx.fillStyle = TEAMS[state.hammer].dark;
  ctx.fillText(`🔨 HAMMER: ${TEAMS[state.hammer].name}`, 1136, 82);
}

function scoreBox(ctx, x, state, teamIndex) {
  const team = TEAMS[teamIndex];
  ctx.fillStyle = team.color;
  roundRect(ctx, x, 32, 214, 54, 12);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  ctx.font = "900 21px system-ui, sans-serif";
  ctx.fillText(team.name, x + 16, 66);
  ctx.textAlign = "right";
  ctx.font = "900 34px system-ui, sans-serif";
  ctx.fillText(String(state.score[teamIndex]), x + 128, 70);
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(x + 148 + (i % 3) * 20, 48 + Math.floor(i / 3) * 22, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < 6 - state.thrown[teamIndex] ? "#ffffff" : "rgba(255,255,255,.3)";
    ctx.fill();
  }
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = "rgba(8,26,42,.92)";
  roundRect(ctx, 44, 634, 1192, 68, 16);
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 21px system-ui, sans-serif";
  ctx.fillText(state.message, 68, 666);
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.fillStyle = "#b9d2e4";
  ctx.fillText(state.hint, 68, 690);
  if (state.phase === "aim" && state.turn === 0) drawShotMeters(ctx, state);
}

function drawShotMeters(ctx, state) {
  const power01 = (state.power - 150) / (620 - 150);
  meter(ctx, 880, 652, 300, power01, "#ffb020", "POWER");
  const curl01 = (state.curl + 1) / 2;
  meter(ctx, 880, 680, 300, curl01, "#57b6ff", "CURL  ◀ ▶");
}

function meter(ctx, x, y, width, value, color, text) {
  ctx.fillStyle = "rgba(255,255,255,.18)";
  roundRect(ctx, x, y, width, 13, 6);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x, y, Math.max(13, width * value), 13, 6);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 12px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(text, x - 12, y + 11);
}

function drawBanner(ctx, state) {
  ctx.fillStyle = "rgba(8,26,42,.72)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, 340, 238, 600, 230, 24);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = "#12314d";
  ctx.font = "900 42px system-ui, sans-serif";
  ctx.fillText(state.bannerTitle, 640, 322);
  ctx.font = "700 23px system-ui, sans-serif";
  ctx.fillStyle = "#4a6b86";
  ctx.fillText(state.bannerText, 640, 368);
  ctx.font = "800 19px system-ui, sans-serif";
  ctx.fillStyle = "#d7263d";
  ctx.fillText(state.phase === "match" ? "Press R for a new match" : "Click or press SPACE for the next end", 640, 424);
}
