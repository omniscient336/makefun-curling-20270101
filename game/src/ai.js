// The rival skip: draws to the button, guards a lead, or takes out shot stone.
import { HACK, HOUSE, ICE, inHouse, houseDistance } from "./config.js";

function powerToReach(distance) {
  return Math.sqrt(2 * ICE.friction * Math.max(60, distance)) * 1.02;
}

// Seeded RNG (mulberry32) so tests can replay a match deterministically;
// the game itself passes no seed and keeps using Math.random.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function planRivalShot(state, random = Math.random) {
  const jitter = (amount) => (random() * 2 - 1) * amount;
  const mine = state.stones.filter((s) => s.team === 1 && !s.out);
  const theirs = state.stones.filter((s) => s.team === 0 && !s.out);
  const shot = [...state.stones.filter((s) => !s.out && inHouse(s))]
    .sort((a, b) => houseDistance(a) - houseDistance(b))[0];
  let targetX = HOUSE.x + jitter(26);
  let targetY = HOUSE.y + jitter(30);
  let kind = "draw";
  if (shot && shot.team === 0 && mine.length >= 2) {
    // Takeout: hit the shot stone square and roll to the wing.
    targetX = shot.x; targetY = shot.y; kind = "takeout";
  } else if (shot && shot.team === 1 && state.thrown[1] < 3) {
    // Guard the house we already own.
    targetX = HOUSE.x - 235; targetY = HOUSE.y + jitter(46); kind = "guard";
  } else if (theirs.length && !mine.length) {
    targetX = HOUSE.x - 14; targetY = HOUSE.y + jitter(18); kind = "draw";
  }
  const dx = targetX - HACK.x, dy = targetY - HACK.y;
  const distance = Math.hypot(dx, dy);
  const curl = dy > 8 ? -0.7 : dy < -8 ? 0.7 : (random() < 0.5 ? -0.55 : 0.55);
  const angle = Math.atan2(dy, dx) + jitter(0.006) - curl * 0.018;
  let power = powerToReach(distance) + jitter(9);
  if (kind === "takeout") power *= 1.28;
  if (kind === "guard") power *= 0.97;
  return { angle, power, curl, kind };
}

export function rivalCall(kind) {
  if (kind === "takeout") return "Rival calls the takeout!";
  if (kind === "guard") return "Rival lays a guard.";
  return "Rival draws to the button.";
}
