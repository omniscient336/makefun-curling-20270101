// Broadcast-clean rendering: one quiet arena, big readable ice, granite
// stones with oriented handles, top-down players, scorecard table.
// Design rule: nothing repeats, nothing covers the sheet.
import { VIEW, SHEET, HOUSE, HACK, HOG_X, GUARD_ZONE_X, STONE_R, TEAMS } from "./config.js";
import { shotStone } from "./physics.js";

const FONT = "'Segoe UI', system-ui, sans-serif";
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
let staticCache = null;
export function drawScene(ctx, st, t) {
  if (!staticCache) {
    staticCache = document.createElement("canvas");
    staticCache.width = VIEW.width; staticCache.height = VIEW.height;
    const c = staticCache.getContext("2d");
    drawArena(c); drawSheet(c);
  }
  ctx.drawImage(staticCache, 0, 0);
  drawTrails(ctx, st);
  if (st.phase === "aim" && st.turn === 0) drawAim(ctx, st);
  for (const s of st.stones) if (!s.out) drawStone(ctx, s, st);
  if (st.phase !== "menu") { drawPlayers(ctx, st, t); drawHud(ctx, st); }
  if (st.phase === "menu") drawMenu(ctx, st);
  if (st.phase === "end" || st.phase === "match") drawScorecard(ctx, st);
}
function drawArena(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, "#0b1622"); g.addColorStop(1, "#060b12");
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // distant crowd: two quiet dotted rows, no banners shouting the title
  for (let row = 0; row < 2; row++) for (let i = 0; i < 150; i++) {
    const x = 40 + i * 8 + (row ? 4 : 0), y = 96 + row * 11;
    ctx.fillStyle = `hsla(${(i * 47) % 360},35%,${38 + (i % 5) * 6}%,.55)`;
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill();
  }
  // floodlight glow
  for (const x of [240, 640, 1040]) {
    const rg = ctx.createRadialGradient(x, 70, 10, x, 70, 320);
    rg.addColorStop(0, "rgba(190,220,255,.20)"); rg.addColorStop(1, "rgba(190,220,255,0)");
    ctx.fillStyle = rg; ctx.fillRect(x - 320, 0, 640, 420);
  }
}
function drawSheet(ctx) {
  const { x, y, width, height } = SHEET;
  // dasher boards framing the sheet: dark rail, lit top edge, kick plate
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  rr(ctx, x - 14, y - 14, width + 28, height + 28, 20);
  const board = ctx.createLinearGradient(0, y - 14, 0, y + height + 14);
  board.addColorStop(0, "#2a4d66"); board.addColorStop(.12, "#17384e"); board.addColorStop(1, "#0d2436");
  ctx.fillStyle = board; ctx.fill(); ctx.restore();
  ctx.strokeStyle = "rgba(190,225,250,.55)"; ctx.lineWidth = 2;
  rr(ctx, x - 14, y - 14, width + 28, height + 28, 20); ctx.stroke();
  ctx.fillStyle = "rgba(255,205,80,.75)"; ctx.fillRect(x - 12, y + height + 8, width + 24, 4);
  ctx.save();
  rr(ctx, x, y, width, height, 14);
  const ice = ctx.createLinearGradient(x, y, x, y + height);
  ice.addColorStop(0, "#f2f8fc"); ice.addColorStop(.45, "#ddeef7"); ice.addColorStop(.78, "#cfe4f2"); ice.addColorStop(1, "#bcd6ea");
  ctx.fillStyle = ice; ctx.fill(); ctx.restore();
  ctx.save(); rr(ctx, x, y, width, height, 14); ctx.clip();
  // long sheen bands down the sheet: friction-polished lanes catch the light
  for (const [by, bh, a] of [[70, 90, .10], [196, 120, .14], [330, 80, .08]]) {
    const sg = ctx.createLinearGradient(x, y + by, x + width, y + by);
    sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(.35, `rgba(255,255,255,${a})`);
    sg.addColorStop(.7, `rgba(160,200,230,${a * .7})`); sg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sg; ctx.fillRect(x, y + by, width, bh);
  }
  // pebble (frozen droplets) + skate scratches, deterministic
  let seed = 42; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 2400; i++) {
    const px = x + rnd() * width, py = y + rnd() * height, s = rnd();
    ctx.fillStyle = s > .72 ? "rgba(255,255,255,.55)" : `rgba(105,150,185,${.10 + s * .18})`;
    ctx.beginPath(); ctx.arc(px, py, .8 + s * 1.5, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 44; i++) {
    const sx = x + rnd() * width, sy = y + rnd() * height, len = 26 + rnd() * 130;
    ctx.strokeStyle = rnd() > .5 ? "rgba(255,255,255,.55)" : "rgba(130,170,200,.35)";
    ctx.lineWidth = rnd() > .8 ? 1.8 : 1;
    ctx.beginPath(); ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + len / 2, sy + (rnd() - .5) * 22, sx + len, sy + (rnd() - .5) * 16); ctx.stroke();
  }
  // worn traffic sheen around hack and house approaches
  for (const [cx, cy, cr] of [[HACK.x + 60, HOUSE.y, 190], [HOUSE.x - 90, HOUSE.y, 260]]) {
    const wg = ctx.createRadialGradient(cx, cy, 10, cx, cy, cr);
    wg.addColorStop(0, "rgba(255,255,255,.20)"); wg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 7); ctx.fill();
  }
  // centre line + hog line + guard zone tint
  ctx.strokeStyle = "rgba(30,80,120,.35)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, HOUSE.y); ctx.lineTo(x + width, HOUSE.y); ctx.stroke();
  ctx.fillStyle = "rgba(215,38,61,.10)"; ctx.fillRect(GUARD_ZONE_X, y, HOUSE.x - HOUSE.radii[0] - GUARD_ZONE_X, height);
  ctx.strokeStyle = "#d7263d"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(HOG_X, y); ctx.lineTo(HOG_X, y + height); ctx.stroke();
  label(ctx, "HOG LINE", HOG_X - 52, y + 22, "#b01e34");
  label(ctx, "FREE-GUARD ZONE", (GUARD_ZONE_X + HOUSE.x - HOUSE.radii[0]) / 2, y + 22, "#7a4a12");
  // hack
  ctx.fillStyle = "#33566e"; rr(ctx, HACK.x - 26, HACK.y - 9, 52, 18, 8); ctx.fill();
  
  // centre-ice logo + tee/back lines so the sheet never reads empty
  ctx.save(); ctx.globalAlpha = .13; ctx.strokeStyle = "#1d5fae"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(640, HOUSE.y, 92, 0, 7); ctx.stroke();
  ctx.fillStyle = "#1d5fae"; ctx.font = `900 54px ${FONT}`; ctx.textAlign = "center";
  ctx.fillText("H&H", 640, HOUSE.y + 8);
  ctx.font = `800 17px ${FONT}`; ctx.fillText("NIGHT FINAL", 640, HOUSE.y + 38); ctx.restore();
  ctx.strokeStyle = "rgba(30,80,120,.45)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(HOUSE.x, y); ctx.lineTo(HOUSE.x, y + height); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(HOUSE.x + HOUSE.radii[0], y); ctx.lineTo(HOUSE.x + HOUSE.radii[0], y + height); ctx.stroke();
  label(ctx, "TEE LINE", HOUSE.x, y + 22, "#33566e");
  drawHouse(ctx);
  // edge vignette: ice falls off into shadow at the boards, centre stays lit
  const vg = ctx.createRadialGradient(640, HOUSE.y, 300, 640, HOUSE.y, 780);
  vg.addColorStop(0, "rgba(10,35,60,0)"); vg.addColorStop(.75, "rgba(10,35,60,.05)"); vg.addColorStop(1, "rgba(10,35,60,.26)");
  ctx.fillStyle = vg; ctx.fillRect(x, y, width, height);
  for (const [gx, gy, gw, gh, horiz] of [[x, y, width, 34, 0], [x, y + height - 40, width, 40, 0], [x, y, 44, height, 1], [x + width - 44, y, 44, height, 1]]) {
    const eg = horiz ? ctx.createLinearGradient(gx, 0, gx + gw, 0) : ctx.createLinearGradient(0, gy, 0, gy + gh);
    const flip = gx > x + width / 2 || gy > y + height / 2;
    eg.addColorStop(flip ? 1 : 0, "rgba(15,45,75,.28)"); eg.addColorStop(flip ? 0 : 1, "rgba(15,45,75,0)");
    ctx.fillStyle = eg; ctx.fillRect(gx, gy, gw, gh);
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(140,190,225,.8)"; ctx.lineWidth = 2; rr(ctx, x, y, width, height, 14); ctx.stroke();
}
function drawHouse(ctx) {
  const rings = ["#1d5fae", "#ffffff", "#d7263d", "#ffffff"];
  HOUSE.radii.forEach((r, i) => {
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7);
    ctx.fillStyle = rings[i]; ctx.fill();
    ctx.strokeStyle = "rgba(20,50,80,.25)"; ctx.lineWidth = 1.5; ctx.stroke();
  });
  // speckle so rings read as painted ice, not flat vector
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  ctx.fillStyle = "rgba(255,255,255,.35)";
  for (let i = 0; i < 260; i++) {
    const a = rnd() * 7, r = Math.sqrt(rnd()) * HOUSE.radii[0];
    ctx.fillRect(HOUSE.x + Math.cos(a) * r, HOUSE.y + Math.sin(a) * r, 2, 2);
  }
  label(ctx, "HOUSE", HOUSE.x, HOUSE.y + HOUSE.radii[0] + 26, "#33566e");
}
function label(ctx, text, x, y, color) {
  ctx.fillStyle = color; ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = "center"; ctx.fillText(text, x, y);
}
function drawTrails(ctx, st) {
  for (const s of st.stones) {
    if (s.trail.length < 2) continue;
    for (let i = 1; i < s.trail.length; i++) {
      const p = s.trail[i];
      ctx.strokeStyle = p.swept ? "rgba(255,175,30,.85)" : "rgba(90,140,180,.35)";
      ctx.lineWidth = p.swept ? 13 : 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(s.trail[i - 1].x, s.trail[i - 1].y); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
  }
}
function drawAim(ctx, st) {
  const { pts, rest } = st.preview;
  ctx.fillStyle = "rgba(11,60,90,.75)";
  pts.forEach((p, i) => { if (i % 2 === 0) { ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, 7); ctx.fill(); } });
  ctx.strokeStyle = TEAMS[0].color; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.arc(rest.x, rest.y, STONE_R + 5, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  label(ctx, "RESTS HERE", rest.x + 54, rest.y - STONE_R - 16, TEAMS[0].dark);
}
export function drawStone(ctx, s, st) {
  const team = TEAMS[s.team];
  ctx.save();
  // soft contact shadow, offset away from the floodlights
  ctx.fillStyle = "rgba(15,45,75,.34)";
  ctx.beginPath(); ctx.ellipse(s.x + 5, s.y + 9, STONE_R + 2, (STONE_R + 2) * .52, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(15,45,75,.18)";
  ctx.beginPath(); ctx.ellipse(s.x + 8, s.y + 12, STONE_R + 6, (STONE_R + 6) * .5, 0, 0, 7); ctx.fill();
  // granite body: dark bevelled rim, polished top catching light upper-left
  const g = ctx.createRadialGradient(s.x - 7, s.y - 8, 2, s.x, s.y, STONE_R + 2);
  g.addColorStop(0, "#e8eef2"); g.addColorStop(.45, "#aebec9"); g.addColorStop(.8, "#778895"); g.addColorStop(1, "#4d5d69");
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, 7); ctx.fillStyle = g; ctx.fill();
  // bevel: bright upper arc, dark lower arc so the edge reads rounded
  ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,255,255,.75)";
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 1.5, Math.PI * 1.05, Math.PI * 1.85); ctx.stroke();
  ctx.strokeStyle = "rgba(25,40,52,.65)";
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 1.5, Math.PI * .08, Math.PI * .88); ctx.stroke();
  // granite speckle: quartz white, mica black, feldspar grey — seeded per stone
  ctx.save(); ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 1, 0, 7); ctx.clip();
  let seed = 1000 + s.team * 7919 + Math.round(s.x) * 31 + Math.round(s.y) * 17;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 44; i++) {
    const a = rnd() * 7, r = Math.sqrt(rnd()) * (STONE_R - 2), k = rnd();
    ctx.fillStyle = k > .66 ? "rgba(255,255,255,.55)" : k > .33 ? "rgba(35,48,58,.45)" : "rgba(120,140,155,.5)";
    ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, .6 + rnd() * 1.0, 0, 7); ctx.fill();
  }
  // polished highlight pool on the crown
  const hg = ctx.createRadialGradient(s.x - 7, s.y - 9, 1, s.x - 7, s.y - 9, 13);
  hg.addColorStop(0, "rgba(255,255,255,.65)"); hg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(s.x - 6, s.y - 8, 11, 7, -.6, 0, 7); ctx.fill();
  ctx.restore();
  // painted team band inset in the granite, with its own shading
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 4.5, 0, 7);
  ctx.strokeStyle = team.color; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 4.5, Math.PI * .1, Math.PI * .9);
  ctx.strokeStyle = "rgba(0,0,0,.28)"; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 4.5, Math.PI * 1.1, Math.PI * 1.8);
  ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2; ctx.stroke();
  // gooseneck handle, oriented by spin: shadow first, posts, grip, bolt
  const ang = (s.spin || 0) * 2.2 + (s.team ? 0.6 : -0.4);
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(ang);
  ctx.fillStyle = "rgba(15,40,60,.35)"; rr(ctx, -10, -1, 23, 8, 4); ctx.fill();
  ctx.fillStyle = team.dark;
  rr(ctx, -11, -4, 5, 8, 2); ctx.fill(); rr(ctx, 6, -4, 5, 8, 2); ctx.fill();
  const grip = ctx.createLinearGradient(0, -6, 0, 4);
  grip.addColorStop(0, team.light); grip.addColorStop(.45, team.color); grip.addColorStop(1, team.dark);
  ctx.fillStyle = grip; rr(ctx, -12, -6, 24, 9, 4.5); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.55)"; rr(ctx, -10, -5, 20, 2.4, 1.2); ctx.fill();
  ctx.fillStyle = "#2b3944"; ctx.beginPath(); ctx.arc(0, -1.5, 3.2, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.arc(-1, -2.6, 1.1, 0, 7); ctx.fill();
  ctx.restore();
  if (s.hitFlash > 0) {
    ctx.strokeStyle = `rgba(255,220,90,${s.hitFlash})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 6, 0, 7); ctx.stroke();
  }
  const shot = st && shotStone(st.stones);
  if (shot === s) {
    ctx.strokeStyle = "#ffb400"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 7, 0, 7); ctx.stroke();
    ctx.fillStyle = "#7a4a00"; rr(ctx, s.x - 24, s.y - STONE_R - 30, 48, 18, 5); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = `800 11px ${FONT}`; ctx.textAlign = "center";
    ctx.fillText("SHOT", s.x, s.y - STONE_R - 17);
  }
  ctx.restore();
}
function drawPlayers(ctx, st, t) {
  const turnTeam = TEAMS[st.turn];
  // thrower in the hack, skip behind the house, two sweepers mid-sheet.
  // Four distinct men: cap+beard, glasses+headband, dark hair, grey hair.
  person(ctx, HACK.x - 44, HACK.y, turnTeam, st.phase === "aim" ? -0.5 : 0.4, "THROWER", 0);
  person(ctx, HOUSE.x + 92, HOUSE.y - 118, turnTeam, 2.6, "SKIP", 1);
  const moving = st.stones.find((s) => s.moving && !s.out);
  const bx = moving ? Math.min(moving.x + 44, 880) : 620;
  const sweep = st.phase === "moving";
  person(ctx, bx, HOUSE.y - 44, turnTeam, sweep ? Math.sin(t * 14) * .7 : .3, sweep ? "SWEEP!" : "", 2);
  person(ctx, bx + 4, HOUSE.y + 44, turnTeam, sweep ? Math.sin(t * 14 + 3) * .7 : -.3, "", 3);
  if (sweep) { // ice spray
    ctx.fillStyle = "rgba(255,255,255,.8)";
    for (let i = 0; i < 22; i++) {
      const a = (i * 37 + Math.floor(t * 30)) % 10;
      ctx.fillRect(bx - 30 + a * 7, HOUSE.y - 70 + (i % 5) * 26, 3, 3);
    }
  }
}
const LOOKS = [
  { skin: "#c98a5e", hair: "#2b2118", style: "cap", beard: true },
  { skin: "#e8b48c", hair: "#4a3220", style: "band", glasses: true },
  { skin: "#8a5a3b", hair: "#14100c", style: "short" },
  { skin: "#f0c8a0", hair: "#9aa3a8", style: "swept", beard: true },
];
function person(ctx, x, y, team, lean, tag, variant = 0) {
  const look = LOOKS[variant % LOOKS.length];
  ctx.save(); ctx.translate(x, y); ctx.scale(1.18, 1.18);
  // contact shadow: dark core under the feet, soft halo around
  ctx.fillStyle = "rgba(15,45,75,.20)";
  ctx.beginPath(); ctx.ellipse(4, 37, 27, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(15,45,75,.34)";
  ctx.beginPath(); ctx.ellipse(1, 35, 19, 6, 0, 0, 7); ctx.fill();
  // legs in a lunge: shaded trousers, knee fold, slider + gripper shoes
  ctx.lineCap = "round";
  ctx.strokeStyle = "#1a2733"; ctx.lineWidth = 8.5;
  ctx.beginPath(); ctx.moveTo(-1, 10); ctx.lineTo(-13, 30); ctx.stroke();
  ctx.strokeStyle = "#2c3e4e";
  ctx.beginPath(); ctx.moveTo(2, 10); ctx.lineTo(14, 28); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(4, 12); ctx.lineTo(14, 26); ctx.stroke();
  // shoes: white slider (front), dark gripper (back), team trim
  ctx.fillStyle = "#eef3f6"; rr(ctx, 9, 27, 15, 6, 3); ctx.fill();
  ctx.fillStyle = team.color; ctx.fillRect(9, 31, 15, 2);
  ctx.fillStyle = "#141e28"; rr(ctx, -21, 29, 14, 6, 3); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.fillRect(-21, 33, 14, 1.6);
  // broom ahead: carbon shaft with grip wrap, head with bristle rows
  ctx.save(); ctx.rotate(lean * 0.35);
  const shaft = ctx.createLinearGradient(8, -4, 42, 28);
  shaft.addColorStop(0, "#8a6a42"); shaft.addColorStop(.5, "#5d4226"); shaft.addColorStop(1, "#3d2b17");
  ctx.strokeStyle = shaft; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(9, -3); ctx.lineTo(41, 25); ctx.stroke();
  ctx.strokeStyle = "rgba(20,20,20,.55)"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(20, 6); ctx.stroke();
  ctx.save(); ctx.translate(46, 27); ctx.rotate(.5);
  ctx.fillStyle = "rgba(15,45,75,.25)"; rr(ctx, -13, 5, 27, 6, 3); ctx.fill();
  const head = ctx.createLinearGradient(0, -6, 0, 6);
  head.addColorStop(0, team.light); head.addColorStop(.5, team.color); head.addColorStop(1, team.dark);
  ctx.fillStyle = head; rr(ctx, -14, -6, 28, 10, 3); ctx.fill();
  ctx.strokeStyle = "rgba(240,230,200,.9)"; ctx.lineWidth = 1.4;
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(-11 + i * 4, 4); ctx.lineTo(-12 + i * 4, 9); ctx.stroke(); }
  ctx.restore(); ctx.restore();
  // far arm behind torso
  ctx.strokeStyle = team.dark; ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.moveTo(-7, -9); ctx.lineTo(-15, 6); ctx.stroke();
  ctx.fillStyle = look.skin; ctx.beginPath(); ctx.arc(-15, 8, 3.6, 0, 7); ctx.fill();
  // jacket: gradient body, chest stripe, zipper, collar, pocket, shading
  const jacket = ctx.createLinearGradient(-12, -18, 12, 16);
  jacket.addColorStop(0, team.light); jacket.addColorStop(.35, team.color); jacket.addColorStop(1, team.dark);
  ctx.fillStyle = jacket; rr(ctx, -12, -17, 24, 33, 9); ctx.fill();
  ctx.save(); rr(ctx, -12, -17, 24, 33, 9); ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.fillRect(-12, -4, 24, 5);
  ctx.fillStyle = "rgba(0,0,0,.20)"; ctx.fillRect(6, -17, 6, 33);
  ctx.fillStyle = "rgba(255,255,255,.20)"; ctx.fillRect(-11, -17, 4, 33);
  ctx.restore();
  ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(3, -15); ctx.lineTo(3, 14); ctx.stroke();
  ctx.fillStyle = team.dark; rr(ctx, -6, -19, 15, 6, 3); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.25)"; rr(ctx, -10, 6, 8, 6, 2); ctx.fill();
  // near arm to the broom, sleeve stripe, glove
  ctx.strokeStyle = team.color; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(8, -9); ctx.lineTo(23, 7); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(13, -4); ctx.lineTo(18, 2); ctx.stroke();
  ctx.fillStyle = "#1c2833"; ctx.beginPath(); ctx.arc(24, 8, 4.2, 0, 7); ctx.fill();
  // neck + head: skin shading, ear, nose hint, eye, beard, hair/cap/band
  ctx.fillStyle = look.skin; ctx.fillRect(-1, -22, 7, 7);
  const face = ctx.createRadialGradient(-2, -30, 2, 2, -26, 12);
  face.addColorStop(0, look.skin); face.addColorStop(1, "rgba(120,70,40,.55)");
  ctx.fillStyle = look.skin; ctx.beginPath(); ctx.arc(2, -26, 10.5, 0, 7); ctx.fill();
  ctx.fillStyle = face; ctx.beginPath(); ctx.arc(2, -26, 10.5, 0, 7); ctx.fill();
  ctx.fillStyle = look.skin; ctx.beginPath(); ctx.arc(-6, -25, 3, 0, 7); ctx.fill();
  if (look.beard) {
    ctx.fillStyle = look.hair;
    ctx.beginPath(); ctx.arc(4, -20, 7.5, .15 * Math.PI, .95 * Math.PI); ctx.fill();
    ctx.fillStyle = look.skin; ctx.beginPath(); ctx.ellipse(7, -21.5, 3.4, 2, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = "#241a12"; ctx.beginPath(); ctx.arc(8, -27, 1.5, 0, 7); ctx.fill();
  ctx.strokeStyle = look.hair; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(5, -30.5); ctx.lineTo(10, -30); ctx.stroke();
  if (look.glasses) {
    ctx.strokeStyle = "#1c2833"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(8, -27, 4.4, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3.6, -28); ctx.lineTo(-5, -29); ctx.stroke();
  }
  if (look.style === "cap") {
    ctx.fillStyle = team.dark; ctx.beginPath(); ctx.arc(1, -28, 10.5, Math.PI, 7); ctx.fill();
    ctx.fillStyle = team.color; rr(ctx, 6, -31, 14, 4.5, 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.beginPath(); ctx.arc(1, -38, 2, 0, 7); ctx.fill();
  } else if (look.style === "band") {
    ctx.fillStyle = look.hair; ctx.beginPath(); ctx.arc(1, -28.5, 10.5, Math.PI * .95, Math.PI * 1.95); ctx.fill();
    ctx.strokeStyle = team.color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(2, -26, 10, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  } else {
    ctx.fillStyle = look.hair;
    ctx.beginPath(); ctx.arc(0, -29, 10.5, Math.PI * .92, Math.PI * 2.02); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, -35, 7, 4, -.35, 0, 7); ctx.fill();
    ctx.fillRect(-9, -32, 4, 9);
  }
  if (tag) label(ctx, tag, 0, 52, "#33566e");
  ctx.restore();
}
function drawHud(ctx, st) {
  // top bar: title left, score centre, end right — one line, no repetition
  ctx.fillStyle = "#fff"; ctx.textAlign = "left";
  ctx.font = `900 30px ${FONT}`; ctx.fillText("HAMMER & HOUSE", 56, 52);
  ctx.font = `700 14px ${FONT}`; ctx.fillStyle = "#9fc6dd";
  ctx.fillText(`${st.format.ends} ENDS · RIVAL ${st.difficulty.name} · AURORA vs EMBER`, 58, 76);
  scorePill(ctx, 470, TEAMS[0], st.score[0], st.hammer === 0);
  scorePill(ctx, 660, TEAMS[1], st.score[1], st.hammer === 1);
  ctx.textAlign = "right"; ctx.fillStyle = "#fff";
  ctx.font = `900 26px ${FONT}`; ctx.fillText(`END ${Math.min(st.end, st.format.ends)} / ${st.format.ends}`, 1224, 52);
  ctx.font = `700 14px ${FONT}`; ctx.fillStyle = "#ffd97a";
  ctx.fillText(`HAMMER: ${TEAMS[st.hammer].name} · STONE ${Math.min(st.thrown + 1, 16)} / 16`, 1224, 76);
  // bottom bar: call + controls left, meters right
  ctx.fillStyle = "rgba(8,20,32,.92)"; rr(ctx, 56, 606, 1168, 88, 12); ctx.fill();
  ctx.textAlign = "left"; ctx.fillStyle = "#fff";
  ctx.font = `800 24px ${FONT}`; ctx.fillText(st.message, 84, 642);
  ctx.font = `600 15px ${FONT}`; ctx.fillStyle = "#9fc6dd"; ctx.fillText(st.subMessage, 84, 670);
  meter(ctx, 880, 628, "POWER", st.powerNorm, "#ffb400");
  meter(ctx, 880, 662, "CURL", (st.curl + 1) / 2, "#57b7e8");
  if (st.phase === "aim") drawShotPanel(ctx, st);
}
function scorePill(ctx, x, team, score, hammer) {
  ctx.fillStyle = team.color; rr(ctx, x, 22, 172, 58, 12); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.textAlign = "left";
  ctx.font = `800 17px ${FONT}`; ctx.fillText(team.name, x + 18, 48);
  ctx.font = `600 12px ${FONT}`; ctx.fillText(hammer ? "● HAMMER" : team.club, x + 18, 68);
  ctx.textAlign = "right"; ctx.font = `900 40px ${FONT}`; ctx.fillText(String(score), x + 150, 66);
}
function meter(ctx, x, y, name, norm, color) {
  ctx.fillStyle = "#9fc6dd"; ctx.font = `700 13px ${FONT}`; ctx.textAlign = "right";
  ctx.fillText(name, x - 12, y + 5);
  ctx.fillStyle = "rgba(255,255,255,.16)"; rr(ctx, x, y - 8, 240, 16, 8); ctx.fill();
  ctx.fillStyle = color; rr(ctx, x, y - 8, Math.max(16, 240 * Math.min(1, norm)), 16, 8); ctx.fill();
}
function drawShotPanel(ctx, st) {
  // compact card parked on the empty ice left of the hog line: it never
  // covers the house, the stones, or the aim line's resting point
  const x = 84, y = 144, w = 208, rowH = 31;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  ctx.fillStyle = "rgba(8,20,32,.90)"; rr(ctx, x, y, w, 34 + st.shotTypes.length * rowH + 8, 12); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(140,190,225,.45)"; ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, 34 + st.shotTypes.length * rowH + 8, 12); ctx.stroke();
  ctx.fillStyle = "#ffd97a"; ctx.font = `800 13px ${FONT}`; ctx.textAlign = "left";
  ctx.fillText("CALL THE SHOT", x + 14, y + 23);
  ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.font = `600 10px ${FONT}`; ctx.textAlign = "right";
  ctx.fillText("KEYS 1-4", x + w - 14, y + 23); ctx.textAlign = "left";
  st.shotTypes.forEach((shot, i) => {
    const by = y + 32 + i * rowH, active = st.shotType === shot.id;
    ctx.fillStyle = active ? "#d7263d" : "rgba(255,255,255,.13)";
    rr(ctx, x + 10, by, w - 20, rowH - 5, 7); ctx.fill();
    if (active) { ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.lineWidth = 1.5; rr(ctx, x + 10, by, w - 20, rowH - 5, 7); ctx.stroke(); }
    ctx.fillStyle = "#fff"; ctx.font = `800 14px ${FONT}`;
    ctx.fillText(`${i + 1}  ${shot.name}`, x + 20, by + 18);
    ctx.font = `600 10px ${FONT}`; ctx.fillStyle = "rgba(255,255,255,.78)";
    ctx.textAlign = "right"; ctx.fillText(shot.blurb, x + w - 18, by + 18); ctx.textAlign = "left";
  });
}
function drawMenu(ctx, st) {
  // light veil only: the lit sheet, house and crowd stay visible behind
  // the menu; a translucent card carries the text so it stays readable
  const veil = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  veil.addColorStop(0, "rgba(5,14,24,.32)"); veil.addColorStop(.55, "rgba(5,14,24,.22)"); veil.addColorStop(1, "rgba(5,14,24,.40)");
  ctx.fillStyle = veil; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.4)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  ctx.fillStyle = "rgba(7,18,30,.48)"; rr(ctx, 190, 128, 900, 478, 22); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(140,190,225,.4)"; ctx.lineWidth = 1.5; rr(ctx, 190, 128, 900, 478, 22); ctx.stroke();
  ctx.textAlign = "center"; ctx.fillStyle = "#fff";
  ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  ctx.font = `900 64px ${FONT}`; ctx.fillText("HAMMER & HOUSE", 640, 210);
  ctx.font = `700 20px ${FONT}`; ctx.fillStyle = "#bfe0f2";
  ctx.fillText("AURORA vs EMBER · 8 stones a side · hog-line & free-guard rules", 640, 246);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  menuRow(ctx, "FORMAT", st.formats.map((f) => `${f.name} · ${f.ends} ENDS`), st.formatIndex, 320);
  menuRow(ctx, "RIVAL", st.difficulties.map((d) => d.name), st.difficultyIndex, 430);
  ctx.save();
  ctx.shadowColor = "rgba(215,38,61,.5)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
  ctx.fillStyle = "#d7263d"; rr(ctx, 490, 530, 300, 58, 14); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#fff"; ctx.font = `900 24px ${FONT}`; ctx.fillText("ENTER THE HOUSE", 640, 567);
  ctx.font = `600 15px ${FONT}`; ctx.fillStyle = "#cfe8f6";
  ctx.fillText("←/→ format · ↑/↓ rival · ENTER play · mouse aims, wheel power, A/D curl, SPACE throws & sweeps", 640, 632);
}
function menuRow(ctx, name, options, active, y) {
  ctx.fillStyle = "#ffd97a"; ctx.font = `800 15px ${FONT}`; ctx.fillText(name, 640, y - 18);
  const w = 280, gap = 18, total = options.length * w + (options.length - 1) * gap;
  options.forEach((opt, i) => {
    const x = 640 - total / 2 + i * (w + gap);
    ctx.fillStyle = i === active ? "#0e7c86" : "rgba(16,38,56,.78)";
    rr(ctx, x, y, w, 52, 12); ctx.fill();
    ctx.strokeStyle = i === active ? "rgba(255,255,255,.7)" : "rgba(160,205,235,.45)";
    ctx.lineWidth = 1.5; rr(ctx, x, y, w, 52, 12); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = `800 17px ${FONT}`; ctx.fillText(opt, x + w / 2, y + 33);
  });
}
function drawScorecard(ctx, st) {
  ctx.fillStyle = "rgba(5,12,20,.58)"; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const ends = st.format.ends, cw = Math.min(74, 760 / ends);
  const w = 190 + ends * cw + 90, x = 640 - w / 2, y = 190;
  ctx.fillStyle = "#0d1d2c"; rr(ctx, x, y, w, 300, 16); ctx.fill();
  ctx.strokeStyle = "rgba(140,190,225,.5)"; ctx.stroke();
  ctx.textAlign = "center"; ctx.fillStyle = "#fff";
  ctx.font = `900 34px ${FONT}`;
  ctx.fillText(st.phase === "match" ? st.matchTitle : `END ${st.end} COMPLETE`, 640, y + 52);
  // table header
  ctx.font = `800 15px ${FONT}`; ctx.fillStyle = "#9fc6dd"; ctx.textAlign = "left";
  ctx.fillText("TEAM", x + 26, y + 96);
  for (let e = 0; e < ends; e++) { ctx.textAlign = "center"; ctx.fillText(String(e + 1), x + 190 + e * cw + cw / 2, y + 96); }
  ctx.fillText("TOTAL", x + 190 + ends * cw + 45, y + 96);
  TEAMS.forEach((team, ti) => {
    const ry = y + 118 + ti * 58;
    ctx.fillStyle = team.color; rr(ctx, x + 18, ry, w - 36, 46, 10); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.font = `800 18px ${FONT}`;
    ctx.fillText(`${team.name} · ${team.club}`, x + 30, ry + 30);
    ctx.textAlign = "center"; ctx.font = `900 22px ${FONT}`;
    for (let e = 0; e < ends; e++) {
      const v = st.endScores[e] ? st.endScores[e][ti] : "·";
      ctx.fillText(String(v), x + 190 + e * cw + cw / 2, ry + 31);
    }
    ctx.fillText(String(st.score[ti]), x + 190 + ends * cw + 45, ry + 31);
  });
  ctx.fillStyle = "#ffd97a"; ctx.font = `800 19px ${FONT}`; ctx.textAlign = "center";
  ctx.fillText(st.message, 640, y + 268);
}
