// The rival skip reads the house: takeout when you sit shot, guard a house
// it owns, freeze against your stone late, otherwise draw to the button.
// Seeded RNG keeps matches reproducible for tests.
import { HOUSE, HACK, SHOT_TYPES, inHouse } from "./config.js";
import { shotStone } from "./physics.js";

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function planRivalShot(state, difficulty, random = Math.random) {
  const shot = shotStone(state.stones);
  const rivalInHouse = state.stones.some((s) => s.team === 1 && !s.out && inHouse(s));
  const late = state.thrown >= 12;
  let type = "draw", tx = HOUSE.x, ty = HOUSE.y;
  if (shot && shot.team === 0 && late) { type = "freeze"; tx = shot.x - 34; ty = shot.y; }
  else if (shot && shot.team === 0) { type = "takeout"; tx = shot.x; ty = shot.y; }
  else if (shot && shot.team === 1 && rivalInHouse) { type = "guard"; tx = HOUSE.x - 190; ty = HOUSE.y; }
  const preset = SHOT_TYPES.find((s) => s.id === type);
  const aimErr = (random() * 2 - 1) * difficulty.aimErr;
  const powerErr = (random() * 2 - 1) * difficulty.powerErr;
  return {
    type,
    angle: Math.atan2(ty + aimErr - 28 - HACK.y, tx - HACK.x),
    power: preset.power + powerErr,
    curl: random() > 0.5 ? 0.7 : -0.7,
  };
}
export function gradeShot(before, after, team) {
  // Honest feedback: how much the shot improved the thrower's position.
  const best = (list, t) => Math.min(...list.filter((s) => s.team === t && !s.out)
    .map((s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y)), 999);
  const gain = best(before, team) - best(after, team);
  if (gain > 90) return "PERFECT WEIGHT";
  if (gain > 40) return "GREAT SHOT";
  if (gain > 5) return "IN PLAY";
  if (gain > -30) return "HEAVY / LIGHT";
  return "MISSED THE CALL";
}
