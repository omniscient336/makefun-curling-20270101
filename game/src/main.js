// Match flow: aim, throw, sweep, score the end, hand over the hammer.
import { ENDS_IN_MATCH, HACK, HOUSE, SHOT, STONES_PER_END, TEAMS } from "./config.js";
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
    state.hint = "Mouse aims · wheel or ↑↓ power · A/D curl · SPACE or click throws · hold SPACE to sweep";
  } else {
    state.message = "Rival is reading the ice…";
    state.hint = "Watch the line: guards sit short of the house, takeouts hit shot stone";
  }
}

function maybeRival() {
  if (state.phase === "aim" && state.turn === 1) rivalTimer = 0.9;
}

function throwStone(angle, power, curl) {
  const stone = makeStone(state.turn, HACK.x, HACK.y);
  state.stones.push(stone);
  state.thrown[state.turn]++;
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
    if (!stepStones(state.stones, dt, sweeping, state.brush)) finishStone();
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
canvas.addEventListener("mousedown", () => {
  if (state.phase === "end") return nextEnd();
  if (state.phase === "aim" && state.turn === 0) throwStone(state.aimAngle, state.power, state.curl);
  else if (state.phase === "slide") state.sweeping = true;
});
window.addEventListener("mouseup", () => { state.sweeping = false; });
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "r" && state.phase === "match") Object.assign(state, freshMatch()), startEnd();
  if (state.phase === "end" && key === " ") return nextEnd();
  if (state.phase === "aim" && state.turn === 0) {
    if (key === "arrowup") state.power = clamp(state.power + 12, SHOT.minPower, SHOT.maxPower);
    if (key === "arrowdown") state.power = clamp(state.power - 12, SHOT.minPower, SHOT.maxPower);
    if (key === "arrowleft") state.aimAngle -= 0.008;
    if (key === "arrowright") state.aimAngle += 0.008;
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

// Staged scenes for the entry screenshots: ?shot=1..4, real game rendering.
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
  state.end = 3;
  state.hammer = 0;
  if (which === 1) {
    place(1, HOUSE.x - 18, HOUSE.y - 34);
    place(0, HOUSE.x + 38, HOUSE.y + 30);
    place(1, HOUSE.x - 238, HOUSE.y + 58);
    place(0, HOUSE.x - 74, HOUSE.y - 82);
    state.thrown = [2, 3];
    state.turn = 0;
    state.aimAngle = -0.045;
    state.power = 408;
    state.message = "Your stone 3 of 6 — draw inside the rival's shot stone";
    state.hint = "Mouse aims · wheel or ↑↓ power · A/D curl · SPACE or click throws · hold SPACE to sweep";
  } else if (which === 2) {
    place(1, HOUSE.x - 30, HOUSE.y + 22);
    place(0, HOUSE.x + 52, HOUSE.y - 48);
    const live = place(0, 760, 318, { x: HACK.x, y: HACK.y });
    live.moving = false;
    state.thrown = [3, 2];
    state.turn = 0;
    state.phase = "slide";
    state.brush = { x: 838, y: 292 };
    state.sweeping = true;
    state.message = "Away it goes — sweep to carry it farther!";
    state.hint = "Move the brush ahead of the stone and hold SPACE (or mouse) to sweep";
  } else if (which === 3) {
    place(0, HOUSE.x - 10, HOUSE.y - 16);
    place(0, HOUSE.x + 44, HOUSE.y + 36);
    place(1, HOUSE.x - 66, HOUSE.y + 58);
    place(1, HOUSE.x - 228, HOUSE.y - 64);
    state.thrown = [6, 6];
    state.phase = "end";
    state.bannerTitle = "YOU SCORE 2";
    state.bannerText = "End 3 done · score 5–2 · hammer to RIVAL";
    state.score = [5, 2];
    state.hammer = 1;
    state.message = "YOU SCORE 2";
  } else {
    place(0, HOUSE.x - 6, HOUSE.y + 8);
    place(1, HOUSE.x + 96, HOUSE.y - 70, { x: HACK.x, y: HACK.y });
    place(1, HOUSE.x - 188, HOUSE.y + 84);
    place(0, HOUSE.x - 92, HOUSE.y - 96);
    state.thrown = [4, 4];
    state.turn = 1;
    state.phase = "slide";
    state.message = "Rival calls the takeout!";
    state.hint = "Your sweepers stay off a rival stone — plan the reply";
  }
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) { stageShot(Number(shot)); state.frozen = true; }
else startEnd();
requestAnimationFrame(frame);
