// Stone motion: friction, curl, sweeping and collisions.
import { HOUSE, ICE, SHEET, STONE_RADIUS } from "./config.js";

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, moving: false, out: false, trail: [] };
}

export function launchStone(stone, angle, power, curl) {
  stone.vx = Math.cos(angle) * power;
  stone.vy = Math.sin(angle) * power;
  stone.spin = curl;
  stone.moving = true;
  stone.trail = [];
}

export function stepStones(stones, dt, sweeping, brush) {
  for (const stone of stones) {
    if (!stone.moving || stone.out) continue;
    const speed = Math.hypot(stone.vx, stone.vy);
    if (speed <= ICE.stopSpeed) { stopStone(stone); continue; }
    const swept = sweeping && brushNear(brush, stone);
    const friction = swept ? ICE.sweptFriction : ICE.friction;
    const ux = stone.vx / speed, uy = stone.vy / speed;
    // Curl grows as the stone slows, the way a real handle bites late.
    const curlPull = ICE.curlAccel * stone.spin * (1.25 - Math.min(1, speed / 420));
    stone.vx += (-ux * friction - uy * curlPull) * dt;
    stone.vy += (-uy * friction + ux * curlPull) * dt;
    stone.x += stone.vx * dt;
    stone.y += stone.vy * dt;
    recordTrail(stone, swept);
    if (leftSheet(stone)) { stone.out = true; stone.moving = false; }
  }
  collideStones(stones);
  return stones.some((s) => s.moving && !s.out);
}

function brushNear(brush, stone) {
  if (!brush) return false;
  return Math.hypot(brush.x - stone.x, brush.y - stone.y) < 190;
}

function recordTrail(stone, swept) {
  const last = stone.trail[stone.trail.length - 1];
  if (!last || Math.hypot(stone.x - last.x, stone.y - last.y) > 9) {
    stone.trail.push({ x: stone.x, y: stone.y, swept });
    if (stone.trail.length > 140) stone.trail.shift();
  }
}

function leftSheet(stone) {
  const pastBackLine = stone.x > HOUSE.x + HOUSE.radii[0] + 90;
  const offSide = stone.y < SHEET.y - 6 || stone.y > SHEET.y + SHEET.height + 6;
  const backHome = stone.x < SHEET.x + 30;
  return pastBackLine || offSide || backHome;
}

function stopStone(stone) {
  stone.vx = 0; stone.vy = 0; stone.moving = false;
}

export function collideStones(stones) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = STONE_RADIUS * 2;
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist, ny = dy / dist;
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = rel * ICE.restitution;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = Math.hypot(a.vx, a.vy) > ICE.stopSpeed;
      b.moving = true;
      a.hitFlash = b.hitFlash = 1;
    }
  }
}

export function scoreEnd(stones) {
  const counting = stones
    .filter((s) => !s.out)
    .map((s) => ({ team: s.team, dist: Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) }))
    .filter((s) => s.dist <= HOUSE.radii[0] + STONE_RADIUS)
    .sort((a, b) => a.dist - b.dist);
  if (!counting.length) return { team: -1, points: 0 };
  const winner = counting[0].team;
  let points = 0;
  for (const stone of counting) {
    if (stone.team !== winner) break;
    points++;
  }
  return { team: winner, points };
}
