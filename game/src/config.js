// Sheet geometry and match rules for Hammer & House.
export const VIEW = { width: 1280, height: 720 };
export const SHEET = { x: 56, y: 118, width: 1168, height: 500 };
export const HOUSE = { x: 1036, y: 368, radii: [132, 88, 44, 13] };
export const HACK = { x: 196, y: 368 };
export const STONE_RADIUS = 17;
export const STONES_PER_END = 6;
export const ENDS_IN_MATCH = 4;
export const TEAMS = [
  { id: "you", name: "YOU", color: "#d7263d", dark: "#8f1224", light: "#ff7a8a" },
  { id: "rival", name: "RIVAL", color: "#f4b41a", dark: "#9a6d05", light: "#ffd97a" },
];
export const ICE = {
  friction: 62,          // px/s^2 rolling resistance on a clean sheet
  sweptFriction: 30,     // sweeping halves the bite of the pebble
  curlAccel: 26,         // sideways pull from the handle you put on
  restitution: 0.92,     // stone-on-stone bounce
  stopSpeed: 4,
};
export const SHOT = { minPower: 150, maxPower: 620, defaultPower: 392 };
export function houseDistance(stone) {
  return Math.hypot(stone.x - HOUSE.x, stone.y - HOUSE.y);
}
export function inHouse(stone) {
  return houseDistance(stone) <= HOUSE.radii[0] + STONE_RADIUS;
}
