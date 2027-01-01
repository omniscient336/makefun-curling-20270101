// Heads-up display: broadcast scoreboard, shot-call panel, lower third.
// V3: dark TV graphics package — angled team blocks, no white dashboard card.
import {
  SHOT_BUTTONS, SHOT_PANEL, SHOT_TYPES, SOUND_BUTTON, TEAMS, VIEW,
} from "./config.js";
import { ellipse, label } from "./drawing.js";

function angled(ctx, x, y, w, h, slant, color) {
  ctx.beginPath();
  ctx.moveTo(x + slant, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - slant, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawScoreboard(ctx, state) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.65)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  angled(ctx, 44, 12, 1192, 84, 16, "rgba(6,18,32,.96)");
  ctx.restore();
  ctx.fillStyle = "#c8102e";
  ctx.fillRect(60, 12, 1192 - 32, 4);
  // Wordmark with a stone roundel.
  ellipse(ctx, 92, 54, 24, 24, "#e8eef3");
  ellipse(ctx, 92, 54, 16, 16, "#c8102e");
  ellipse(ctx, 92, 54, 7, 7, "#f7fbfe");
  label(ctx, "HAMMER & HOUSE", 128, 52, "#ffffff", 33, "left", 900);
  label(ctx, "NIGHT FINAL · CURLING", 130, 80, "#ffd166", 16, "left", 900);
  scoreBox(ctx, 566, state, 0);
  scoreBox(ctx, 798, state, 1);
  angled(ctx, 1046, 24, 168, 60, 10, "rgba(255,255,255,.10)");
  label(ctx, `END ${state.end} / 4`, 1130, 52, "#ffffff", 27, "center", 900);
  label(ctx, `HAMMER: ${TEAMS[state.hammer].name}`, 1130, 76,
        state.hammer === 0 ? "#ff8a9a" : "#ffd166", 15, "center", 900);
}

function scoreBox(ctx, x, state, teamIndex) {
  const team = TEAMS[teamIndex];
  angled(ctx, x, 24, 220, 60, 12, team.color);
  angled(ctx, x, 24, 220, 12, 12, "rgba(255,255,255,.28)");
  label(ctx, team.name, x + 22, 66, "#ffffff", 23, "left", 900);
  label(ctx, String(state.score[teamIndex]), x + 132, 70, "#ffffff", 40, "right", 900);
  for (let i = 0; i < 6; i++) { // stones remaining, drawn as mini stones
    const px = x + 152 + (i % 3) * 22, py = 42 + Math.floor(i / 3) * 24;
    const left = i < 6 - state.thrown[teamIndex];
    ellipse(ctx, px, py, 8.5, 8.5, left ? "#e8eef3" : "rgba(0,0,0,.28)");
    if (left) ellipse(ctx, px, py, 4.5, 4.5, team.dark);
  }
}

export function drawShotPanel(ctx, state) {
  const p = SHOT_PANEL;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.55)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  angled(ctx, p.x, p.y, p.width, p.height, 8, "rgba(6,18,32,.94)");
  ctx.restore();
  angled(ctx, p.x, p.y, p.width, 30, 8, "#c8102e");
  label(ctx, "SHOT CALL", p.x + p.width / 2, p.y + 21, "#ffffff", 16, "center", 900);
  const active = state.turn === 1 && state.rivalKind ? state.rivalKind : state.shotType;
  SHOT_BUTTONS.forEach((button, i) => {
    const selected = button.id === active;
    angled(ctx, button.x, button.y, button.width, button.height, 6,
      selected ? TEAMS[state.turn].color : "rgba(255,255,255,.13)");
    if (selected) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.strokeRect(button.x + 1, button.y + 1, button.width - 2, button.height - 2);
    }
    label(ctx, `${i + 1}  ${SHOT_TYPES[i].name}`, button.x + button.width / 2,
          button.y + 21, "#ffffff", 16, "center", 900);
  });
  const stats = state.stats;
  const housePct = stats.shots ? Math.round((stats.house / stats.shots) * 100) : 0;
  const card = state.endScores && state.endScores.length
    ? `Ends  ${state.endScores.join("  ·  ")}` : "Ends  —";
  label(ctx, card, p.x + p.width / 2, p.y + p.height - 54, "#ffd166", 14, "center", 900);
  label(ctx, `${stats.shots} shots · ${housePct}% · ${stats.hits} hits`,
        p.x + p.width / 2, p.y + p.height - 38, "#b9d2e4", 12.5, "center", 700);
  angled(ctx, SOUND_BUTTON.x, SOUND_BUTTON.y, SOUND_BUTTON.width, SOUND_BUTTON.height, 5,
    "rgba(255,255,255,.13)");
  label(ctx, state.soundOn ? "SOUND ON (M)" : "SOUND OFF (M)",
        SOUND_BUTTON.x + SOUND_BUTTON.width / 2, SOUND_BUTTON.y + 18,
        "#ffffff", 13, "center", 900);
}

export function drawBottomBar(ctx, state) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.6)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = -4;
  angled(ctx, 44, 634, 1192, 68, 14, "rgba(6,18,32,.96)");
  ctx.restore();
  angled(ctx, 58, 634, 14, 68, 6, "#c8102e");
  label(ctx, state.message, 88, 666, "#ffffff", 21, "left", 900);
  label(ctx, state.hint, 88, 691, "#9fc0d8", 15, "left", 600);
  if (state.phase === "aim" && state.turn === 0) drawShotMeters(ctx, state);
  else {
    const stats = state.stats;
    const housePct = stats.shots ? Math.round((stats.house / stats.shots) * 100) : 0;
    label(ctx, `MATCH STATS  shots ${stats.shots} · in house ${housePct}% · takeout hits ${stats.hits}`,
          1208, 674, "#ffd166", 16, "right", 900);
  }
}

function drawShotMeters(ctx, state) {
  meter(ctx, 920, 650, 260, (state.power - 150) / (620 - 150), "#ffb020", "POWER");
  meter(ctx, 920, 678, 260, (state.curl + 1) / 2, "#57b6ff", "CURL  ◀ ▶");
}

function meter(ctx, x, y, width, value, color, text) {
  ctx.fillStyle = "rgba(255,255,255,.18)";
  ctx.fillRect(x, y, width, 13);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(13, width * Math.min(1, Math.max(0, value))), 13);
  ctx.fillStyle = "rgba(6,18,32,.55)";
  for (let i = 1; i < 10; i++) ctx.fillRect(x + (width / 10) * i, y, 2, 13);
  label(ctx, text, x - 12, y + 11, "#ffffff", 12, "right", 900);
}

export function drawBanner(ctx, state) {
  ctx.fillStyle = "rgba(3,10,20,.62)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.6)";
  ctx.shadowBlur = 28;
  angled(ctx, 150, 246, 580, 216, 20, "rgba(6,18,32,.97)");
  ctx.restore();
  angled(ctx, 150, 246, 580, 14, 20, "#c8102e");
  label(ctx, state.bannerTitle, 440, 336, "#ffffff", 44, "center", 900);
  label(ctx, state.bannerText, 440, 378, "#b9d2e4", 21, "center", 700);
  label(ctx, state.phase === "match" ? "Press R for a new match"
                                     : "Click or press SPACE for the next end",
        440, 426, "#ffd166", 19, "center", 900);
}
