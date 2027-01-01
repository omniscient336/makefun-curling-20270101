// The people on the ice: thrower, skip, sweepers. V3: larger figures with
// team kits, hair/skin variety, long floodlight shadows and motion spray.
import { HACK, HOUSE, TEAMS } from "./config.js";
import { ellipse, label, line, roundRect } from "./drawing.js";

const SKINS = ["#f2c49b", "#d99e6a", "#a96b3f"];
const HAIR = ["#2a1c12", "#5a3a1a", "#14100c"];
let figureIndex = 0;

// (x, y) is the ice under their feet; lean tips the torso toward the house.
function drawFigure(ctx, x, y, team, { lean = 0, grip = null, point = null, lunge = false, bob = 0, signal = false } = {}) {
  const skin = SKINS[figureIndex % SKINS.length];
  const hair = HAIR[figureIndex % HAIR.length];
  figureIndex++;
  const hip = { x, y: y - 34 + bob };
  const shoulder = { x: x + lean, y: y - 64 + bob };
  // Long shadow thrown down-sheet by the floodlights.
  ctx.save();
  ctx.translate(x + 26, y + 8);
  ctx.rotate(0.10);
  ellipse(ctx, 0, 0, 46, 8, "rgba(10,40,70,.38)");
  ctx.restore();
  ellipse(ctx, x + 3, y + 5, 27, 7, "rgba(10,40,70,.42)");
  const feet = lunge
    ? [{ x: x - 46, y: y + 5 }, { x: x + 25, y: y + 3 }]
    : [{ x: x - 14, y }, { x: x + 15, y }];
  for (const foot of feet) {
    line(ctx, hip.x, hip.y, foot.x, foot.y - 4, "#16283c", 10);
    line(ctx, hip.x + 2, hip.y + 6, foot.x + 2, foot.y - 6, team.color, 3); // kit stripe
    ellipse(ctx, foot.x + 4, foot.y, 11, 5, "#f4f7fa");
    ellipse(ctx, foot.x + 4, foot.y + 3, 11, 2.5, "#22384f");
  }
  // Jacket: team colour body, dark side panel, white chest band, collar.
  line(ctx, hip.x, hip.y, shoulder.x, shoulder.y, team.color, 24);
  line(ctx, hip.x - 7, hip.y, shoulder.x - 7, shoulder.y + 3, team.dark, 8);
  line(ctx, hip.x + lean * 0.4, hip.y - 13, shoulder.x, shoulder.y + 6, "rgba(255,255,255,.92)", 7);
  ellipse(ctx, shoulder.x, shoulder.y + 1, 13, 7, team.dark);
  if (grip) {
    line(ctx, shoulder.x, shoulder.y + 5, grip.x, grip.y, team.dark, 8.5);
    line(ctx, shoulder.x - 4, shoulder.y + 11, grip.x - 5, grip.y + 8, team.color, 8.5);
    ellipse(ctx, grip.x, grip.y, 6, 6, skin);
    ellipse(ctx, grip.x - 5, grip.y + 8, 5.5, 5.5, skin);
  } else if (signal) {
    // Skip's raised broom arm: the call everyone watches.
    line(ctx, shoulder.x, shoulder.y + 4, x + 22, y - 104, team.dark, 8.5);
    ellipse(ctx, x + 22, y - 104, 6, 6, skin);
    line(ctx, shoulder.x, shoulder.y + 7, x - 20, y - 30, team.color, 8.5);
  } else if (point) {
    line(ctx, shoulder.x, shoulder.y + 5, point.x, point.y, team.dark, 8.5);
    ellipse(ctx, point.x, point.y, 6, 6, skin);
    line(ctx, shoulder.x, shoulder.y + 7, x - 20, y - 30, team.color, 8.5);
  } else {
    line(ctx, shoulder.x, shoulder.y + 5, x + lean + 19, y - 28, team.dark, 8.5);
    line(ctx, shoulder.x, shoulder.y + 7, x - 19, y - 30, team.color, 8.5);
  }
  const head = { x: shoulder.x + lean * 0.25, y: shoulder.y - 16 };
  ellipse(ctx, head.x, head.y, 12, 12.5, skin);
  ctx.beginPath(); // hair under the cap, at the back
  ctx.arc(head.x - 3, head.y - 1, 11.5, Math.PI * 0.55, Math.PI * 1.25);
  ctx.lineTo(head.x - 3, head.y - 1);
  ctx.fillStyle = hair;
  ctx.fill();
  ctx.beginPath(); // cap crown + brim
  ctx.arc(head.x, head.y - 3, 12, Math.PI, Math.PI * 2);
  ctx.fillStyle = team.dark;
  ctx.fill();
  roundRect(ctx, head.x + 3, head.y - 8, 16, 6, 3);
  ctx.fill();
  ellipse(ctx, head.x + 6, head.y + 2, 2.2, 2.8, "#241a12"); // eye
}

