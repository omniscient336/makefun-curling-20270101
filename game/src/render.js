// Scene composition: arena, stones, players and HUD in draw order.
import { HACK, HOUSE, STONE_RADIUS, TEAMS, VIEW, houseDistance, inHouse } from "./config.js";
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
      ctx.strokeStyle = b.swept ? "rgba(255,190,40,.55)" : "rgba(90,140,180,.38)";
      ctx.lineWidth = b.swept ? 11 : 7;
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
  ctx.strokeStyle = "rgba(18,49,77,.78)";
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
  // Contact shadow and a faint ice reflection under the granite.
  ellipse(ctx, stone.x + 3, stone.y + STONE_RADIUS - 2, STONE_RADIUS, 6, "rgba(25,60,95,.35)");
  ellipse(ctx, stone.x, stone.y + STONE_RADIUS + 5, STONE_RADIUS - 5, 4,
          stone.team === 0 ? "rgba(215,38,61,.20)" : "rgba(244,180,26,.25)");
  const body = ctx.createRadialGradient(
    stone.x - 6, stone.y - 7, 3, stone.x, stone.y, STONE_RADIUS + 2);
  body.addColorStop(0, "#ffffff");
  body.addColorStop(0.6, "#ccd8e1");
  body.addColorStop(1, "#7e93a3");
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = "rgba(40,70,100,.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_RADIUS - 4.5, 0, Math.PI * 2);
  ctx.fillStyle = team.color;
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Handle across the top, turned by the stone's spin.
  const angle = (stone.spin || 0) * 0.9 + (stone.moving ? performance.now() / 900 : 0.4);
  ctx.strokeStyle = "#f7fafc";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(stone.x - Math.cos(angle) * 8, stone.y - Math.sin(angle) * 8);
  ctx.lineTo(stone.x + Math.cos(angle) * 8, stone.y + Math.sin(angle) * 8);
  ctx.stroke();
  // Specular glint on the granite and a short wake tick while sliding.
  ellipse(ctx, stone.x - 6, stone.y - 8, 5, 3, "rgba(255,255,255,.75)");
  if (stone.moving && Math.hypot(stone.vx || 0, stone.vy || 0) > 30) {
    const sp = Math.hypot(stone.vx, stone.vy);
    line(ctx, stone.x - (stone.vx / sp) * 24, stone.y - (stone.vy / sp) * 24,
         stone.x - (stone.vx / sp) * 38, stone.y - (stone.vy / sp) * 38,
         "rgba(38,84,124,.35)", 3);
  }
  if (stone.hitFlash > 0) {
    for (const r of [STONE_RADIUS + 6, STONE_RADIUS + 13]) {
      ctx.beginPath();
      ctx.arc(stone.x, stone.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,190,40,${Math.min(1, stone.hitFlash)})`;
      ctx.lineWidth = 3;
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
