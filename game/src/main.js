// Match flow: menu (format + rival difficulty) -> alternating throws with
// shot calls -> sweeping -> end scoring with hammer passing -> scorecard.
import { VIEW, HOUSE, HACK, TEAMS, FORMATS, DIFFICULTIES, SHOT_TYPES, STONES_PER_END, SHOT } from "./config.js";
import { makeStone, launchStone, stepStones, scoreEnd, shotStone, previewPath } from "./physics.js";
import { planRivalShot, gradeShot, mulberry32 } from "./ai.js";
import { drawScene } from "./render.js";
import { sfx, toggleMute } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const rng = mulberry32(20270101);

const st = {
  phase: "menu", formatIndex: 1, difficultyIndex: 1,
  formats: FORMATS, difficulties: DIFFICULTIES, shotTypes: SHOT_TYPES,
  format: FORMATS[1], difficulty: DIFFICULTIES[1],
  end: 1, thrown: 0, turn: 0, hammer: 0, score: [0, 0], endScores: [],
  stones: [], shotType: "draw", angle: 0, power: 318, curl: 0.6,
  powerNorm: 0.45, message: "", subMessage: "", preview: null,
  sweeping: false, brush: { x: 640, y: HOUSE.y }, matchTitle: "",
  stats: { shots: 0, inHouse: 0, takeouts: 0 },
};
let beforeShot = [], rivalTimer = 0, endTimer = 0, lastClack = 0;

function resetMatch() {
  st.format = FORMATS[st.formatIndex]; st.difficulty = DIFFICULTIES[st.difficultyIndex];
  st.end = 1; st.score = [0, 0]; st.endScores = []; st.hammer = 0;
  st.stats = { shots: 0, inHouse: 0, takeouts: 0 };
  startEnd();
}
function startEnd() {
  st.stones = []; st.thrown = 0;
  st.turn = st.hammer === 0 ? 1 : 0; // hammer throws last
  nextTurn();
}
function stonesLeft(team) {
  return STONES_PER_END - st.stones.filter((s) => s.team === team).length;
}
function nextTurn() {
  if (st.thrown >= STONES_PER_END * 2) return finishEnd();
  st.phase = "aim";
  const last = st.thrown === STONES_PER_END * 2 - 1;
  if (st.turn === 0) {
    applyShotCall(st.shotType);
    st.message = last ? "Last stone — the hammer decides it" : "Call it, then deliver";
    st.subMessage = "1-4 shot call · mouse aims · wheel power · A/D curl · SPACE throws, hold to sweep";
  } else {
    st.message = "Ember skip is reading the house…";
    st.subMessage = "Watch the call: draw, guard, freeze or takeout";
    rivalTimer = 0.9;
  }
  updatePreview();
}
function applyShotCall(id) {
  st.shotType = id;
  const preset = SHOT_TYPES.find((s) => s.id === id);
  st.power = preset.power;
  const shot = shotStone(st.stones);
  let tx = HOUSE.x, ty = HOUSE.y;
  if (preset.target === "guard") tx = HOUSE.x - 190;
  if (preset.target === "shot" && shot) { tx = shot.x; ty = shot.y; }
  if (preset.target === "freeze" && shot) { tx = shot.x - 34; ty = shot.y; }
  st.angle = Math.atan2(ty - 40 * st.curl - HACK.y, tx - HACK.x); // curl compensation
  updatePreview();
}
function updatePreview() {
  st.preview = previewPath(st.angle, st.power, st.curl);
  st.powerNorm = (st.power - SHOT.minPower) / (SHOT.maxPower - SHOT.minPower);
}
function throwCurrent(angle, power, curl) {
  beforeShot = st.stones.map((s) => ({ ...s }));
  const stone = makeStone(st.turn, HACK.x, HACK.y);
  st.stones.push(stone);
  launchStone(stone, angle, power, curl);
  st.phase = "moving"; st.thrown++;
  st.message = st.turn === 0 ? "Away it goes — sweep to carry it!" : "Ember delivers…";
  st.subMessage = "Steer the sweepers with the mouse, hold SPACE to sweep";
  sfx.throwStone();
}
function finishShot() {
  const grade = gradeShot(beforeShot, st.stones, st.turn);
  if (st.turn === 0) {
    st.stats.shots++;
    const mine = st.stones[st.stones.length - 1];
    if (mine && !mine.out && Math.hypot(mine.x - HOUSE.x, mine.y - HOUSE.y) <= 144) st.stats.inHouse++;
  }
  st.message = `${TEAMS[st.turn].name}: ${grade}`;
  st.turn = 1 - st.turn;
  setTimeout(nextTurn, 650);
  st.phase = "settle";
}
function finishEnd() {
  const result = scoreEnd(st.stones);
  const row = [0, 0];
  if (result.team >= 0) { row[result.team] = result.points; st.score[result.team] += result.points; st.hammer = 1 - result.team; }
  st.endScores.push(row);
  const done = st.end >= st.format.ends;
  st.phase = done ? "match" : "end";
  if (done) {
    st.matchTitle = st.score[0] === st.score[1] ? "PEELED OUT — DRAWN MATCH"
      : st.score[0] > st.score[1] ? "AURORA TAKES THE HOUSE" : "EMBER TAKES THE HOUSE";
    st.message = `Final ${st.score[0]}–${st.score[1]} · shots ${st.stats.shots} · in house ${st.stats.inHouse} · ENTER for a rematch`;
    if (st.score[0] > st.score[1]) sfx.win();
  } else {
    st.message = result.team < 0 ? "Blank end — hammer stays. ENTER for the next end"
      : `${TEAMS[result.team].name} scores ${result.points}. ENTER for end ${st.end + 1}`;
    sfx.score();
  }
  endTimer = 0;
}

