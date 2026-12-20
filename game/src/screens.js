// Screens: the hangar (2 airframes, 12 sorties, 18 refits, 12 achievements,
// 6 career ranks), flight-recorder debrief with altitude trace, help, pause
// and the bingo-fuel divert-or-push modal.
import { AIRFRAMES, SORTIES, REFITS, ACHIEVEMENTS, RANKS, RIVAL_NAME } from "./data.js";
import { careerRank } from "./state.js";
import { panel } from "./cockpit.js";
import { drawSidePlane } from "./aircraft.js";

const TYPE_LABEL = {
  gates: "gold rings", drops: "parachute drops", thermal: "thermal rings",
  divert: "ash gates + divert", night: "lantern gates", race: "race gates",
  bingo: "bingo-fuel gates", storm: "storm rings", mixed: "rings + drops",
  landing: "graded landing",
};

// One layout source for both drawing and mouse hit-testing.
export function hangarLayout() {
  const layout = { sorties: [], airframes: [], refits: [], fly: null, help: null };
  layout.fly = { x: 1046, y: 10, w: 218, h: 40 };
  layout.help = { x: 946, y: 10, w: 88, h: 40 };
  for (let i = 0; i < 2; i++) layout.airframes.push({ x: 16, y: 88 + i * 126, w: 302, h: 116 });
  for (let i = 0; i < 12; i++) {
    const col = i % 2, row = Math.floor(i / 2);
    layout.sorties.push({ x: 334 + col * 226, y: 88 + row * 63, w: 218, h: 56 });
  }
  for (let i = 0; i < 18; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    layout.refits.push({ x: 798 + col * 158, y: 88 + row * 47, w: 150, h: 40 });
  }
  return layout;
}

