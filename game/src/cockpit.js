// Cockpit and HUD: 8 big lit gauges, annunciators, throttle lever, the
// ALT/SPD/HDG strip, mission card, terrace minimap with the rival, and the
// chase-view fuel and airframe-parts cards.
import { PARTS, RIVAL_NAME } from "./data.js";
import { nextObjective } from "./physics.js";

export function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function gauge(ctx, cx, cy, r, label, valueText, fraction, redFrom) {
  const face = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.15, cx, cy, r);
  face.addColorStop(0, "#2c3e33");
  face.addColorStop(0.75, "#16241c");
  face.addColorStop(1, "#0b140f");
  ctx.save();
  ctx.shadowColor = "rgba(255,180,63,0.55)";
  ctx.shadowBlur = 13;
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#c8b490"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255,214,140,0.35)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(cx, cy, r - 5, 0, Math.PI * 2); ctx.stroke();
  const start = Math.PI * 0.78, sweep = Math.PI * 1.44;
  for (let i = 0; i <= 10; i++) {
    const a = start + (i / 10) * sweep;
    const major = i % 5 === 0;
    ctx.strokeStyle = redFrom !== null && i / 10 >= redFrom ? "#ff5a3c" : "#ffe9b8";
    ctx.lineWidth = major ? 3 : 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - (major ? 13 : 9)), cy + Math.sin(a) * (r - (major ? 13 : 9)));
    ctx.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
    ctx.stroke();
  }
  const clamped = Math.max(0, Math.min(1, fraction));
  const na = start + clamped * sweep;
  ctx.strokeStyle = "#ffb43f"; ctx.lineWidth = 4.4; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(na) * r * 0.18, cy - Math.sin(na) * r * 0.18);
  ctx.lineTo(cx + Math.cos(na) * (r - 13), cy + Math.sin(na) * (r - 13));
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.fillStyle = "#f3e3c2";
  ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 19px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(valueText, cx, cy + r * 0.58);
  ctx.fillStyle = "#d8c9a3";
  ctx.font = "bold 11.5px system-ui, sans-serif";
  ctx.fillText(label, cx, cy + r + 17);
}

function annunciator(ctx, x, y, text, lit, color) {
  ctx.fillStyle = lit ? color : "rgba(70,80,72,0.55)";
  panel(ctx, x, y, 86, 22, 6); ctx.fill();
  ctx.fillStyle = lit ? "#1c1408" : "#9aa894";
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, x + 43, y + 15.5);
}

