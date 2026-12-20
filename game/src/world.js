// Layered pseudo-3D canvas world: dawn sky, smoking volcano cone, stepped
// rice terraces, a reflective winding river, stilt village with lit windows,
// palms, the terrace strip and big gold target rings. Warm, dense, readable.
import { makeRng } from "./state.js";
import { nextObjective } from "./physics.js";

export const PALETTES = {
  dawn: { sky: ["#2c1c4e", "#6d2a4e", "#c2502e", "#f59a3f", "#ffd98a"], sun: "#ffe3a3", ridgeFar: "#5b3350", ridgeMid: "#44512e", ground: ["#86a83e", "#5f8a34", "#b5bd4c", "#47753a", "#d9a84e"], river: ["#bfe3d2", "#5e9a8a", "#fff0c0"], cloud: "#ffe8c8", cloudShade: "#b96a5e", fog: "rgba(255,190,120,0.35)" },
  morning: { sky: ["#2e6da8", "#6fb3d9", "#bfe3dd", "#ffe9b8", "#fff3cf"], sun: "#fff2c0", ridgeFar: "#4a6d6a", ridgeMid: "#3f6d3a", ground: ["#7fb84a", "#4f9440", "#c2cf5e", "#3d7d46", "#e3c05e"], river: ["#a8dcf0", "#5fb3d9", "#eafaff"], cloud: "#ffffff", cloudShade: "#c8d8e2", fog: "rgba(220,240,235,0.30)" },
  dusk: { sky: ["#241a44", "#5e2749", "#b84a32", "#f28c3c", "#ffcf87"], sun: "#ffb36b", ridgeFar: "#4c2a44", ridgeMid: "#37452a", ground: ["#758f3a", "#4f7430", "#a8a844", "#3c6334", "#c98d3e"], river: ["#9ac8bc", "#4a7d74", "#ffe0ae"], cloud: "#ffd9b0", cloudShade: "#9a5560", fog: "rgba(240,160,100,0.32)" },
  night: { sky: ["#070d24", "#16204a", "#2c3a6e", "#5a4a5e", "#8a6238"], sun: "#f4ecd8", ridgeFar: "#232c4e", ridgeMid: "#1e3328", ground: ["#2e5230", "#22402a", "#3d6034", "#1a3524", "#6d5a30"], river: ["#7a9ac8", "#4a6a9e", "#d8e8ff"], cloud: "#3a4670", cloudShade: "#232c4e", fog: "rgba(120,140,200,0.22)" },
  ash: { sky: ["#332a30", "#5e4038", "#96603e", "#c98d54", "#e8bc84"], sun: "#e8a86b", ridgeFar: "#4a3436", ridgeMid: "#3d4028", ground: ["#6d7f38", "#4a632e", "#979a44", "#38542e", "#b08a42"], river: ["#d9a05e", "#b57a42", "#f2d29a"], cloud: "#8a7468", cloudShade: "#57463e", fog: "rgba(200,160,120,0.45)" },
};

export function paletteFor(flight) {
  if (flight.sortie.weather === "ash") return PALETTES.ash;
  return PALETTES[flight.sortie.tod] || PALETTES.dawn;
}

function ridge(ctx, W, baseY, amp, color, seed, phase) {
  const rng = makeRng(seed);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, baseY + 60);
  for (let x = -40; x <= W + 40; x += 80) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + phase)) * amp - rng() * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W + 40, baseY + 60);
  ctx.closePath();
  ctx.fill();
}

