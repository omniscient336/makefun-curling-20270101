import { describe, it } from "node:test";
import assert from "node:assert/strict";
const expect=(v)=>({toBe:(e)=>assert.equal(v,e),toEqual:(e)=>assert.deepEqual(v,e),toBeGreaterThan:(e)=>assert.ok(v>e,e),toBeLessThan:(e)=>assert.ok(v<e,e)});
import { HOUSE, HACK, SHOT_TYPES, inHouse, inGuardZone } from "../../game/src/config.js";
import { makeStone, launchStone, stepStones, scoreEnd, previewPath } from "../../game/src/physics.js";
import { planRivalShot, mulberry32 } from "../../game/src/ai.js";
import { DIFFICULTIES } from "../../game/src/config.js";

function throwAt(tx, ty, power, curl = 0.6, stones = []) {
  const s = makeStone(0, HACK.x, HACK.y);
  launchStone(s, Math.atan2(ty - HACK.y, tx - HACK.x), power, curl);
  const all = [...stones, s];
  for (let i = 0; i < 2000 && stepStones(all, 1 / 60, false, null); i++);
  return s;
}
const preset = (id) => SHOT_TYPES.find((s) => s.id === id).power;

describe("shot presets", () => {
  it("draw rests in the house", () => {
    const s = throwAt(HOUSE.x, HOUSE.y, preset("draw"));
    expect(s.out).toBe(false); expect(inHouse(s)).toBe(true);
  });
  it("guard stops in the free-guard zone", () => {
    const s = throwAt(HOUSE.x - 190, HOUSE.y, preset("guard"));
    expect(s.out).toBe(false); expect(inGuardZone(s)).toBe(true);
  });
  it("takeout removes the shot stone and stays in play", () => {
    const victim = makeStone(1, HOUSE.x, HOUSE.y); victim.crossedHog = true;
    const s = throwAt(HOUSE.x, HOUSE.y, preset("takeout"), 0, [victim]);
    expect(Math.hypot(victim.x - HOUSE.x, victim.y - HOUSE.y)).toBeGreaterThan(60);
    expect(s.out).toBe(false);
  });
  it("sweeping carries the stone farther", () => {
    const plain = throwAt(HOUSE.x, HOUSE.y, preset("draw"), 0);
    const s = makeStone(0, HACK.x, HACK.y);
    launchStone(s, 0, preset("draw"), 0);
    for (let i = 0; i < 2000 && stepStones([s], 1 / 60, true, { x: s.x, y: s.y }); i++);
    expect(s.x).toBeGreaterThan(plain.x + 60);
  });
  it("hog-line rule removes a stone that stops short", () => {
    const s = throwAt(HOUSE.x, HOUSE.y, 160, 0);
    expect(s.out).toBe(true);
  });
  it("curl bends the path sideways", () => {
    const straight = throwAt(HOUSE.x, HOUSE.y, preset("draw"), 0);
    const curled = throwAt(HOUSE.x, HOUSE.y, preset("draw"), 1);
    expect(Math.abs(curled.y - straight.y)).toBeGreaterThan(25);
  });
});
describe("scoring", () => {
  it("counts only stones nearer than opponent best", () => {
    const a = makeStone(0, HOUSE.x + 10, HOUSE.y);
    const b = makeStone(0, HOUSE.x + 30, HOUSE.y);
    const c = makeStone(1, HOUSE.x + 55, HOUSE.y);
    expect(scoreEnd([a, b, c])).toEqual({ team: 0, points: 2 });
  });
  it("blank end scores nothing", () => {
    expect(scoreEnd([makeStone(0, 300, 354)])).toEqual({ team: -1, points: 0 });
  });
});
describe("rival skip", () => {
  it("takes out your shot stone", () => {
    const mine = makeStone(0, HOUSE.x, HOUSE.y);
    const plan = planRivalShot({ stones: [mine], thrown: 4 }, DIFFICULTIES[2], mulberry32(3));
    expect(plan.type).toBe("takeout");
  });
  it("is deterministic with a seeded RNG", () => {
    const a = planRivalShot({ stones: [], thrown: 0 }, DIFFICULTIES[1], mulberry32(9));
    const b = planRivalShot({ stones: [], thrown: 0 }, DIFFICULTIES[1], mulberry32(9));
    expect(a).toEqual(b);
  });
});
describe("aim preview", () => {
  it("ghost rest matches a real throw", () => {
    const p = previewPath(0, preset("draw"), 0);
    const s = throwAt(HOUSE.x, HOUSE.y, preset("draw"), 0);
    expect(Math.hypot(p.rest.x - s.x, p.rest.y - s.y)).toBeLessThan(6);
  });
});