// --- deterministic screenshot scenes (?scene=menu|aim|sweep|score) ---
function stageScene(name) {
  st.format = FORMATS[1]; st.difficulty = DIFFICULTIES[2];
  st.score = [4, 3]; st.end = 7; st.hammer = 0;
  st.endScores = [[2, 0], [0, 1], [1, 0], [0, 2], [1, 0], [0, 0]];
  const place = (team, x, y, spin = 0.6) => {
    const s = makeStone(team, x, y); s.spin = spin; s.crossedHog = true; st.stones.push(s); return s;
  };
  if (name === "menu") { st.phase = "menu"; return; }
  place(1, HOUSE.x - 18, HOUSE.y - 26); place(0, HOUSE.x + 38, HOUSE.y + 30, -0.6);
  place(0, HOUSE.x - 74, HOUSE.y + 52); place(1, HOUSE.x + 70, HOUSE.y - 58, -0.6);
  place(0, HOUSE.x - 196, HOUSE.y - 8); place(1, HOUSE.x - 150, HOUSE.y + 96, -0.6);
  place(1, HOUSE.x - 104, HOUSE.y - 84, -0.6); place(0, HOUSE.x + 12, HOUSE.y + 96);
  place(1, HOUSE.x - 238, HOUSE.y + 44, -0.6); place(0, HOUSE.x - 60, HOUSE.y - 118);
  st.thrown = 13; st.turn = 0;
  if (name === "aim") {
    st.phase = "aim"; st.shotType = "freeze"; st.power = 318; st.curl = 0.6;
    st.angle = Math.atan2(HOUSE.y - 26 - HACK.y, HOUSE.x - 52 - HACK.x);
    st.message = "Freeze it — kiss the shot stone and sit";
    st.subMessage = "1-4 shot call · mouse aims · wheel power · A/D curl · SPACE throws, hold to sweep";
    updatePreview();
  } else if (name === "sweep") {
    const s = place(0, 700, HOUSE.y - 18); s.moving = true; s.vx = 210; s.spin = 0.6;
    for (let i = 0; i < 26; i++) s.trail.push({ x: 700 - i * 17, y: HOUSE.y - 18 + Math.sin(i / 4) * 7, swept: i < 12 });
    st.phase = "moving"; st.thrown = 10; st.end = 5; st.score = [3, 2];
    st.message = "Sweep! Carry it past the guard";
    st.subMessage = "Hold SPACE to sweep — less friction, less curl, more carry";
  } else if (name === "score") {
    st.phase = "end"; st.end = 6; st.score = [6, 3];
    st.endScores = [[2, 0], [0, 1], [1, 0], [0, 2], [1, 0], [2, 0]];
    st.message = "YOU scores 2. ENTER for end 7";
  }
}
if (params.get("scene")) stageScene(params.get("scene"));