function drawClouds(ctx, W, pal, t, tod) {
  const rng = makeRng(4242);
  for (let i = 0; i < 11; i++) {
    const cx = ((rng() * (W + 420) + t * (4 + i)) % (W + 420)) - 210;
    const cy = 18 + rng() * 92;
    const s = 0.5 + rng() * 0.8;
    ctx.globalAlpha = tod === "night" ? 0.5 : 0.92;
    ctx.fillStyle = pal.cloudShade;
    for (const [dx, dy, r] of [[-58, 10, 34], [0, 14, 46], [62, 10, 36], [18, 20, 40]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.7, r * s * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = pal.cloud;
    for (const [dx, dy, r] of [[-58, 2, 32], [0, -6, 44], [62, 2, 34], [18, 8, 38]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.7, r * s * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawVolcano(ctx, horizon, pal, t, tod) {
  const apexX = 352, apexY = horizon - 148, baseY = horizon + 26;
  const grad = ctx.createLinearGradient(apexX, apexY, apexX, baseY);
  grad.addColorStop(0, tod === "night" ? "#3a3050" : "#6d4250");
  grad.addColorStop(0.55, tod === "night" ? "#26382c" : "#4a5a30");
  grad.addColorStop(1, pal.ridgeMid);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(apexX - 252, baseY);
  ctx.quadraticCurveTo(apexX - 92, apexY + 42, apexX - 34, apexY);
  ctx.lineTo(apexX + 40, apexY);
  ctx.quadraticCurveTo(apexX + 118, apexY + 58, apexX + 268, baseY);
  ctx.closePath(); ctx.fill();
  // Terrace contour lines wrapping the cone.
  ctx.strokeStyle = "rgba(255,220,150,0.35)";
  ctx.lineWidth = 2;
  for (let i = 1; i <= 5; i++) {
    const y = apexY + i * 30;
    const half = 40 + i * 42;
    ctx.beginPath();
    ctx.moveTo(apexX - half, y + 14);
    ctx.quadraticCurveTo(apexX, y - 8, apexX + half, y + 14);
    ctx.stroke();
  }
  // Crater glow and lava streak.
  ctx.fillStyle = "#ff7a2e";
  ctx.beginPath(); ctx.ellipse(apexX + 3, apexY + 2, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffc93f";
  ctx.beginPath(); ctx.ellipse(apexX + 3, apexY + 1, 18, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,110,40,0.85)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(apexX + 16, apexY + 6);
  ctx.quadraticCurveTo(apexX + 44, apexY + 52, apexX + 30, apexY + 104);
  ctx.stroke();
  // Smoke plume drifting with the wind.
  for (let i = 0; i < 9; i++) {
    const rise = ((t * 14 + i * 26) % 230);
    const px = apexX + 6 + rise * 0.55 + Math.sin(rise * 0.05) * 12;
    const py = apexY - 8 - rise * 0.62;
    const r = 13 + rise * 0.22;
    ctx.globalAlpha = 0.34 * (1 - rise / 240);
    ctx.fillStyle = tod === "night" ? "#8a92b8" : "#f2ddc8";
    ctx.beginPath(); ctx.ellipse(px, py, r * 1.5, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTerraces(ctx, W, H, horizon, pal, flight, vx) {
  const scroll = (flight.distM % 260) / 260;
  const bands = 15;
  for (let i = 0; i < bands; i++) {
    const p0 = Math.pow(i / bands, 1.65);
    const p1 = Math.pow((i + 1) / bands, 1.65);
    const y0 = horizon + (H - horizon) * p0;
    const y1 = horizon + (H - horizon) * p1 + 2;
    ctx.fillStyle = pal.ground[(i + Math.floor(flight.distM / 260)) % pal.ground.length];
    ctx.beginPath();
    ctx.moveTo(-60, y1);
    ctx.lineTo(-60, y0 + Math.sin(i * 1.7) * 3);
    for (let x = -60; x <= W + 60; x += 120) {
      ctx.lineTo(x, y0 + Math.sin(x * 0.006 + i * 1.7 + scroll * 2) * (2 + p0 * 7));
    }
    ctx.lineTo(W + 60, y1);
    ctx.closePath(); ctx.fill();
    // Flooded terrace glint on some bands.
    if (i % 3 === 1) {
      ctx.fillStyle = "rgba(255,214,140,0.30)";
      ctx.fillRect(-60, y0 + 2, W + 120, Math.max(2, (y1 - y0) * 0.34));
    }
    ctx.strokeStyle = "rgba(38,54,26,0.55)";
    ctx.lineWidth = 1 + p0 * 2.4;
    ctx.beginPath();
    for (let x = -60; x <= W + 60; x += 90) {
      const y = y0 + Math.sin(x * 0.006 + i * 1.7 + scroll * 2) * (2 + p0 * 7);
      if (x === -60) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Bund lines converging to the vanishing point.
  ctx.strokeStyle = "rgba(46,70,32,0.5)";
  ctx.lineWidth = 2;
  for (let i = -7; i <= 7; i++) {
    ctx.beginPath();
    ctx.moveTo(vx + i * 190, H + 10);
    ctx.lineTo(vx + i * 26, horizon + 4);
    ctx.stroke();
  }
}

function drawRiver(ctx, W, H, horizon, pal, flight, vx) {
  const phase = flight.distM * 0.004;
  const left = [], right = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const y = horizon + (H - horizon) * Math.pow(t, 1.55);
    const cx = vx - 330 * t + Math.sin(t * 5.2 + phase) * 120 * t + 60 * t;
    const w = 5 + t * t * 120;
    left.push([cx - w, y]);
    right.push([cx + w, y]);
  }
  const grad = ctx.createLinearGradient(0, horizon, 0, H);
  grad.addColorStop(0, pal.river[0]);
  grad.addColorStop(0.6, pal.river[1]);
  grad.addColorStop(1, pal.river[0]);
  ctx.fillStyle = grad;
  ctx.beginPath();
  left.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  right.reverse().forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath(); ctx.fill();
  // Sun glitter dashes on the water.
  const rng = makeRng(777 + Math.floor(flight.distM / 90));
  ctx.strokeStyle = pal.river[2];
  ctx.lineWidth = 2.4;
  ctx.globalAlpha = 0.85;
  for (let i = 0; i < 46; i++) {
    const t = 0.25 + rng() * 0.75;
    const y = horizon + (H - horizon) * Math.pow(t, 1.55);
    const cx = vx - 330 * t + Math.sin(t * 5.2 + phase) * 120 * t + 60 * t;
    const x = cx + (rng() * 2 - 1) * t * t * 90;
    ctx.beginPath(); ctx.moveTo(x - 9 * t, y); ctx.lineTo(x + 9 * t, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawHouse(ctx, x, y, s, lit, clinic) {
  ctx.fillStyle = "rgba(30,20,14,0.85)";
  ctx.fillRect(x - 14 * s, y, 3.4 * s, 16 * s);
  ctx.fillRect(x + 11 * s, y, 3.4 * s, 16 * s);
  ctx.fillStyle = clinic ? "#f2ead8" : "#8a5a34";
  ctx.fillRect(x - 19 * s, y - 22 * s, 38 * s, 23 * s);
  ctx.fillStyle = clinic ? "#c8432b" : "#5e3423";
  ctx.beginPath();
  ctx.moveTo(x - 25 * s, y - 21 * s);
  ctx.lineTo(x, y - 38 * s);
  ctx.lineTo(x + 25 * s, y - 21 * s);
  ctx.closePath(); ctx.fill();
  if (clinic) {
    ctx.fillStyle = "#c8432b";
    ctx.fillRect(x - 3 * s, y - 17 * s, 6 * s, 15 * s);
    ctx.fillRect(x - 7.5 * s, y - 13 * s, 15 * s, 6 * s);
  } else if (lit) {
    ctx.fillStyle = "#ffd76b";
    ctx.fillRect(x - 13 * s, y - 16 * s, 8 * s, 8 * s);
    ctx.fillRect(x + 5 * s, y - 16 * s, 8 * s, 8 * s);
    ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.arc(x, y - 12 * s, 17 * s, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawVillage(ctx, H, horizon, flight, tod) {
  const lit = tod !== "morning";
  const rng = makeRng(20261220);
  const rows = [
    { y: horizon + 36, s: 0.66, n: 11 },
    { y: horizon + 84, s: 1.02, n: 9 },
    { y: horizon + 150, s: 1.5, n: 7 },
  ];
  for (const row of rows) {
    for (let i = 0; i < row.n; i++) {
      const side = rng() < 0.55 ? 0 : 1;
      const x = side === 0 ? 60 + rng() * 400 : 850 + rng() * 380;
      drawHouse(ctx, x, row.y + rng() * 16, row.s * (0.85 + rng() * 0.4), lit, false);
    }
  }
  // The clinic house with its red cross, right of the strip.
  drawHouse(ctx, 1012, horizon + 96, 1.15, true, true);
  ctx.fillStyle = "rgba(20,26,20,0.82)";
  ctx.fillRect(950, horizon + 112, 124, 19);
  ctx.fillStyle = "#ffe9b8";
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("TERAS CLINIC", 1012, horizon + 126);
  // Palms scattered through the plots.
  const palmRng = makeRng(9090);
  ctx.strokeStyle = "#23401f";
  for (let i = 0; i < 26; i++) {
    const depth = palmRng();
    const x = 30 + palmRng() * 1220;
    const y = horizon + 26 + depth * (H - horizon - 60);
    const s = 0.4 + depth * 1.15;
    if (Math.abs(x - 640) < 130 && depth > 0.45) continue; // keep the strip clear
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 6 * s, y - 22 * s, x + 13 * s, y - 38 * s);
    ctx.stroke();
    ctx.lineWidth = 2.2 * s;
    for (let f = 0; f < 6; f++) {
      const a = -0.25 - f * 0.5;
      ctx.beginPath();
      ctx.moveTo(x + 13 * s, y - 38 * s);
      ctx.quadraticCurveTo(x + 13 * s + Math.cos(a) * 22 * s, y - 38 * s + Math.sin(a) * 15 * s - 7 * s, x + 13 * s + Math.cos(a) * 34 * s, y - 38 * s + Math.sin(a) * 15 * s + 8 * s);
      ctx.stroke();
    }
  }
}

function drawStrip(ctx, W, H, horizon, vx, tod) {
  const topHalf = 30, botHalf = 128;
  const grad = ctx.createLinearGradient(0, horizon, 0, H);
  grad.addColorStop(0, "#5a5148");
  grad.addColorStop(1, "#37312c");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(vx - topHalf, horizon + 6);
  ctx.lineTo(vx + topHalf, horizon + 6);
  ctx.lineTo(640 + botHalf, H);
  ctx.lineTo(640 - botHalf, H);
  ctx.closePath(); ctx.fill();
  // Centreline dashes in perspective.
  ctx.fillStyle = "#ffe9b8";
  for (let i = 0; i < 7; i++) {
    const t = i / 7;
    const y = horizon + 14 + Math.pow(t, 1.6) * (H - horizon - 20);
    const w = 2.5 + t * 7;
    const x = vx + (640 - vx) * t;
    ctx.fillRect(x - w / 2, y, w, 5 + t * 22);
  }
  // Threshold bars near the camera end.
  ctx.fillStyle = "#ffffff";
  for (let i = -2; i <= 2; i++) ctx.fillRect(640 + i * 44 - 11, H - 44, 22, 34);
  // Edge lights.
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const y = horizon + 8 + Math.pow(t, 1.55) * (H - horizon - 12);
    const half = topHalf + (botHalf - topHalf) * t;
    const cx = vx + (640 - vx) * t;
    for (const side of [-1, 1]) {
      ctx.fillStyle = "#ffb43f";
      ctx.beginPath(); ctx.arc(cx + side * half, y, 2.4 + t * 4.2, 0, Math.PI * 2); ctx.fill();
      if (tod === "night" || tod === "dusk") {
        ctx.globalAlpha = 0.3;
        ctx.beginPath(); ctx.arc(cx + side * half, y, 7 + t * 12, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }
  ctx.fillStyle = "rgba(255,233,184,0.95)";
  ctx.font = "bold 17px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("09", 640, H - 58);
}

function drawRing(ctx, x, y, r, t, lantern) {
  ctx.save();
  ctx.shadowColor = lantern ? "#ffb43f" : "#ff9a2e";
  ctx.shadowBlur = 26;
  ctx.strokeStyle = lantern ? "#ffd76b" : "#ff9a2e";
  ctx.lineWidth = Math.max(5, r * 0.13);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#fff3cf";
  ctx.lineWidth = Math.max(2.4, r * 0.045);
  ctx.setLineDash([r * 0.34, r * 0.2]);
  ctx.lineDashOffset = -t * 46;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  // Bulbs around the ring.
  const bulbs = 14;
  for (let i = 0; i < bulbs; i++) {
    const a = (i / bulbs) * Math.PI * 2 + t * 0.5;
    ctx.fillStyle = i % 2 ? "#fff3cf" : "#ffcf5e";
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, Math.max(2.6, r * 0.055), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawObjectives(ctx, W, H, horizon, flight, t, vx) {
  const objective = nextObjective(flight);
  const remainingM = Math.max(0, objective.atM - flight.distM);
  const closeness = Math.max(0.25, 1 - remainingM / 1600);
  if (objective.kind === "gate") {
    const x = 640 + (objective.lat - flight.lateral) * 430;
    const y = horizon - 34 - (objective.altM - flight.altM) * 0.34;
    drawRing(ctx, x, y, 46 + closeness * 74, t, flight.sortie.type === "night");
    // Two farther rings receding toward the volcano.
    drawRing(ctx, x - 238, y - 26, 40, t, flight.sortie.type === "night");
    drawRing(ctx, x + 168, y + 8, 27, t, flight.sortie.type === "night");
  } else if (objective.kind === "drop") {
    const x = 640 + (objective.lat - flight.lateral) * 430;
    const y = horizon + 118 + closeness * 66;
    ctx.save();
    ctx.shadowColor = "#ff9a2e"; ctx.shadowBlur = 18;
    ctx.strokeStyle = "#ff9a2e"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(x, y, 86, 27, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#fff3cf"; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(x, y, 52, 16, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "#3d2c1c"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 78, y - 4); ctx.lineTo(x - 78, y - 52); ctx.stroke();
    ctx.fillStyle = "#c8432b";
    ctx.beginPath(); ctx.moveTo(x - 78, y - 52); ctx.lineTo(x - 108, y - 43); ctx.lineTo(x - 78, y - 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(20,26,20,0.85)";
    ctx.fillRect(x - 52, y + 32, 104, 20);
    ctx.fillStyle = "#ffe9b8";
    ctx.font = "bold 12.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(flight.sortie.n === 3 ? "CLINIC PLOT" : "SEED PLOT", x, y + 46);
  }
  return objective;
}

function drawLanternStrings(ctx, W, horizon, t) {
  const rng = makeRng(60606);
  for (let s = 0; s < 5; s++) {
    const x0 = 36 + rng() * 330 + (s > 2 ? 520 : 0);
    const y0 = horizon + 66 + rng() * 96;
    const x1 = x0 + 190 + rng() * 120;
    const y1 = y0 + (rng() * 24 - 12);
    ctx.strokeStyle = "rgba(20,16,10,0.7)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 34, x1, y1);
    ctx.stroke();
    for (let i = 1; i < 9; i++) {
      const u = i / 9;
      const x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * ((x0 + x1) / 2) + u * u * x1;
      const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (Math.max(y0, y1) + 34) + u * u * y1;
      const flicker = 0.82 + Math.sin(t * 5 + i * 1.7 + s) * 0.18;
      ctx.globalAlpha = 0.32 * flicker;
      ctx.fillStyle = "#ffb43f";
      ctx.beginPath(); ctx.arc(x, y + 7, 11, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = flicker;
      ctx.fillStyle = i % 3 === 0 ? "#ff8a5e" : "#ffd76b";
      ctx.beginPath(); ctx.ellipse(x, y + 7, 5, 6.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

function drawWeatherStreaks(ctx, W, H, flight, t) {
  const weather = flight.sortie.weather;
  if (weather !== "ash" && weather !== "storm") return;
  const rng = makeRng(31337);
  ctx.lineWidth = 2;
  for (let i = 0; i < 130; i++) {
    const speed = weather === "ash" ? 260 : 520;
    const x = ((rng() * (W + 240) + t * speed * (0.6 + rng() * 0.7)) % (W + 240)) - 120;
    const y = ((rng() * H + t * (weather === "ash" ? 130 : 340)) % H);
    ctx.strokeStyle = weather === "ash" ? "rgba(232,205,175,0.55)" : "rgba(210,228,245,0.6)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - (weather === "ash" ? 17 : 26), y + (weather === "ash" ? 9 : 20));
    ctx.stroke();
  }
  if (weather === "ash") {
    ctx.fillStyle = "rgba(120,90,70,0.20)";
    ctx.fillRect(0, 0, W, H);
  }
}

function drawBirds(ctx, t, tod) {
  if (tod === "night") return;
  ctx.strokeStyle = "rgba(34,26,34,0.85)";
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 9; i++) {
    const x = 96 + i * 34 + Math.sin(t * 0.7 + i) * 7;
    const y = 118 + Math.abs(i - 4) * 13 + Math.cos(t * 1.3 + i * 2) * 4;
    const flap = Math.sin(t * 9 + i * 1.4) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 11, y - flap);
    ctx.quadraticCurveTo(x, y + 3, x + 11, y - flap);
    ctx.stroke();
  }
}

// Full flight scene behind the aircraft / cockpit. view: {W,H,horizon,t}
export function drawWorld(ctx, flight, view) {
  const { W, H, horizon, t } = view;
  const pal = paletteFor(flight);
  const tod = flight.sortie.tod;
  const vx = 640 - flight.lateral * 170 - flight.bank * 90;

  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 40);
  pal.sky.forEach((c, i) => sky.addColorStop(i / (pal.sky.length - 1), c));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Sun / moon with a warm halo.
  const sunX = tod === "night" ? 1052 : 896;
  const sunY = tod === "night" ? 74 : horizon - 54;
  const halo = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 190);
  halo.addColorStop(0, tod === "night" ? "rgba(244,236,216,0.85)" : "rgba(255,214,130,0.95)");
  halo.addColorStop(0.25, tod === "night" ? "rgba(180,190,230,0.30)" : "rgba(255,160,80,0.42)");
  halo.addColorStop(1, "rgba(255,160,80,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, tod === "night" ? 27 : 38, 0, Math.PI * 2); ctx.fill();
  if (tod === "night") {
    const rng = makeRng(1212);
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 110; i++) {
      ctx.globalAlpha = 0.35 + rng() * 0.65;
      ctx.fillRect(rng() * W, rng() * (horizon - 30), 1.8, 1.8);
    }
    ctx.globalAlpha = 1;
  }

  drawClouds(ctx, W, pal, t, tod);
  ridge(ctx, W, horizon - 58, 62, pal.ridgeFar, 5150, 1.2);
  drawVolcano(ctx, horizon, pal, t, tod);
  ridge(ctx, W, horizon - 8, 40, pal.ridgeMid, 6160, 3.4);

  drawTerraces(ctx, W, H, horizon, pal, flight, vx);
  drawRiver(ctx, W, H, horizon, pal, flight, vx);
  drawVillage(ctx, H, horizon, flight, tod);
  if (tod === "night" || flight.sortie.type === "night") drawLanternStrings(ctx, W, horizon, t);
  drawStrip(ctx, W, H, horizon, vx, tod);
  drawObjectives(ctx, W, H, horizon, flight, t, vx);
  drawBirds(ctx, t, tod);

  // Horizon mist band.
  const mist = ctx.createLinearGradient(0, horizon - 26, 0, horizon + 44);
  mist.addColorStop(0, "rgba(255,255,255,0)");
  mist.addColorStop(0.5, pal.fog);
  mist.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = mist;
  ctx.fillRect(0, horizon - 26, W, 70);

  drawWeatherStreaks(ctx, W, H, flight, t);
}