function drawBrush(ctx, headX, headY, grip, team, angle = 0, spray = 0) {
  line(ctx, headX, headY, grip.x, grip.y, "#6e4f28", 6);
  line(ctx, headX, headY, grip.x, grip.y, "rgba(255,220,170,.35)", 2);
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(angle);
  ellipse(ctx, 3, 9, 30, 6, "rgba(10,40,70,.38)");
  ctx.fillStyle = team.dark;
  roundRect(ctx, -30, -10, 60, 17, 7);
  ctx.fill();
  ctx.fillStyle = team.color;
  roundRect(ctx, -30, -10, 60, 8, 5);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.95)";
  roundRect(ctx, -30, -10, 60, 4, 3);
  ctx.fill();
  for (let i = -26; i <= 26; i += 5) line(ctx, i, 7, i + 3, 16, "#efe3c8", 2.8);
  if (spray > 0) { // ice crystals kicked up by hard sweeping
    for (let i = 0; i < 16; i++) {
      const px = -34 + ((i * 37) % 68), py = 12 + ((i * 23) % 16);
      ctx.fillStyle = `rgba(255,255,255,${0.35 + (i % 4) * 0.14})`;
      ctx.beginPath();
      ctx.arc(px, py, 1.6 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawThrower(ctx, state) {
  figureIndex = 0;
  const team = TEAMS[state.turn];
  if (state.phase === "aim") {
    const leanByShot = { draw: 21, guard: 16, takeout: 27 };
    drawFigure(ctx, HACK.x - 66, HACK.y + 20, team, {
      lean: leanByShot[state.shotType] ?? 21, lunge: true,
      grip: { x: HACK.x - 16, y: HACK.y - 8 },
    });
  } else {
    drawFigure(ctx, HACK.x - 60, HACK.y + 42, team, { lean: 5, point: { x: HACK.x - 6, y: HACK.y - 44 } });
  }
}

export function drawSkip(ctx, state) {
  const team = TEAMS[state.turn];
  const x = HOUSE.x + 152, y = 238;
  drawBrush(ctx, x + 26, y + 4, { x: x + 22, y: y - 104 }, team, 0.12);
  drawFigure(ctx, x, y, team, { lean: -6, signal: true });
  ctx.fillStyle = "rgba(8,26,42,.88)";
  roundRect(ctx, x - 27, y + 12, 54, 20, 4);
  ctx.fill();
  label(ctx, "SKIP", x, y + 27, "#ffd166", 12, "center", 900);
}

export function drawSweepers(ctx, state) {
  const team = TEAMS[state.turn];
  if (state.phase === "slide") {
    const live = state.liveStone;
    const brush = state.turn === 0 || !live
      ? state.brush
      : { x: Math.min(live.x + 74, HOUSE.x + 60), y: live.y };
    if (brush.x > HOUSE.x - 150) {
      for (const side of [-1, 1]) {
        const x = HOUSE.x - 205, y = HOUSE.y + side * 164;
        drawBrush(ctx, x + 28, y + 4, { x: x + 14, y: y - 46 }, team, 0.15);
        drawFigure(ctx, x, y, team, { lean: 4 });
      }
      return;
    }
    const active = state.turn === 1 || state.sweeping;
    const t = performance.now() / 1000;
    for (const side of [-1, 1]) {
      const phase = t * 10 + (side > 0 ? Math.PI : 0);
      const swing = active ? Math.sin(phase) * 19 : 0;
      const headX = brush.x + swing;
      const headY = brush.y + side * 38 + (active ? Math.cos(phase) * 4 : 0);
      const grip = { x: headX - 24, y: headY + side * 6 };
      if (active) { // motion arc behind the brush head
        ctx.save();
        ctx.strokeStyle = "rgba(255,255,255,.5)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(brush.x, headY, 34, side > 0 ? 0.2 : Math.PI - 0.9, side > 0 ? 0.9 : Math.PI - 0.2);
        ctx.stroke();
        ctx.restore();
      }
      drawBrush(ctx, headX, headY, grip, team,
        side * 0.3 + (active ? Math.sin(phase) * 0.2 : 0), active ? 1 : 0);
      drawFigure(ctx, brush.x - 64 + (active ? Math.sin(phase) * 5 : 0), brush.y + side * 48, team, {
        lean: 16 + (active ? Math.sin(phase) * 4.5 : 0), grip,
        bob: active ? Math.abs(Math.sin(phase)) * -4.5 : 0,
      });
    }
    if (state.turn === 0 && state.sweeping) {
      ctx.fillStyle = "#c8102e";
      roundRect(ctx, brush.x - 58, brush.y - 122, 124, 27, 4);
      ctx.fill();
      label(ctx, "SWEEPING!", brush.x + 4, brush.y - 103, "#ffffff", 17, "center", 900);
    }
    return;
  }
  for (const side of [-1, 1]) {
    const x = 548, y = HOUSE.y + side * 134;
    drawBrush(ctx, x + 28, y + 4, { x: x + 14, y: y - 46 }, team, 0.15);
    drawFigure(ctx, x, y, team, { lean: 4 });
  }
}