export function drawCockpit(ctx, W, H, flight) {
  // A-pillars framing the windscreen.
  ctx.fillStyle = "#14201a";
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(104, 0); ctx.lineTo(196, 344); ctx.lineTo(0, 344);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W, 0); ctx.lineTo(W - 104, 0); ctx.lineTo(W - 196, 344); ctx.lineTo(W, 344);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,214,140,0.30)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(104, 0); ctx.lineTo(196, 344); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W - 104, 0); ctx.lineTo(W - 196, 344); ctx.stroke();

  // Instrument panel.
  const panelY = 330;
  const grad = ctx.createLinearGradient(0, panelY, 0, H);
  grad.addColorStop(0, "#24352b");
  grad.addColorStop(0.14, "#16241c");
  grad.addColorStop(1, "#0b140f");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, panelY + 18);
  ctx.quadraticCurveTo(W / 2, panelY - 16, W, panelY + 18);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,214,140,0.45)"; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, panelY + 18);
  ctx.quadraticCurveTo(W / 2, panelY - 16, W, panelY + 18);
  ctx.stroke();

  ctx.fillStyle = "#ffb43f";
  ctx.font = "bold 15.5px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`${flight.airframe.mark} · ASH TERRACE SEED COURIER`, 26, panelY + 26);

  const engineC = Math.round(38 + flight.throttle * 62 - (flight.mods.cooler ? 9 : 0) + (100 - flight.parts[0]) * 0.22);
  annunciator(ctx, 596, panelY + 8, "STALL", flight.stall, "#ff5a3c");
  annunciator(ctx, 690, panelY + 8, "BINGO FUEL", flight.fuelPct < 25, "#ffb43f");
  annunciator(ctx, 784, panelY + 8, "ASH", flight.sortie.weather === "ash", "#e8a86b");
  annunciator(ctx, 878, panelY + 8, flight.flaps ? "FLAPS DN" : "FLAPS UP", flight.flaps, "#7ee787");
  annunciator(ctx, 972, panelY + 8, flight.gearDown ? "GEAR DN" : "GEAR UP", flight.gearDown, "#7ee787");

  const cy = panelY + 80, r = 47;
  const gauges = [
    ["AIRSPEED kt", `${Math.round(flight.speedKt)}`, flight.speedKt / 160, 0.82],
    ["ALTITUDE m", `${Math.round(flight.altM)}`, flight.altM / 1000, null],
    ["HEADING", `${String(Math.round(flight.headingDeg) % 360).padStart(3, "0")}°`, flight.headingDeg / 360, null],
    ["VERT SPEED", `${flight.vspeedMs >= 0 ? "+" : ""}${flight.vspeedMs.toFixed(1)}`, (flight.vspeedMs + 10) / 20, null],
    ["FUEL %", `${Math.round(flight.fuelPct)}%`, flight.fuelPct / 100, null],
    ["ENGINE °C", `${engineC}`, engineC / 130, 0.8],
    ["OIL PRESS", `${Math.round(52 + flight.throttle * 38)}`, (52 + flight.throttle * 38) / 110, null],
    ["SLIP", flight.slip > 0.18 ? "R" : flight.slip < -0.18 ? "L" : "CTR", (flight.slip + 1) / 2, null],
  ];
  gauges.forEach((g, i) => gauge(ctx, 92 + i * 124, cy, r, g[0], g[1], g[2], g[3]));

  // Throttle quadrant.
  const tx = 1116;
  ctx.fillStyle = "rgba(255,233,184,0.14)";
  panel(ctx, tx, panelY + 44, 118, 96, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,214,140,0.4)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = "#0b140f"; ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(tx + 34, panelY + 124); ctx.lineTo(tx + 34, panelY + 58); ctx.stroke();
  ctx.lineCap = "butt";
  const knobY = panelY + 124 - flight.throttle * 66;
  ctx.strokeStyle = "#d8c9a3"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(tx + 34, panelY + 128); ctx.lineTo(tx + 34, knobY); ctx.stroke();
  ctx.fillStyle = "#c8432b";
  ctx.beginPath(); ctx.arc(tx + 34, knobY, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath(); ctx.arc(tx + 29, knobY - 5, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 19px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${Math.round(flight.throttle * 100)}%`, tx + 82, panelY + 92);
  ctx.fillStyle = "#d8c9a3";
  ctx.font = "bold 11.5px system-ui, sans-serif";
  ctx.fillText("THROTTLE", tx + 82, panelY + 116);
}

export function drawMinimap(ctx, x, y, w, h, flight) {
  ctx.fillStyle = "rgba(13,24,18,0.88)";
  panel(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,180,63,0.75)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffe9b8";
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("TERRACE MAP", x + 12, y + 20);
  // River ribbon.
  ctx.strokeStyle = "#e88f4a"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + w * 0.34, y + h - 12);
  ctx.bezierCurveTo(x + w * 0.62, y + h * 0.68, x + w * 0.3, y + h * 0.48, x + w * 0.52, y + 30);
  ctx.stroke();
  ctx.lineCap = "butt";
  // Volcano.
  ctx.fillStyle = "#8a5a4a";
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 62); ctx.lineTo(x + 40, y + 30); ctx.lineTo(x + 62, y + 62);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff7a2e";
  ctx.beginPath(); ctx.ellipse(x + 40, y + 32, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
  // Strip at the top, clinic cross.
  ctx.fillStyle = "#ffe9b8";
  ctx.fillRect(x + w * 0.52 - 3, y + 26, 6, 30);
  ctx.fillStyle = "#ff5a3c";
  ctx.fillRect(x + w - 26, y + 40, 5, 15);
  ctx.fillRect(x + w - 31, y + 45, 15, 5);
  // Objective dots along the course.
  const courseM = flight.course.courseM;
  const plot = (distM, lat) => [x + w / 2 + lat * w * 0.34, y + h - 16 - (distM / courseM) * (h - 52)];
  ctx.fillStyle = "#ffcf5e";
  for (const gate of flight.course.gates) {
    if (gate.done) continue;
    const [gx, gy] = plot(gate.atM, gate.lat);
    ctx.beginPath(); ctx.arc(gx, gy, 4.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#7ee787";
  for (const drop of flight.course.drops) {
    if (drop.done) continue;
    const [dx, dy] = plot(drop.atM, drop.lat);
    ctx.beginPath(); ctx.arc(dx, dy, 4.4, 0, Math.PI * 2); ctx.fill();
  }
  // Rival Bima.
  const [rx, ry] = plot(Math.max(0, flight.rivalDistM), -0.32);
  ctx.fillStyle = "#4ad2e8";
  ctx.beginPath(); ctx.arc(rx, ry, 5.4, 0, Math.PI * 2); ctx.fill();
  ctx.font = "bold 10.5px system-ui, sans-serif";
  ctx.fillText(RIVAL_NAME.toUpperCase(), rx + 8, ry + 4);
  // Player arrow.
  const [px, py] = plot(flight.distM, flight.lateral);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(px, py - 10); ctx.lineTo(px - 7, py + 8); ctx.lineTo(px + 7, py + 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#c8432b"; ctx.lineWidth = 1.8; ctx.stroke();
}

export function drawHud(ctx, W, flight, career) {
  const sortie = flight.sortie;
  // Mission card, top left.
  ctx.fillStyle = "rgba(13,24,18,0.88)";
  panel(ctx, 16, 14, 308, 76, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,180,63,0.65)"; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = "#ffb43f";
  ctx.font = "bold 16.5px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`SORTIE ${sortie.n}/12 · ${sortie.name.toUpperCase()}`, 32, 40);
  ctx.fillStyle = "#f2ead8";
  ctx.font = "14px system-ui, sans-serif";
  ctx.fillText(sortie.brief, 32, 62);
  for (let i = 0; i < sortie.goal; i++) {
    ctx.fillStyle = i < flight.objectivesDone ? "#7ee787" : "rgba(255,233,184,0.35)";
    ctx.beginPath(); ctx.arc(38 + i * 19, 79, 5.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#d8c9a3";
  ctx.font = "bold 12.5px system-ui, sans-serif";
  ctx.fillText(`${flight.objectivesDone}/${sortie.goal} done · ${flight.payloadsLeft} sacks left`, 38 + sortie.goal * 19 + 8, 83.5);

  // ALT / SPD / HDG / FUEL / WIND strip, top centre.
  ctx.fillStyle = "rgba(13,24,18,0.90)";
  panel(ctx, 414, 14, 452, 66, 16); ctx.fill();
  ctx.strokeStyle = "rgba(255,180,63,0.85)"; ctx.lineWidth = 2.2; ctx.stroke();
  const cells = [
    ["ALT", `${Math.round(flight.altM)} m`],
    ["SPD", `${Math.round(flight.speedKt)} kt`],
    ["HDG", `${String(Math.round(flight.headingDeg) % 360).padStart(3, "0")}°`],
    ["FUEL", `${Math.round(flight.fuelPct)}%`],
    ["WIND", `${Math.round(flight.windKt + flight.gustKt)} kt`],
  ];
  cells.forEach(([label, value], i) => {
    const cx = 414 + 48 + i * 89;
    ctx.fillStyle = "#d8c9a3";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, cx, 36);
    ctx.fillStyle = label === "FUEL" && flight.fuelPct < 25 ? "#ff5a3c" : "#ffffff";
    ctx.font = "bold 27px system-ui, sans-serif";
    ctx.fillText(value, cx, 68);
  });

  // Score card, top right.
  ctx.fillStyle = "rgba(13,24,18,0.88)";
  panel(ctx, 956, 14, 308, 66, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,180,63,0.65)"; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 17px system-ui, sans-serif";
  ctx.fillText(`Score ${flight.score}`, 974, 41);
  ctx.fillText(`Credits ${career.credits}`, 1112, 41);
  const damage = Math.round(100 - flight.parts.reduce((a, b) => a + b, 0) / flight.parts.length);
  ctx.fillStyle = damage > 25 ? "#ff5a3c" : "#cfe8c8";
  ctx.font = "14.5px system-ui, sans-serif";
  ctx.fillText(`Damage ${damage}% · ${flight.airframe.name}`, 974, 65);

  // Mission banner under the strip.
  if (flight.banner) {
    ctx.font = "bold 20px system-ui, sans-serif";
    const bw = Math.min(760, ctx.measureText(flight.banner).width + 56);
    ctx.fillStyle = "rgba(13,24,18,0.92)";
    panel(ctx, (W - bw) / 2, 92, bw, 42, 21); ctx.fill();
    ctx.strokeStyle = "#ffb43f"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#ffe9b8";
    ctx.textAlign = "center";
    ctx.fillText(flight.banner, W / 2, 120);
  }
  if (flight.toast) {
    ctx.font = "bold 15.5px system-ui, sans-serif";
    const tw = ctx.measureText(flight.toast).width + 40;
    ctx.fillStyle = "rgba(20,60,34,0.92)";
    panel(ctx, (W - tw) / 2, 142, tw, 32, 16); ctx.fill();
    ctx.fillStyle = "#d8ffd8";
    ctx.textAlign = "center";
    ctx.fillText(flight.toast, W / 2, 163);
  }
}

// Flight-director reticle and bank-tilted horizon line, centre screen.
export function drawDirector(ctx, W, flight) {
  const cx = W / 2, cy = 196;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-flight.bank * 0.5);
  ctx.strokeStyle = "rgba(255,243,207,0.75)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-118, 0); ctx.lineTo(-42, 0);
  ctx.moveTo(42, 0); ctx.lineTo(118, 0);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "#ffb43f";
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(cx - 30, cy); ctx.lineTo(cx - 9, cy); ctx.lineTo(cx, cy + 9); ctx.lineTo(cx + 9, cy); ctx.lineTo(cx + 30, cy);
  ctx.stroke();
  ctx.fillStyle = "#ffb43f";
  ctx.beginPath(); ctx.arc(cx, cy, 3.6, 0, Math.PI * 2); ctx.fill();
  // Objective direction arrow.
  const objective = nextObjective(flight);
  const dx = (objective.lat - flight.lateral) * 430;
  if (Math.abs(dx) > 130) {
    const dir = Math.sign(dx);
    ctx.fillStyle = "#ffcf5e";
    ctx.beginPath();
    const ax = cx + dir * 168;
    ctx.moveTo(ax + dir * 16, cy - 34);
    ctx.lineTo(ax - dir * 10, cy - 46);
    ctx.lineTo(ax - dir * 10, cy - 22);
    ctx.closePath(); ctx.fill();
  }
}

// Chase-view cards: fuel bar, 6-part damage, controls hint.
export function drawChaseCards(ctx, W, H, flight) {
  ctx.fillStyle = "rgba(13,24,18,0.88)";
  panel(ctx, 16, H - 118, 316, 102, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,180,63,0.6)"; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = "#ffe9b8";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("FUEL", 32, H - 94);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  panel(ctx, 82, H - 106, 196, 14, 7); ctx.fill();
  ctx.fillStyle = flight.fuelPct < 25 ? "#ff5a3c" : "#7ee787";
  if (flight.fuelPct > 1) { panel(ctx, 82, H - 106, 196 * flight.fuelPct / 100, 14, 7); ctx.fill(); }
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.fillText(`${Math.round(flight.fuelPct)}%`, 286, H - 94);
  ctx.fillStyle = "#ffe9b8";
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.fillText("AIRFRAME PARTS", 32, H - 72);
  PARTS.forEach((name, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 32 + col * 100, y = H - 62 + row * 27;
    ctx.fillStyle = "#d8c9a3";
    ctx.font = "bold 10.5px system-ui, sans-serif";
    ctx.fillText(name, x, y + 4);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    panel(ctx, x, y + 8, 86, 7, 3.5); ctx.fill();
    const hp = flight.parts[i];
    ctx.fillStyle = hp > 65 ? "#7ee787" : hp > 38 ? "#ffb43f" : "#ff5a3c";
    if (hp > 1) { panel(ctx, x, y + 8, 86 * hp / 100, 7, 3.5); ctx.fill(); }
  });
  // Controls hint bar.
  ctx.fillStyle = "rgba(13,24,18,0.85)";
  panel(ctx, 356, H - 44, 568, 32, 16); ctx.fill();
  ctx.fillStyle = "#f2ead8";
  ctx.font = "bold 14.5px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Arrows / mouse steer · W/S throttle · SPACE drop · C camera · P pause · H help", W / 2, H - 23);
}
