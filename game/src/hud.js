// Heads-up display: scoreboard, shot-call panel, bottom bar and banner.
import {
  SHOT_BUTTONS, SHOT_PANEL, SHOT_TYPES, SOUND_BUTTON, TEAMS, VIEW,
} from "./config.js";
import { label, roundRect } from "./drawing.js";

export function drawScoreboard(ctx, state) {
  ctx.fillStyle = "rgba(255,255,255,.97)";
  roundRect(ctx, 44, 14, 1192, 82, 8);
  ctx.fill();
  label(ctx, "HAMMER & HOUSE", 68, 54, "#12314d", 34, "left", 900);
  label(ctx, "CURLING  ·  draw, guard, take out", 70, 82, "#4a6b86", 17, "left", 700);
  scoreBox(ctx, 560, state, 0);
  scoreBox(ctx, 800, state, 1);
  label(ctx, `END ${state.end} / 4`, 1136, 50, "#12314d", 26, "center", 900);
  label(ctx, `HAMMER: ${TEAMS[state.hammer].name}`, 1136, 80,
        TEAMS[state.hammer].dark, 16, "center", 800);
}

function scoreBox(ctx, x, state, teamIndex) {
  const team = TEAMS[teamIndex];
  ctx.fillStyle = team.color;
  roundRect(ctx, x, 28, 214, 54, 12);
  ctx.fill();
  label(ctx, team.name, x + 16, 63, "#ffffff", 21, "left", 900);
  label(ctx, String(state.score[teamIndex]), x + 128, 67, "#ffffff", 34, "right", 900);
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(x + 148 + (i % 3) * 20, 45 + Math.floor(i / 3) * 22, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < 6 - state.thrown[teamIndex] ? "#ffffff" : "rgba(255,255,255,.3)";
    ctx.fill();
  }
}

// Shot-call selector plus match stats and the sound toggle, on the empty
// ice at the delivery end. Buttons are clickable (see main.js).
export function drawShotPanel(ctx, state) {
  const p = SHOT_PANEL;
  ctx.save();
  ctx.shadowColor = "rgba(10,35,60,.35)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = "rgba(10,32,52,.92)";
  roundRect(ctx, p.x, p.y, p.width, p.height, 6);
  ctx.fill();
  ctx.restore();
  label(ctx, "SHOT CALL", p.x + p.width / 2, p.y + 25, "#ffd166", 16, "center", 900);
  const active = state.turn === 1 && state.rivalKind ? state.rivalKind : state.shotType;
  SHOT_BUTTONS.forEach((button, i) => {
    const selected = button.id === active;
    ctx.fillStyle = selected ? TEAMS[state.turn].color : "rgba(255,255,255,.14)";
    roundRect(ctx, button.x, button.y, button.width, button.height, 9);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      roundRect(ctx, button.x, button.y, button.width, button.height, 9);
      ctx.stroke();
    }
    label(ctx, `${i + 1}  ${SHOT_TYPES[i].name}`, button.x + button.width / 2,
          button.y + 21, "#ffffff", 16, "center", 900);
  });
  const stats = state.stats;
  const housePct = stats.shots ? Math.round((stats.house / stats.shots) * 100) : 0;
  const card = state.endScores && state.endScores.length
    ? `Ends  ${state.endScores.join("  ·  ")}` : "Ends  —";
  label(ctx, card, p.x + p.width / 2, p.y + p.height - 54, "#ffd166", 14, "center", 800);
  label(ctx, `${stats.shots} shots · ${housePct}% · ${stats.hits} hits`,
        p.x + p.width / 2, p.y + p.height - 38, "#b9d2e4", 12.5, "center", 700);
  ctx.fillStyle = "rgba(255,255,255,.14)";
  roundRect(ctx, SOUND_BUTTON.x, SOUND_BUTTON.y, SOUND_BUTTON.width, SOUND_BUTTON.height, 8);
  ctx.fill();
  label(ctx, state.soundOn ? "SOUND ON (M)" : "SOUND OFF (M)",
        SOUND_BUTTON.x + SOUND_BUTTON.width / 2, SOUND_BUTTON.y + 18,
        "#ffffff", 13, "center", 800);
}

export function drawBottomBar(ctx, state) {
  ctx.fillStyle = "rgba(8,26,42,.94)";
  roundRect(ctx, 44, 634, 1192, 68, 8);
  ctx.fill();
  label(ctx, state.message, 68, 666, "#ffffff", 21, "left", 800);
  label(ctx, state.hint, 68, 691, "#b9d2e4", 15, "left", 600);
  if (state.phase === "aim" && state.turn === 0) drawShotMeters(ctx, state);
  else {
    const stats = state.stats;
    const housePct = stats.shots ? Math.round((stats.house / stats.shots) * 100) : 0;
    label(ctx, `MATCH STATS  shots ${stats.shots} · in house ${housePct}% · takeout hits ${stats.hits}`,
          1208, 674, "#ffd166", 16, "right", 800);
  }
}

function drawShotMeters(ctx, state) {
  meter(ctx, 920, 650, 260, (state.power - 150) / (620 - 150), "#ffb020", "POWER");
  meter(ctx, 920, 678, 260, (state.curl + 1) / 2, "#57b6ff", "CURL  ◀ ▶");
}

function meter(ctx, x, y, width, value, color, text) {
  ctx.fillStyle = "rgba(255,255,255,.18)";
  roundRect(ctx, x, y, width, 13, 6);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x, y, Math.max(13, width * Math.min(1, Math.max(0, value))), 13, 6);
  ctx.fill();
  label(ctx, text, x - 12, y + 11, "#ffffff", 12, "right", 800);
}

// End/match banner sits left so the finished house stays in view.
export function drawBanner(ctx, state) {
  ctx.fillStyle = "rgba(8,26,42,.55)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.4)";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, 150, 246, 580, 216, 24);
  ctx.fill();
  ctx.restore();
  label(ctx, state.bannerTitle, 440, 330, "#12314d", 42, "center", 900);
  label(ctx, state.bannerText, 440, 374, "#4a6b86", 21, "center", 700);
  label(ctx, state.phase === "match" ? "Press R for a new match"
                                     : "Click or press SPACE for the next end",
        440, 424, "#d7263d", 19, "center", 800);
}