// --- input ---
addEventListener("keydown", (e) => {
  if (e.code === "KeyM") { st.subMessage = toggleMute() ? "Sound off (M)" : "Sound on (M)"; return; }
  if (st.phase === "menu") {
    if (e.code === "ArrowLeft" || e.code === "ArrowRight") st.formatIndex = 1 - st.formatIndex;
    if (e.code === "ArrowUp") st.difficultyIndex = (st.difficultyIndex + 2) % 3;
    if (e.code === "ArrowDown") st.difficultyIndex = (st.difficultyIndex + 1) % 3;
    if (e.code === "Enter" || e.code === "Space") resetMatch();
    return;
  }
  if (st.phase === "end" && e.code === "Enter") { st.end++; startEnd(); return; }
  if (st.phase === "match" && e.code === "Enter") { st.phase = "menu"; return; }
  if (st.phase === "aim" && st.turn === 0) {
    const idx = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code);
    if (idx >= 0) applyShotCall(SHOT_TYPES[idx].id);
    if (e.code === "KeyA") { st.curl = Math.max(-1, st.curl - 0.2); updatePreview(); }
    if (e.code === "KeyD") { st.curl = Math.min(1, st.curl + 0.2); updatePreview(); }
    if (e.code === "ArrowUp") { st.power = Math.min(SHOT.maxPower, st.power + 8); updatePreview(); }
    if (e.code === "ArrowDown") { st.power = Math.max(SHOT.minPower, st.power - 8); updatePreview(); }
    if (e.code === "Space") { e.preventDefault(); throwCurrent(st.angle, st.power, st.curl); }
  }
  if (e.code === "Space") st.sweeping = true;
});
addEventListener("keyup", (e) => { if (e.code === "Space") st.sweeping = false; });
canvas.addEventListener("mousemove", (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (VIEW.width / r.width);
  const y = (e.clientY - r.top) * (VIEW.height / r.height);
  st.brush = { x, y };
  if (st.phase === "aim" && st.turn === 0 && x > HACK.x + 60) {
    st.angle = Math.atan2(y - HACK.y, x - HACK.x); updatePreview();
  }
});
canvas.addEventListener("wheel", (e) => {
  if (st.phase === "aim" && st.turn === 0) {
    st.power = Math.max(SHOT.minPower, Math.min(SHOT.maxPower, st.power - Math.sign(e.deltaY) * 10));
    updatePreview();
  }
}, { passive: true });
canvas.addEventListener("click", () => {
  if (st.phase === "menu") resetMatch();
  else if (st.phase === "aim" && st.turn === 0) throwCurrent(st.angle, st.power, st.curl);
  else if (st.phase === "end") { st.end++; startEnd(); }
  else if (st.phase === "match") st.phase = "menu";
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (st.phase === "aim" && st.turn === 1) {
    rivalTimer -= dt;
    if (rivalTimer <= 0) {
      const plan = planRivalShot({ stones: st.stones, thrown: st.thrown }, st.difficulty, rng);
      st.message = `Ember calls ${plan.type.toUpperCase()}`;
      throwCurrent(plan.angle, plan.power, plan.curl);
    }
  }
  if (st.phase === "moving" && !params.get("scene")) {
    const hitsBefore = st.stones.filter((s) => s.hitFlash > 0.9).length;
    const still = stepStones(st.stones, dt, st.sweeping, st.brush);
    if (st.sweeping && Math.random() < 0.12) sfx.sweep();
    if (st.stones.some((s) => s.hitFlash > 0.9) && now - lastClack > 180) { sfx.clack(); lastClack = now; }
    void hitsBefore;
    if (!still && !params.get("scene")) finishShot();
  }
  drawScene(ctx, st, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
