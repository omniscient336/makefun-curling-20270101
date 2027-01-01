// Match flow: aim, throw, sweep, score the end, hand over the hammer.
import {
  ENDS_IN_MATCH, HACK, HOUSE, SHOT, SHOT_BUTTONS, SHOT_TYPES, SOUND_BUTTON,
  STONES_PER_END, TEAMS, houseDistance, inHouse,
} from "./config.js";
import { launchStone, makeStone, scoreEnd, stepStones } from "./physics.js";
import { planRivalShot, rivalCall } from "./ai.js";
import { drawScene } from "./render.js";

const canvas = document.getElementById("ice");
const ctx = canvas.getContext("2d");
const state = freshMatch();
let lastTime = performance.now();
let rivalTimer = 0;

function freshMatch() {
  return {
    phase: "aim", end: 1, hammer: 0, turn: 1,
    stones: [], thrown: [0, 0], score: [0, 0],
    aimAngle: 0, power: SHOT.defaultPower, curl: -0.55,
    brush: { x: 700, y: 300 }, sweeping: false,
    shotType: "draw", rivalKind: "", soundOn: true,
    stats: { shots: 0, house: 0, hits: 0 }, hitCounted: false, endScores: [],
    message: "", hint: "", bannerTitle: "", bannerText: "",
    liveStone: null,
  };
}

function startEnd() {
  state.stones = [];
  state.thrown = [0, 0];
  state.turn = 1 - state.hammer;
  state.phase = "aim";
  announceTurn();
  maybeRival();
}

function announceTurn() {
  if (state.turn === 0) {
    state.message = `Your stone ${state.thrown[0] + 1} of ${STONES_PER_END} — aim at the house`;
    state.hint = "1/2/3 shot call · mouse aims · wheel power · A/D curl · SPACE throws · hold SPACE to sweep";
  } else {
    state.message = "Rival is reading the ice…";
    state.hint = "Watch the line: guards sit short of the house, takeouts hit shot stone";
  }
}

function maybeRival() {
  if (state.phase === "aim" && state.turn === 1) rivalTimer = 0.9;
}

// Picking a shot call presets power and aims at that shot's target;
// the player can still fine-tune aim, power and curl afterwards.
function selectShot(id) {
  const preset = SHOT_TYPES.find((shot) => shot.id === id);
  if (!preset) return;
  state.shotType = id;
  state.power = preset.power;
  let target = { x: HOUSE.x, y: HOUSE.y };
  if (preset.target === "guard") target = { x: HOUSE.x - 235, y: HOUSE.y };
  if (preset.target === "shot") {
    const shot = state.stones
      .filter((stone) => !stone.out && stone.team === 1 && inHouse(stone))
      .sort((a, b) => houseDistance(a) - houseDistance(b))[0];
    if (shot) target = shot;
  }
  state.aimAngle = Math.atan2(target.y - HACK.y, target.x - HACK.x);
  state.message = `${preset.name} called — stone ${state.thrown[0] + 1} of ${STONES_PER_END}`;
  blip(330, 0.05);
}

function throwStone(angle, power, curl) {
  const stone = makeStone(state.turn, HACK.x, HACK.y);
  state.stones.push(stone);
  state.thrown[state.turn]++;
  if (state.turn === 0) { state.stats.shots++; state.hitCounted = false; }
  state.liveStone = stone;
  launchStone(stone, angle, power, curl);
  state.phase = "slide";
  state.message = state.turn === 0
    ? "Away it goes — sweep to carry it farther!"
    : rivalCall(state.rivalKind || "draw");
  state.hint = state.turn === 0
    ? "Move the brush ahead of the stone and hold SPACE (or mouse) to sweep"
    : "Your sweepers stay off a rival stone — plan the reply";
  blip(220, 0.08);
}

function finishStone() {
  state.sweeping = false;
  if (state.turn === 0 && state.liveStone && !state.liveStone.out && inHouse(state.liveStone)) {
    state.stats.house++;
  }
  const done = state.thrown[0] >= STONES_PER_END && state.thrown[1] >= STONES_PER_END;
  if (done) return finishEnd();
  state.turn = 1 - state.turn;
  state.phase = "aim";
  state.aimAngle = 0;
  state.power = SHOT.defaultPower;
  announceTurn();
  maybeRival();
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.endScores.push(result.team === 0 ? `${result.points}-0`
    : result.team === 1 ? `0-${result.points}` : "0-0");
  if (result.team >= 0) {
    state.score[result.team] += result.points;
    state.hammer = 1 - result.team;
    state.bannerTitle = `${TEAMS[result.team].name} SCORE ${result.points}`;
    state.bannerText = `End ${state.end} done · score ${state.score[0]}–${state.score[1]} · hammer to ${TEAMS[state.hammer].name}`;
  } else {
    state.bannerTitle = "BLANK END";
    state.bannerText = `No stone counted · hammer stays with ${TEAMS[state.hammer].name}`;
  }
  if (state.end >= ENDS_IN_MATCH) {
    state.phase = "match";
    const winner = state.score[0] === state.score[1] ? -1 : (state.score[0] > state.score[1] ? 0 : 1);
    state.bannerTitle = winner < 0 ? "MATCH TIED" : `${TEAMS[winner].name} WIN THE MATCH`;
    state.bannerText = `Final score ${state.score[0]}–${state.score[1]} over ${ENDS_IN_MATCH} ends`;
  } else {
    state.phase = "end";
  }
  state.message = state.bannerTitle;
  state.hint = "";
}

