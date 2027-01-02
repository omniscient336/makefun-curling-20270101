// Hammer & House v4 — sheet geometry, teams, match formats, difficulties.
export const VIEW = { width: 1280, height: 720 };
export const SHEET = { x: 70, y: 128, width: 1140, height: 452 };
export const HOUSE = { x: 1015, y: 354, radii: [128, 84, 42, 12] };
export const HACK = { x: 205, y: 354 };
export const HOG_X = 470;              // hog line: stone must cross it
export const GUARD_ZONE_X = 800;       // free-guard zone starts here
export const STONE_R = 19;
export const STONES_PER_END = 8;       // authentic: 8 stones a side
export const TEAMS = [
  { id: "you", name: "YOU", club: "AURORA", color: "#0e7c86", dark: "#084c53", light: "#7fd4dc" },
  { id: "rival", name: "RIVAL", club: "EMBER", color: "#e07b24", dark: "#8f4a0e", light: "#ffc38a" },
];
export const FORMATS = [
  { id: "quick", name: "QUICK MATCH", ends: 4 },
  { id: "championship", name: "CHAMPIONSHIP", ends: 8 },
];
export const DIFFICULTIES = [
  { id: "club", name: "CLUB", aimErr: 26, powerErr: 34 },
  { id: "provincial", name: "PROVINCIAL", aimErr: 14, powerErr: 18 },
  { id: "championship", name: "CHAMPIONSHIP", aimErr: 6, powerErr: 8 },
];
export const ICE = { friction: 58, sweptFriction: 27, curlAccel: 12, restitution: 0.92, stopSpeed: 4 };
export const SHOT = { minPower: 140, maxPower: 640 };
// Presets calibrated by simulation in tests: draw rests in the house,
// guard stops in the free-guard zone, freeze kisses the shot stone,
// takeout removes it and stays.
export const SHOT_TYPES = [
  { id: "draw", name: "DRAW", power: 308, target: "button", blurb: "rest on the button" },
  { id: "guard", name: "GUARD", power: 282, target: "guard", blurb: "shield the house" },
  { id: "freeze", name: "FREEZE", power: 318, target: "freeze", blurb: "kiss shot stone" },
  { id: "takeout", name: "TAKEOUT", power: 455, target: "shot", blurb: "remove + stay" },
];
export const distToButton = (s) => Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y);
export const inHouse = (s) => distToButton(s) <= HOUSE.radii[0] + STONE_R;
export const inGuardZone = (s) => !s.out && s.x >= GUARD_ZONE_X && s.x < HOUSE.x - HOUSE.radii[0] && Math.abs(s.y - HOUSE.y) < 150;
