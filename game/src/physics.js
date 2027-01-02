// Stone motion: friction, late-biting curl, sweeping, elastic collisions,
// hog-line and out-of-play rules, standard end scoring.
import { HOUSE, HOG_X, ICE, SHEET, STONE_R, distToButton } from "./config.js";

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, moving: false, out: false, trail: [], hitFlash: 0, crossedHog: false };
}
export function launchStone(s, angle, power, curl) {
  s.vx = Math.cos(angle) * power; s.vy = Math.sin(angle) * power;
  s.spin = curl; s.moving = true; s.trail = []; s.crossedHog = false;
}
export function stepStones(stones, dt, sweeping, brush) {
  for (const s of stones) {
    if (!s.moving || s.out) continue;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed <= ICE.stopSpeed) { s.vx = s.vy = 0; s.moving = false; applyHogRule(s); continue; }
    const swept = sweeping && brush && Math.hypot(brush.x - s.x, brush.y - s.y) < 200;
    const friction = swept ? ICE.sweptFriction : ICE.friction;
    const ux = s.vx / speed, uy = s.vy / speed;
    const curlPull = ICE.curlAccel * s.spin * (1.3 - Math.min(1, speed / 420));
    s.vx += (-ux * friction - uy * curlPull) * dt;
    s.vy += (-uy * friction + ux * curlPull) * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.x > HOG_X) s.crossedHog = true;
    const last = s.trail[s.trail.length - 1];
    if (!last || Math.hypot(s.x - last.x, s.y - last.y) > 8) {
      s.trail.push({ x: s.x, y: s.y, swept });
      if (s.trail.length > 160) s.trail.shift();
    }
    if (s.x > HOUSE.x + HOUSE.radii[0] + 96 || s.y < SHEET.y - 4 || s.y > SHEET.y + SHEET.height + 4) {
      s.out = true; s.moving = false;
    }
    if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt * 3);
  }
  collide(stones);
  return stones.some((s) => s.moving && !s.out);
}
// A stone that never crosses the hog line is removed (unless it touched
// another stone in play — simplified: any collision marks it live).
export function applyHogRule(s) {
  if (!s.crossedHog && !s.touchedStone) s.out = true;
}
function collide(stones) {
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (a.out || b.out) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = STONE_R * 2;
    if (d === 0 || d >= min) continue;
    const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
    a.x -= nx * overlap; a.y -= ny * overlap; b.x += nx * overlap; b.y += ny * overlap;
    a.touchedStone = b.touchedStone = true; a.crossedHog = b.crossedHog = true;
    const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (rel <= 0) continue;
    const imp = rel * ICE.restitution;
    a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
    a.moving = Math.hypot(a.vx, a.vy) > ICE.stopSpeed; b.moving = true;
    a.hitFlash = b.hitFlash = 1;
  }
}
export function scoreEnd(stones) {
  const counting = stones.filter((s) => !s.out)
    .map((s) => ({ team: s.team, dist: distToButton(s) }))
    .filter((s) => s.dist <= HOUSE.radii[0] + STONE_R)
    .sort((a, b) => a.dist - b.dist);
  if (!counting.length) return { team: -1, points: 0 };
  const winner = counting[0].team; let points = 0;
  for (const s of counting) { if (s.team !== winner) break; points++; }
  return { team: winner, points };
}
export function shotStone(stones) {
  const live = stones.filter((s) => !s.out && distToButton(s) <= HOUSE.radii[0] + STONE_R)
    .sort((a, b) => distToButton(a) - distToButton(b));
  return live[0] || null;
}
// Simulate a throw on empty ice for the aim preview ghost.
export function previewPath(angle, power, curl) {
  const ghost = makeStone(0, 205, 354); launchStone(ghost, angle, power, curl);
  const pts = [];
  for (let i = 0; i < 900 && ghost.moving && !ghost.out; i++) {
    stepStones([ghost], 1 / 60, false, null);
    if (i % 6 === 0) pts.push({ x: ghost.x, y: ghost.y });
  }
  return { pts, rest: { x: ghost.x, y: ghost.y }, out: ghost.out };
}
