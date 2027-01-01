// Scene composition: arena, stones, players and HUD in draw order.
import { HACK, STONE_RADIUS, TEAMS, VIEW, houseDistance, inHouse } from "./config.js";
import { drawBackdrop, drawHouse, drawSheet } from "./arena.js";
import { drawSkip, drawSweepers, drawThrower } from "./players.js";
import { drawBanner, drawBottomBar, drawScoreboard, drawShotPanel } from "./hud.js";
import { ellipse, label, line, roundRect } from "./drawing.js";

// The arena never changes, so it is painted once to an offscreen canvas
// and blitted each frame; only stones, players and HUD redraw live.
let arenaLayer = null;
function drawArena(ctx) {
  if (!arenaLayer) {
    arenaLayer = document.createElement("canvas");
    arenaLayer.width = VIEW.width;
    arenaLayer.height = VIEW.height;
    const arenaCtx = arenaLayer.getContext("2d");
    drawBackdrop(arenaCtx);
    drawSheet(arenaCtx);
    drawHouse(arenaCtx);
  }
  ctx.drawImage(arenaLayer, 0, 0);
}

export function drawScene(ctx, state) {
  drawArena(ctx);
  drawTrails(ctx, state);
  if (state.phase === "aim" && state.turn === 0) drawAimLine(ctx, state);
  drawSweepers(ctx, state);
  drawSkip(ctx, state);
  drawThrower(ctx, state);
  if (state.phase === "aim") drawStone(ctx, state, readyStone(state));
  for (const stone of state.stones) if (!stone.out) drawStone(ctx, state, stone);
  drawShotMarker(ctx, state);
  drawScoreboard(ctx, state);
  drawShotPanel(ctx, state);
  drawBottomBar(ctx, state);
  if (state.phase === "end" || state.phase === "match") drawBanner(ctx, state);
}

// The stone waiting in the hack while its thrower lines the shot up.
function readyStone(state) {
  return { team: state.turn, x: HACK.x + 22, y: HACK.y, spin: state.curl, moving: false };
}

function drawTrails(ctx, state) {
  for (const stone of state.stones) {
    if (!stone.trail || stone.trail.length < 2) continue;
    for (let i = 1; i < stone.trail.length; i++) {
      const a = stone.trail[i - 1], b = stone.trail[i];
      ctx.strokeStyle = b.swept ? "rgba(255,176,32,.75)" : "rgba(40,100,155,.55)";
      ctx.lineWidth = b.swept ? 14 : 9;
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
  ctx.strokeStyle = "rgba(10,38,66,.9)";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  let x = HACK.x + 22, y = HACK.y;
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
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.strokeStyle = "#d7263d";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, Math.PI * 2);
  ctx.fillStyle = "#d7263d";
  ctx.fill();
}

export function drawStone(ctx, state, stone) {
  const team = TEAMS[stone.team];
  const R = STONE_RADIUS + 3; // visual granite, physics radius unchanged
  // Long floodlight shadow + coloured reflection on the ice.
  ctx.save();
  ctx.translate(stone.x + 20, stone.y + R - 1);
  ctx.rotate(0.12);
  ellipse(ctx, 0, 0, R + 14, 7, "rgba(8,35,62,.42)");
  ctx.restore();
  ellipse(ctx, stone.x, stone.y + R + 6, R - 4, 4.5,
          stone.team === 0 ? "rgba(200,16,46,.30)" : "rgba(232,160,12,.34)");
  // Granite body: dark speckled stone with a lit bevel.
  const body = ctx.createRadialGradient(
    stone.x - 8, stone.y - 9, 3, stone.x, stone.y, R + 2);
  body.addColorStop(0, "#f2f6f9");
  body.addColorStop(0.45, "#aebfca");
  body.addColorStop(0.8, "#5f7686");
  body.addColorStop(1, "#33485a");
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, R, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = "rgba(10,30,50,.7)";
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 18; i++) { // granite speckle, stable per stone
    const a = (i * 137.5 + stone.x) * Math.PI / 180;
    const r = 4 + ((i * 29) % (R - 5));
    ctx.fillStyle = i % 3 ? "rgba(20,40,58,.35)" : "rgba(255,255,255,.4)";
    ctx.beginPath();
    ctx.arc(stone.x + Math.cos(a) * r, stone.y + Math.sin(a) * r, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Coloured top cap with radial shading and a white ring.
  const cap = ctx.createRadialGradient(
    stone.x - 5, stone.y - 6, 2, stone.x, stone.y, R - 4);
  cap.addColorStop(0, team.light);
  cap.addColorStop(0.55, team.color);
  cap.addColorStop(1, team.dark);
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, R - 5, 0, Math.PI * 2);
  ctx.fillStyle = cap;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.9)";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // 3D handle: posts + bar, turned by spin.
  const angle = (stone.spin || 0) * 0.9 + (stone.moving ? performance.now() / 900 : 0.4);
  const hx = Math.cos(angle), hy = Math.sin(angle);
  for (const sgn of [-1, 1]) {
    ellipse(ctx, stone.x + hx * 8 * sgn, stone.y + hy * 8 * sgn, 4.6, 4.6, "#22384f");
    ellipse(ctx, stone.x + hx * 8 * sgn - 1, stone.y + hy * 8 * sgn - 1.5, 2.4, 2.4, "#5f7686");
  }
  ctx.strokeStyle = "#16283c";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(stone.x - hx * 9, stone.y - hy * 9 - 2);
  ctx.lineTo(stone.x + hx * 9, stone.y + hy * 9 - 2);
  ctx.stroke();
  ctx.strokeStyle = "#f7fafc";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(stone.x - hx * 9, stone.y - hy * 9 - 3.5);
  ctx.lineTo(stone.x + hx * 9, stone.y + hy * 9 - 3.5);
  ctx.stroke();
  ellipse(ctx, stone.x - 8, stone.y - 11, 6.5, 3.4, "rgba(255,255,255,.85)");
  if (stone.moving && Math.hypot(stone.vx || 0, stone.vy || 0) > 30) {
    const sp = Math.hypot(stone.vx, stone.vy);
    for (const off of [-7, 0, 7]) {
      line(ctx, stone.x - (stone.vx / sp) * 28 - (stone.vy / sp) * off,
           stone.y - (stone.vy / sp) * 28 + (stone.vx / sp) * off,
           stone.x - (stone.vx / sp) * 48 - (stone.vy / sp) * off,
           stone.y - (stone.vy / sp) * 48 + (stone.vx / sp) * off,
           "rgba(255,255,255,.55)", 2.6);
    }
  }
  if (stone.hitFlash > 0) {
    for (const r of [R + 7, R + 15]) {
      ctx.beginPath();
      ctx.arc(stone.x, stone.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,190,40,${Math.min(1, stone.hitFlash)})`;
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
    if (!state.frozen) stone.hitFlash = Math.max(0, stone.hitFlash - 0.04);
  }
}

// Gold ring and tag on shot stone: the one currently counting first.
function drawShotMarker(ctx, state) {
  const shot = state.stones
    .filter((s) => !s.out && inHouse(s))
    .sort((a, b) => houseDistance(a) - houseDistance(b))[0];
  if (!shot) return;
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(shot.x, shot.y, STONE_RADIUS + 8, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffb020";
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = "#12314d";
  roundRect(ctx, shot.x - 24, shot.y - STONE_RADIUS - 30, 48, 19, 8);
  ctx.fill();
  label(ctx, "SHOT", shot.x, shot.y - STONE_RADIUS - 16, "#ffd166", 12, "center", 900);
}
