// The people on the ice: thrower at the hack, skip at the house, sweepers.
import { HACK, HOUSE, TEAMS } from "./config.js";
import { ellipse, label, line, roundRect } from "./drawing.js";

const SKIN = "#f2c49b";
const PANTS = "#1d3550";

// One clean vector curler. (x, y) is the ice under their feet; lean tips the
// torso toward the house, grip is where both hands hold the brush handle.
function drawFigure(ctx, x, y, team, { lean = 0, grip = null, point = null, lunge = false, bob = 0 } = {}) {
  const hip = { x, y: y - 27 + bob };
  const shoulder = { x: x + lean, y: y - 50 + bob };
  ellipse(ctx, x + 3, y + 4, 24, 6, "rgba(25,60,95,.28)");
  // Legs and shoes.
  const feet = lunge
    ? [{ x: x - 36, y: y + 4 }, { x: x + 20, y: y + 2 }]
    : [{ x: x - 11, y }, { x: x + 12, y }];
  for (const foot of feet) {
    line(ctx, hip.x, hip.y, foot.x, foot.y - 3, PANTS, 8);
    ellipse(ctx, foot.x + 3, foot.y, 9, 4, "#f4f7fa");
  }
  // Torso in team colours with a white chest stripe.
  line(ctx, hip.x, hip.y, shoulder.x, shoulder.y, team.color, 19);
  line(ctx, hip.x + lean * 0.45, hip.y - 11, shoulder.x, shoulder.y + 4, "rgba(255,255,255,.85)", 6);
  // Arms: to the brush grip, pointing a call, or trailing for balance.
  if (grip) {
    line(ctx, shoulder.x, shoulder.y + 4, grip.x, grip.y, team.dark, 7);
    line(ctx, shoulder.x - 3, shoulder.y + 9, grip.x - 4, grip.y + 7, team.dark, 7);
    ellipse(ctx, grip.x, grip.y, 5, 5, SKIN);
  } else if (point) {
    line(ctx, shoulder.x, shoulder.y + 4, point.x, point.y, team.dark, 7);
    line(ctx, shoulder.x, shoulder.y + 6, x - 16, y - 24, team.dark, 7);
  } else {
    line(ctx, shoulder.x, shoulder.y + 4, x + lean + 15, y - 22, team.dark, 7);
    line(ctx, shoulder.x, shoulder.y + 6, x - 15, y - 24, team.dark, 7);
  }
  // Head with a team cap.
  const head = { x: shoulder.x + lean * 0.25, y: shoulder.y - 13 };
  ellipse(ctx, head.x, head.y, 10, 10, SKIN);
  ctx.beginPath();
  ctx.arc(head.x, head.y - 2, 10, Math.PI, Math.PI * 2);
  ctx.fillStyle = team.dark;
  ctx.fill();
  roundRect(ctx, head.x + 2, head.y - 6, 13, 5, 2);
  ctx.fill();
}

// A brush that reads as a brush: pad, bristle fringe and a long handle.
function drawBrush(ctx, headX, headY, grip, team, angle = 0) {
  line(ctx, headX, headY, grip.x, grip.y, "#7a5a33", 5);
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(angle);
  ellipse(ctx, 2, 7, 25, 5, "rgba(25,60,95,.25)");
  ctx.fillStyle = team.color;
  roundRect(ctx, -25, -8, 50, 14, 6);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.9)";
  roundRect(ctx, -25, -8, 50, 5, 3);
  ctx.fill();
  ctx.strokeStyle = "#e8dcc4";
  ctx.lineWidth = 2.4;
  for (let i = -22; i <= 22; i += 5.5) line(ctx, i, 6, i + 2, 13, "#e8dcc4", 2.4);
  ctx.restore();
}

// Thrower in the hack: lunging delivery while aiming, watching once away.
export function drawThrower(ctx, state) {
  const team = TEAMS[state.turn];
  if (state.phase === "aim") {
    const leanByShot = { draw: 17, guard: 13, takeout: 22 };
    drawFigure(ctx, HACK.x - 58, HACK.y + 16, team, {
      lean: leanByShot[state.shotType] ?? 17, lunge: true,
      grip: { x: HACK.x - 14, y: HACK.y - 6 },
    });
  } else {
    drawFigure(ctx, HACK.x - 52, HACK.y + 34, team, { lean: 4 });
  }
}

// Skip at the far end, brush planted, pointing the line into the house.
export function drawSkip(ctx, state) {
  const team = TEAMS[state.turn];
  const x = HOUSE.x + 148, y = 232;
  drawBrush(ctx, x + 20, y + 2, { x: x + 8, y: y - 38 }, team, 0.15);
  drawFigure(ctx, x, y, team, { lean: -5, point: { x: x - 38, y: y - 62 } });
  label(ctx, "SKIP", x, y + 24, "#26547c", 11);
}

// Two sweepers. While a stone slides they flank the brush head the player is
// steering (the rival's pair runs ahead of the rival stone); between shots
// they wait either side of the centre line past the hog line.
export function drawSweepers(ctx, state) {
  const team = TEAMS[state.turn];
  if (state.phase === "slide") {
    const live = state.liveStone;
    const brush = state.turn === 0 || !live
      ? state.brush
      : { x: Math.min(live.x + 74, HOUSE.x + 60), y: live.y };
    // Sweepers peel off to the side lines once the stone reaches the house,
    // instead of standing among the counting stones.
    if (brush.x > HOUSE.x - 150) {
      for (const side of [-1, 1]) {
        const x = HOUSE.x - 196, y = HOUSE.y + side * 158;
        drawBrush(ctx, x + 24, y + 2, { x: x + 12, y: y - 38 }, team, 0.15);
        drawFigure(ctx, x, y, team, { lean: 3 });
      }
      return;
    }
    const active = state.turn === 1 || state.sweeping;
    const t = performance.now() / 1000;
    for (const side of [-1, 1]) {
      const phase = t * 9 + (side > 0 ? Math.PI : 0);
      const swing = active ? Math.sin(phase) * 15 : 0;
      const headX = brush.x + swing;
      const headY = brush.y + side * 34 + (active ? Math.cos(phase) * 3 : 0);
      const grip = { x: headX - 20, y: headY + side * 5 };
      drawBrush(ctx, headX, headY, grip, team, side * 0.3 + (active ? Math.sin(phase) * 0.16 : 0));
      drawFigure(ctx, brush.x - 54 + (active ? Math.sin(phase) * 4 : 0), brush.y + side * 42, team, {
        lean: 13 + (active ? Math.sin(phase) * 3.5 : 0), grip,
        bob: active ? Math.abs(Math.sin(phase)) * -3.5 : 0,
      });
    }
    if (state.turn === 0 && state.sweeping) {
      label(ctx, "SWEEPING!", brush.x + 6, brush.y - 96, "#9a6d05", 16, "center", 900);
    }
    return;
  }
  for (const side of [-1, 1]) {
    const x = 548, y = HOUSE.y + side * 128;
    drawBrush(ctx, x + 24, y + 2, { x: x + 12, y: y - 38 }, team, 0.15);
    drawFigure(ctx, x, y, team, { lean: 3 });
  }
}