function hangarBackdrop(ctx, W, H) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#2c1c4e");
  sky.addColorStop(0.45, "#8a3a34");
  sky.addColorStop(0.72, "#e88a3c");
  sky.addColorStop(1, "#3d5a2a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#ffe3a3";
  ctx.beginPath(); ctx.arc(1130, 120, 44, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.35;
  ctx.beginPath(); ctx.arc(1130, 120, 86, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  // Volcano silhouette and terrace steps along the bottom.
  ctx.fillStyle = "rgba(52,34,48,0.9)";
  ctx.beginPath();
  ctx.moveTo(-40, 330); ctx.lineTo(210, 128); ctx.lineTo(300, 128); ctx.lineTo(560, 330);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff7a2e";
  ctx.beginPath(); ctx.ellipse(255, 130, 42, 8, 0, 0, Math.PI * 2); ctx.fill();
  const greens = ["#5f8a34", "#86a83e", "#47753a", "#b5bd4c", "#3d6d33"];
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = greens[i];
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 356 + i * 28);
    for (let x = 0; x <= W; x += 160) ctx.lineTo(x, 356 + i * 28 + Math.sin(x * 0.008 + i * 2) * 9);
    ctx.lineTo(W, H); ctx.lineTo(0, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(10,18,14,0.62)";
  ctx.fillRect(0, 0, W, H);
}

function sectionTitle(ctx, x, y, text) {
  ctx.fillStyle = "#ffb43f";
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(text, x, y);
}

export function drawHangar(ctx, W, H, career) {
  hangarBackdrop(ctx, W, H);
  const layout = hangarLayout();
  const rank = careerRank(career);

  ctx.fillStyle = "#ffe9b8";
  ctx.font = "bold 25px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("ASH TERRACE", 18, 34);
  ctx.fillStyle = "#f2ead8";
  ctx.font = "14.5px system-ui, sans-serif";
  ctx.fillText("Seed courier of the volcano slope — pick a sortie, refit, fly", 196, 34);
  ctx.fillStyle = "rgba(13,24,18,0.9)";
  panel(ctx, 700, 10, 232, 40, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,180,63,0.7)"; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 15.5px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${career.credits} credits · ${rank.name}`, 816, 36);

  ctx.fillStyle = "rgba(13,24,18,0.9)";
  panel(ctx, layout.help.x, layout.help.y, layout.help.w, layout.help.h, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,233,184,0.6)"; ctx.stroke();
  ctx.fillStyle = "#ffe9b8";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText("HELP (H)", layout.help.x + layout.help.w / 2, 36);
  const flyGrad = ctx.createLinearGradient(0, 10, 0, 50);
  flyGrad.addColorStop(0, "#3fae4a"); flyGrad.addColorStop(1, "#1e6d2e");
  ctx.fillStyle = flyGrad;
  panel(ctx, layout.fly.x, layout.fly.y, layout.fly.w, layout.fly.h, 12); ctx.fill();
  ctx.strokeStyle = "#b8ffc0"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 19px system-ui, sans-serif";
  ctx.fillText(`FLY SORTIE ${career.selectedSortie + 1} ▸`, layout.fly.x + layout.fly.w / 2, 37);

  // Airframes.
  sectionTitle(ctx, 16, 76, "AIRFRAMES · 2");
  AIRFRAMES.forEach((airframe, i) => {
    const r = layout.airframes[i];
    const selected = career.airframeIndex === i;
    ctx.fillStyle = selected ? "rgba(46,74,44,0.95)" : "rgba(13,24,18,0.92)";
    panel(ctx, r.x, r.y, r.w, r.h, 14); ctx.fill();
    ctx.strokeStyle = selected ? "#7ee787" : "rgba(255,233,184,0.35)";
    ctx.lineWidth = selected ? 2.6 : 1.6; ctx.stroke();
    drawSidePlane(ctx, airframe, r.x + 80, r.y + 52, 0.54);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(airframe.name, r.x + 158, r.y + 26, 136);
    ctx.fillStyle = "#d8c9a3";
    ctx.font = "12.5px system-ui, sans-serif";
    ctx.fillText(airframe.role, r.x + 158, r.y + 44);
    const stats = [["SPD", airframe.speed], ["LOAD", airframe.payload], ["AGIL", airframe.agility], ["TOUGH", airframe.toughness]];
    stats.forEach(([label, value], s) => {
      const y = r.y + 56 + s * 15;
      ctx.fillStyle = "#d8c9a3";
      ctx.font = "bold 10.5px system-ui, sans-serif";
      ctx.fillText(label, r.x + 158, y + 4);
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      panel(ctx, r.x + 202, y - 5, 84, 8, 4); ctx.fill();
      ctx.fillStyle = "#ffb43f";
      panel(ctx, r.x + 202, y - 5, 84 * value, 8, 4); ctx.fill();
    });
    if (selected) {
      ctx.fillStyle = "#7ee787";
      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.fillText("● SELECTED", r.x + 16, r.y + r.h - 10);
    }
  });

  // Career ladder, 6 ranks.
  sectionTitle(ctx, 16, 352, "CAREER RANKS · 6");
  RANKS.forEach((r, i) => {
    const y = 368 + i * 17.5;
    const reached = career.totalScore >= r.score;
    const current = rank.name === r.name;
    ctx.fillStyle = current ? "#7ee787" : reached ? "#f2ead8" : "rgba(216,201,163,0.55)";
    ctx.font = current ? "bold 14px system-ui, sans-serif" : "13.5px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`${current ? "▸" : reached ? "✓" : "·"} ${r.name}`, 20, y);
    ctx.textAlign = "right";
    ctx.fillText(`${r.score}`, 312, y);
  });

  // Sorties, 12.
  sectionTitle(ctx, 334, 76, "SORTIES · 12 — click to select, ENTER to fly");
  SORTIES.forEach((sortie, i) => {
    const r = layout.sorties[i];
    const selected = career.selectedSortie === i;
    const grade = career.doneSorties[sortie.n];
    ctx.fillStyle = selected ? "rgba(84,58,20,0.96)" : "rgba(13,24,18,0.92)";
    panel(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
    ctx.strokeStyle = selected ? "#ffb43f" : "rgba(255,233,184,0.32)";
    ctx.lineWidth = selected ? 2.8 : 1.5; ctx.stroke();
    ctx.fillStyle = grade ? "#2e7d3a" : "#c8432b";
    ctx.beginPath(); ctx.arc(r.x + 24, r.y + 28, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${sortie.n}`, r.x + 24, r.y + 33.5);
    ctx.textAlign = "left";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.fillText(sortie.name, r.x + 48, r.y + 24, 98);
    ctx.fillStyle = "#d8c9a3";
    ctx.font = "12.5px system-ui, sans-serif";
    ctx.fillText(`${sortie.goal} ${TYPE_LABEL[sortie.type]} · wind ${sortie.windKt} kt`, r.x + 48, r.y + 43, 162);
    ctx.textAlign = "right";
    ctx.fillStyle = grade ? "#7ee787" : "#ffcf5e";
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.fillText(grade ? `DONE ${grade}` : `${sortie.reward} cr`, r.x + r.w - 10, r.y + 24);
  });

  // Refits, 18.
  sectionTitle(ctx, 798, 76, "REFITS · 18 — click to buy");
  REFITS.forEach((refit, i) => {
    const r = layout.refits[i];
    const owned = career.ownedRefits[refit.id];
    const afford = career.credits >= refit.cost;
    ctx.fillStyle = owned ? "rgba(34,74,40,0.95)" : "rgba(13,24,18,0.92)";
    panel(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    ctx.strokeStyle = owned ? "#7ee787" : "rgba(255,233,184,0.30)";
    ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12.5px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(refit.name, r.x + 9, r.y + 17, 82);
    ctx.fillStyle = "#c9d8c0";
    ctx.font = "10.5px system-ui, sans-serif";
    ctx.fillText(refit.effect, r.x + 9, r.y + 32, 134);
    ctx.textAlign = "right";
    ctx.fillStyle = owned ? "#7ee787" : afford ? "#ffcf5e" : "#ff8a7a";
    ctx.font = "bold 11.5px system-ui, sans-serif";
    ctx.fillText(owned ? "OWNED" : `${refit.cost} cr`, r.x + r.w - 8, r.y + 17);
  });

  // Achievements, 12.
  sectionTitle(ctx, 798, 384, "ACHIEVEMENTS · 12");
  ACHIEVEMENTS.forEach((ach, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 798 + col * 78.5, y = 394 + row * 42;
    const got = career.achievements[ach.id];
    ctx.fillStyle = got ? "rgba(84,58,20,0.95)" : "rgba(13,24,18,0.85)";
    panel(ctx, x, y, 73, 37, 9); ctx.fill();
    ctx.strokeStyle = got ? "#ffb43f" : "rgba(255,233,184,0.25)";
    ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = got ? "#ffcf5e" : "rgba(216,201,163,0.6)";
    ctx.font = "16px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(ach.icon, x + 36.5, y + 17);
    ctx.font = "bold 8.6px system-ui, sans-serif";
    ctx.fillText(ach.name, x + 36.5, y + 31);
  });
}

export const DEBRIEF_BUTTONS = {
  again: { x: 400, y: 414, w: 210, h: 42 },
  hangar: { x: 638, y: 414, w: 210, h: 42 },
};

export function drawDebrief(ctx, W, H, flight, career) {
  ctx.fillStyle = "rgba(8,14,10,0.72)";
  ctx.fillRect(0, 0, W, H);
  const x = 252, y = 26, w = 776, h = 442;
  ctx.fillStyle = "rgba(16,28,20,0.97)";
  panel(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = "#ffb43f"; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = "#ffe9b8";
  ctx.font = "bold 26px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`FLIGHT RECORDER — SORTIE ${flight.sortie.n} ${flight.sortie.name.toUpperCase()}`, x + 28, y + 42);
  // Grade medallion.
  const gradeColor = { A: "#2e7d3a", B: "#7a9a2e", C: "#c98a2e", D: "#c8432b" }[flight.grade] || "#666";
  ctx.fillStyle = gradeColor;
  ctx.beginPath(); ctx.arc(x + 76, y + 122, 46, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffe9b8"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 52px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(flight.crashed ? "✕" : flight.grade || "—", x + 76, y + 141);
  ctx.fillStyle = "#d8c9a3";
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.fillText("LANDING GRADE", x + 76, y + 188);
  ctx.textAlign = "left";
  ctx.fillStyle = "#f2ead8";
  ctx.font = "16.5px system-ui, sans-serif";
  ctx.fillText(flight.crashed ? "Crashed on the slope — the crew is safe, the Mule is bent." : flight.gradeNote, x + 144, y + 92);
  const damage = Math.round(100 - flight.parts.reduce((a, b) => a + b, 0) / flight.parts.length);
  const lines = [
    `Objectives ${flight.objectivesDone}/${flight.sortie.goal} · Score ${flight.score} · Credits earned ${flight.creditsEarned}`,
    `Damage ${damage}% · Fuel left ${Math.round(flight.fuelPct)}% · Sacks left ${flight.payloadsLeft}`,
    flight.sortie.type === "race"
      ? (flight.distM >= flight.rivalDistM ? `You beat ${RIVAL_NAME} the rival courier home.` : `${RIVAL_NAME} the rival courier got home first.`)
      : `Rival ${RIVAL_NAME} shadowed you at ${Math.max(0, Math.round(flight.distM - flight.rivalDistM))} m behind.`,
    `Career: ${careerRank(career).name} · ${career.totalScore} pts · ${career.credits} credits`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 144, y + 122 + i * 27));
  if (flight.newAchievements.length) {
    ctx.fillStyle = "#ffcf5e";
    ctx.font = "bold 16px system-ui, sans-serif";
    const names = flight.newAchievements.map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.name).filter(Boolean);
    ctx.fillText(`Achievement unlocked: ${names.join(", ")}`, x + 144, y + 122 + lines.length * 27);
  }
  // Altitude trace from the flight recorder.
  const tx = x + 28, ty = y + 232, tw = w - 56, th = 128;
  ctx.fillStyle = "rgba(8,16,12,0.9)";
  panel(ctx, tx, ty, tw, th, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,233,184,0.4)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = "#d8c9a3";
  ctx.font = "bold 12.5px system-ui, sans-serif";
  ctx.fillText("ALTITUDE TRACE (m)", tx + 14, ty + 22);
  const trace = flight.altTrace.length > 1 ? flight.altTrace : [flight.altM, flight.altM];
  const maxAlt = Math.max(600, ...trace);
  ctx.strokeStyle = "rgba(255,233,184,0.25)";
  ctx.beginPath(); ctx.moveTo(tx + 14, ty + th - 18); ctx.lineTo(tx + tw - 14, ty + th - 18); ctx.stroke();
  ctx.strokeStyle = "#ffb43f"; ctx.lineWidth = 3; ctx.lineJoin = "round";
  ctx.beginPath();
  trace.forEach((alt, i) => {
    const px = tx + 14 + (i / (trace.length - 1)) * (tw - 28);
    const py = ty + th - 18 - (alt / maxAlt) * (th - 52);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.fillStyle = "#ffe9b8";
  ctx.font = "12px system-ui, sans-serif";
  ctx.fillText(`${maxAlt} m`, tx + tw - 62, ty + 22);
  // Buttons.
  for (const [key, label] of [["again", "FLY AGAIN (R)"], ["hangar", "HANGAR (ENTER)"]]) {
    const b = DEBRIEF_BUTTONS[key];
    ctx.fillStyle = key === "again" ? "#1e6d2e" : "rgba(13,24,18,0.95)";
    panel(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.strokeStyle = "#b8ffc0"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 17px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, b.x + b.w / 2, b.y + 28);
  }
}

export function drawHelp(ctx, W, H) {
  ctx.fillStyle = "rgba(8,14,10,0.78)";
  ctx.fillRect(0, 0, W, H);
  const x = 222, y = 34, w = 836, h = 412;
  ctx.fillStyle = "rgba(16,28,20,0.98)";
  panel(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = "#ffb43f"; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = "#ffe9b8";
  ctx.font = "bold 27px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("HOW TO FLY ASH TERRACE", x + 30, y + 46);
  ctx.fillStyle = "#f2ead8";
  ctx.font = "16px system-ui, sans-serif";
  const intro = [
    "You are the seed courier of a volcano-slope terrace village. Fly 12 sorties:",
    "thread gold rings, parachute seed and clinic pods onto plots, ride the crater",
    "thermal, outrun rival Bima, and bring her home on bingo fuel. Earn credits,",
    "buy 18 refits, unlock 12 achievements, climb 6 career ranks.",
  ];
  intro.forEach((line, i) => ctx.fillText(line, x + 30, y + 80 + i * 24));
  const controls = [
    ["W / S or mouse wheel", "Throttle up / down"],
    ["↑ ↓ or mouse up/down", "Climb / descend (pitch)"],
    ["← → or A / D, mouse", "Bank and turn; mind crosswind drift"],
    ["SPACE", "Release seed sack / clinic pod"],
    ["F · G · B", "Flaps · gear · brake"],
    ["C", "Cockpit / chase camera"],
    ["Y / N", "Bingo fuel: divert / push on"],
    ["P or ESC · H · R", "Pause · help · restart sortie"],
  ];
  controls.forEach(([key, what], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const cx = x + 30 + col * 412, cy = y + 216 + row * 40;
    ctx.fillStyle = "#ffb43f";
    ctx.font = "bold 15.5px system-ui, sans-serif";
    ctx.fillText(key, cx, cy);
    ctx.fillStyle = "#f2ead8";
    ctx.font = "15px system-ui, sans-serif";
    ctx.fillText(what, cx, cy + 20);
  });
  ctx.fillStyle = "#ffcf5e";
  ctx.font = "bold 15.5px system-ui, sans-serif";
  ctx.fillText("Watch the buffet: slow + nose-high = stall. Ground effect floats you over the strip. Press H to close.", x + 30, y + h - 22);
}

export function drawPause(ctx, W, H) {
  ctx.fillStyle = "rgba(8,14,10,0.66)";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(16,28,20,0.97)";
  panel(ctx, W / 2 - 230, H / 2 - 92, 460, 184, 18); ctx.fill();
  ctx.strokeStyle = "#ffb43f"; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = "#ffe9b8";
  ctx.font = "bold 34px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("PAUSED", W / 2, H / 2 - 30);
  ctx.fillStyle = "#f2ead8";
  ctx.font = "16.5px system-ui, sans-serif";
  ctx.fillText("P resume · R restart sortie · H help", W / 2, H / 2 + 12);
  ctx.fillText("ESC back to hangar", W / 2, H / 2 + 42);
}

// Bingo-fuel modal, kept to the right third so the aircraft stays in frame.
export function drawDivertModal(ctx, flight) {
  const x = 806, y = 148, w = 448, h = 218;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "rgba(28,20,14,0.97)";
  panel(ctx, x, y, w, h, 16); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#ff5a3c"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#ffb43f";
  ctx.font = "bold 24px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("⚠ BINGO FUEL — DECIDE", x + 24, y + 40);
  ctx.fillStyle = "#f2ead8";
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText(`Tanks at ${Math.round(flight.fuelPct)}%. Ash squall closing in.`, x + 24, y + 70);
  ctx.fillText("Divert to the hamlet strip for safe partial", x + 24, y + 94);
  ctx.fillText("credit, or push on for the full reward?", x + 24, y + 117);
  const buttons = [
    { key: "Y", label: "Y — DIVERT (safe)", x: x + 24, color: "#1e6d2e" },
    { key: "N", label: "N — PUSH ON (risky)", x: x + 232, color: "#8a2e1c" },
  ];
  for (const b of buttons) {
    ctx.fillStyle = b.color;
    panel(ctx, b.x, y + 140, 192, 52, 12); ctx.fill();
    ctx.strokeStyle = "#ffe9b8"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(b.label, b.x + 96, y + 173);
  }
  return buttons.map((b) => ({ key: b.key, x: b.x, y: y + 140, w: 192, h: 52 }));
}