function nextEnd() {
  state.end++;
  startEnd();
}

function update(dt) {
  if (state.frozen) return;
  if (state.phase === "aim" && state.turn === 1 && rivalTimer > 0) {
    rivalTimer -= dt;
    if (rivalTimer <= 0) {
      const plan = planRivalShot(state);
      state.rivalKind = plan.kind;
      throwStone(plan.angle, plan.power, plan.curl);
    }
  }
  if (state.phase === "slide") {
    const sweeping = state.turn === 0 && state.sweeping;
    const stillMoving = stepStones(state.stones, dt, sweeping, state.brush);
    if (state.turn === 0 && !state.hitCounted &&
        state.stones.some((stone) => stone !== state.liveStone && stone.hitFlash > 0)) {
      state.stats.hits++;
      state.hitCounted = true;
    }
    if (!stillMoving) finishStone();
  }
}

function frame(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

canvas.addEventListener("mousemove", (event) => {
  const point = canvasPoint(event);
  state.brush = point;
  if (state.phase === "aim" && state.turn === 0) {
    state.aimAngle = Math.atan2(point.y - HACK.y, Math.max(60, point.x - HACK.x));
  }
});
canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  state.power = clamp(state.power - Math.sign(event.deltaY) * 14, SHOT.minPower, SHOT.maxPower);
}, { passive: false });
canvas.addEventListener("mousedown", (event) => {
  const point = canvasPoint(event);
  const inside = (box) => point.x >= box.x && point.x <= box.x + box.width &&
                          point.y >= box.y && point.y <= box.y + box.height;
  if (inside(SOUND_BUTTON)) { state.soundOn = !state.soundOn; return; }
  const button = SHOT_BUTTONS.find(inside);
  if (button) {
    if (state.phase === "aim" && state.turn === 0) selectShot(button.id);
    return;
  }
  if (state.phase === "end") return nextEnd();
  if (state.phase === "aim" && state.turn === 0) throwStone(state.aimAngle, state.power, state.curl);
  else if (state.phase === "slide") state.sweeping = true;
});
window.addEventListener("mouseup", () => { state.sweeping = false; });
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "m") state.soundOn = !state.soundOn;
  if (key === "r" && state.phase === "match") Object.assign(state, freshMatch()), startEnd();
  if (state.phase === "end" && key === " ") return nextEnd();
  if (state.phase === "aim" && state.turn === 0) {
    if (key === "arrowup") state.power = clamp(state.power + 12, SHOT.minPower, SHOT.maxPower);
    if (key === "arrowdown") state.power = clamp(state.power - 12, SHOT.minPower, SHOT.maxPower);
    if (key === "arrowleft") state.aimAngle -= 0.008;
    if (key === "arrowright") state.aimAngle += 0.008;
    if (key === "1") selectShot("draw");
    if (key === "2") selectShot("guard");
    if (key === "3") selectShot("takeout");
    if (key === "a") state.curl = clamp(state.curl - 0.15, -1, 1);
    if (key === "d") state.curl = clamp(state.curl + 0.15, -1, 1);
    if (key === " ") throwStone(state.aimAngle, state.power, state.curl);
  } else if (state.phase === "slide" && key === " ") {
    state.sweeping = true;
  }
  if (key === " ") event.preventDefault();
});
window.addEventListener("keyup", (event) => {
  if (event.key === " ") state.sweeping = false;
});

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

let audio = null;
function blip(freq, seconds) {
  if (!state.soundOn) return;
  try {
    audio = audio || new AudioContext();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.05, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + seconds);
  } catch { /* sound is decoration */ }
}

// Staged scenes for the entry screenshots: ?shot=1..4, real game rendering
// of late-end states with a crowded house, guards and both teams on the ice.
function stageShot(which) {
  const place = (team, x, y, trailFrom) => {
    const stone = makeStone(team, x, y);
    stone.spin = team === 0 ? -0.6 : 0.6;
    if (trailFrom) {
      for (let i = 0; i <= 26; i++) {
        const t = i / 26;
        stone.trail.push({
          x: trailFrom.x + (x - trailFrom.x) * t,
          y: trailFrom.y + (y - trailFrom.y) * t + Math.sin(t * 3.1) * 12,
          swept: t > 0.45,
        });
      }
    }
    state.stones.push(stone);
    return stone;
  };
  state.score = [3, 2];
  state.end = 4;
  state.hammer = 0;
  state.stats = { shots: 5, house: 3, hits: 2 };
  state.endScores = ["2-0", "0-2", "1-0"];
  if (which === 1) {
    // Cover: last stone of the match, hammer in hand, house packed.
    place(1, HOUSE.x - 8, HOUSE.y - 14);          // rival shot stone
    place(0, HOUSE.x + 34, HOUSE.y + 26);
    place(1, HOUSE.x - 52, HOUSE.y + 40);
    place(0, HOUSE.x + 72, HOUSE.y - 44);
    place(1, HOUSE.x - 84, HOUSE.y - 62);
    place(0, HOUSE.x - 26, HOUSE.y + 96);
    place(1, HOUSE.x + 104, HOUSE.y + 58);
    place(0, HOUSE.x - 238, HOUSE.y - 52);        // your guard
    place(1, HOUSE.x - 206, HOUSE.y + 66);        // rival guard
    place(0, HOUSE.x - 128, HOUSE.y + 18);
    state.thrown = [5, 6];
    state.turn = 0;
    state.shotType = "draw";
    state.aimAngle = -0.018;
    state.power = 332;
    state.message = "Last stone — draw inside shot stone to win the match";
    state.hint = "1/2/3 shot call · mouse aims · wheel power · A/D curl · SPACE throws";
  } else if (which === 2) {
    place(1, HOUSE.x - 24, HOUSE.y + 18);
    place(0, HOUSE.x + 48, HOUSE.y - 40);
    place(1, HOUSE.x - 76, HOUSE.y - 58);
    place(0, HOUSE.x - 196, HOUSE.y + 84);        // guard
    place(1, HOUSE.x - 348, HOUSE.y - 136);       // guard
    place(0, HOUSE.x - 34, HOUSE.y + 94);
    const live = place(0, 736, 322, { x: HACK.x, y: HACK.y });
    state.liveStone = live;
    state.end = 3;
    state.thrown = [4, 3];
    state.turn = 0;
    state.phase = "slide";
    state.shotType = "draw";
    state.brush = { x: 824, y: 300 };
    state.sweeping = true;
    state.stats = { shots: 4, house: 2, hits: 1 };
    state.endScores = ["2-0", "0-2"];
    state.message = "Away it goes — sweep to carry it farther!";
    state.hint = "Steer the sweepers ahead of the stone and hold SPACE to sweep";
  } else if (which === 3) {
    place(0, HOUSE.x - 12, HOUSE.y - 18);
    place(0, HOUSE.x + 40, HOUSE.y + 34);
    place(1, HOUSE.x - 62, HOUSE.y + 52);
    place(0, HOUSE.x + 84, HOUSE.y - 30);
    place(1, HOUSE.x + 16, HOUSE.y - 84);
    place(0, HOUSE.x - 96, HOUSE.y - 44);
    place(1, HOUSE.x + 108, HOUSE.y + 66);
    place(0, HOUSE.x - 44, HOUSE.y + 104);
    place(1, HOUSE.x - 222, HOUSE.y - 58);        // spent guard
    place(0, HOUSE.x - 186, HOUSE.y + 78);        // spent guard
    place(1, HOUSE.x + 148, HOUSE.y - 104);
    place(1, HOUSE.x - 146, HOUSE.y + 122);
    state.end = 3;
    state.turn = 0;
    state.thrown = [6, 6];
    state.phase = "end";
    state.bannerTitle = "YOU SCORE 2";
    state.bannerText = "End 3 done · score 5–2 · hammer to RIVAL";
    state.score = [5, 2];
    state.hammer = 1;
    state.stats = { shots: 6, house: 4, hits: 2 };
    state.endScores = ["2-0", "0-2", "2-0"];
    state.message = "YOU SCORE 2";
    state.hint = "";
  } else {
    place(0, HOUSE.x + 30, HOUSE.y - 38).hitFlash = 1;   // shot stone, just hit
    place(0, HOUSE.x - 44, HOUSE.y + 44);
    place(1, HOUSE.x + 76, HOUSE.y + 36);
    place(0, HOUSE.x - 88, HOUSE.y - 66);
    place(1, HOUSE.x - 18, HOUSE.y + 98);
    place(0, HOUSE.x + 112, HOUSE.y - 78);
    place(1, HOUSE.x - 214, HOUSE.y + 58);        // guard
    place(0, HOUSE.x - 168, HOUSE.y - 84);        // guard
    place(1, HOUSE.x + 118, HOUSE.y + 100);
    const live = place(1, HOUSE.x - 58, HOUSE.y - 6, { x: HACK.x, y: HACK.y });
    live.hitFlash = 1;
    state.liveStone = live;
    state.score = [3, 3];
    state.thrown = [5, 5];
    state.turn = 1;
    state.phase = "slide";
    state.rivalKind = "takeout";
    state.shotType = "takeout";
    state.message = "Rival calls the takeout — shot stone is moving!";
    state.hint = "Your sweepers stay off a rival stone — plan the reply";
  }
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) { stageShot(Number(shot)); state.frozen = true; }
else startEnd();
requestAnimationFrame(frame);
window.hammerHouse = state; // exposed for headless gameplay tests
