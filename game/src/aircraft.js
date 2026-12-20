// The aircraft itself: a big rear three-quarter chase view with floats,
// struts, markings and lit nav lights, plus a side profile for the hangar
// and the parachute payload sacks.

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPayloadSack(ctx, x, y, s, clinic) {
  // Parachute canopy with alternating panels.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? "#fff3cf" : "#e86a2e";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, 46 * s, Math.PI + (i * Math.PI) / 6, Math.PI + ((i + 1) * Math.PI) / 6);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = "rgba(40,30,20,0.8)";
  ctx.lineWidth = 1.6;
  for (const dx of [-42, -20, 0, 20, 42]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * s, y - Math.sqrt(Math.max(0, 46 * 46 - dx * dx)) * s * 0.55);
    ctx.lineTo(x, y + 44 * s);
    ctx.stroke();
  }
  // Crate / seed sack.
  ctx.fillStyle = clinic ? "#f7f2e2" : "#a8743c";
  roundRectPath(ctx, x - 21 * s, y + 42 * s, 42 * s, 36 * s, 5 * s);
  ctx.fill();
  ctx.strokeStyle = "#5e4020"; ctx.lineWidth = 2;
  ctx.stroke();
  if (clinic) {
    ctx.fillStyle = "#c8432b";
    ctx.fillRect(x - 4 * s, y + 48 * s, 8 * s, 24 * s);
    ctx.fillRect(x - 12 * s, y + 56 * s, 24 * s, 8 * s);
  } else {
    ctx.fillStyle = "#2e6d34";
    ctx.font = `bold ${15 * s}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("SEED", x, y + 66 * s);
  }
}

// Big chase aircraft. scale 1 fills most of a 1280-wide frame.
export function drawChasePlane(ctx, flight, cx, cy, scale, t) {
  const paint = flight.airframe.paint;
  const accent = flight.airframe.accent;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-flight.bank * 0.34);
  ctx.scale(scale, scale);

  // Exhaust puffs trailing below the cowling.
  for (let i = 0; i < 5; i++) {
    const u = ((t * 1.6 + i * 0.22) % 1);
    ctx.globalAlpha = 0.20 * (1 - u);
    ctx.fillStyle = flight.parts[0] < 55 ? "#4a4038" : "#f2e4d2";
    ctx.beginPath();
    ctx.ellipse(-34 - u * 30, 66 + u * 66, 12 + u * 30, 8 + u * 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Tailplane behind the fuselage.
  const tailGrad = ctx.createLinearGradient(-190, 0, 190, 0);
  tailGrad.addColorStop(0, accent); tailGrad.addColorStop(0.18, paint);
  tailGrad.addColorStop(0.82, paint); tailGrad.addColorStop(1, accent);
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(-196, 58); ctx.lineTo(-58, 40); ctx.lineTo(58, 40); ctx.lineTo(196, 58);
  ctx.lineTo(182, 78); ctx.lineTo(-182, 78);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(70,45,25,0.55)"; ctx.lineWidth = 2; ctx.stroke();

  // Fin with registration, rising above the cabin.
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-13, -58);
  ctx.quadraticCurveTo(-16, -138, 4, -152);
  ctx.quadraticCurveTo(34, -146, 38, -96);
  ctx.lineTo(30, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath();
  ctx.moveTo(-11, -96); ctx.lineTo(36, -104); ctx.lineTo(34, -84); ctx.lineTo(-10, -78);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#2c1c10";
  ctx.font = "bold 21px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(flight.airframe.mark, 12, -118);
  // Red beacon on the fin tip.
  const beacon = 0.55 + Math.sin(t * 6) * 0.45;
  ctx.globalAlpha = beacon;
  ctx.fillStyle = "#ff3b30";
  ctx.beginPath(); ctx.arc(6, -154, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = beacon * 0.35;
  ctx.beginPath(); ctx.arc(6, -154, 16, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;

  // Floats on struts.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = "#4a3826"; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(side * 34, 52); ctx.lineTo(side * 148, 122);
    ctx.moveTo(side * 52, 30); ctx.lineTo(side * 168, 118);
    ctx.stroke();
    ctx.fillStyle = "#f3e6c8";
    ctx.beginPath();
    ctx.moveTo(side * 92, 126);
    ctx.quadraticCurveTo(side * 150, 108, side * 228, 122);
    ctx.quadraticCurveTo(side * 238, 140, side * 206, 148);
    ctx.lineTo(side * 108, 148);
    ctx.quadraticCurveTo(side * 86, 140, side * 92, 126);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(70,45,25,0.6)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(side > 0 ? 118 : -216, 133, 98, 7);
  }

  // Main wing, high-mounted, orange tips, rib shading.
  const wingGrad = ctx.createLinearGradient(-452, 0, 452, 0);
  wingGrad.addColorStop(0, "#e86a2e"); wingGrad.addColorStop(0.09, paint);
  wingGrad.addColorStop(0.5, "#fff8e2"); wingGrad.addColorStop(0.91, paint);
  wingGrad.addColorStop(1, "#e86a2e");
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-452, -30);
  ctx.quadraticCurveTo(-240, -58, 0, -62);
  ctx.quadraticCurveTo(240, -58, 452, -30);
  ctx.lineTo(440, -2);
  ctx.quadraticCurveTo(220, -26, 0, -28);
  ctx.quadraticCurveTo(-220, -26, -440, -2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(70,45,25,0.65)"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = "rgba(120,85,45,0.45)"; ctx.lineWidth = 1.6;
  for (let i = -8; i <= 8; i++) {
    if (i === 0) continue;
    const x = i * 50;
    ctx.beginPath();
    ctx.moveTo(x, -60 + Math.abs(i) * 3.4);
    ctx.lineTo(x + (i > 0 ? 6 : -6), -26 + Math.abs(i) * 2.6);
    ctx.stroke();
  }
  // Wing struts down to the fuselage.
  ctx.strokeStyle = "#5e4630"; ctx.lineWidth = 6;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 196, -34); ctx.lineTo(side * 44, 58);
    ctx.stroke();
  }
  // Nav lights: red left, green right, both glowing.
  for (const [x, color] of [[-450, "#ff3b30"], [450, "#2ee66b"]]) {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, -18, 19, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(x, -18, 7.5, 0, Math.PI * 2); ctx.fill();
  }

  // Fuselage: tapered cabin body with cheatline and windows.
  const bodyGrad = ctx.createLinearGradient(-82, 0, 82, 0);
  bodyGrad.addColorStop(0, "#d9c49a"); bodyGrad.addColorStop(0.32, paint);
  bodyGrad.addColorStop(0.55, "#fffaf0"); bodyGrad.addColorStop(1, "#cdb488");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-58, -64);
  ctx.quadraticCurveTo(0, -84, 58, -64);
  ctx.quadraticCurveTo(84, 6, 66, 74);
  ctx.quadraticCurveTo(40, 108, 0, 110);
  ctx.quadraticCurveTo(-40, 108, -66, 74);
  ctx.quadraticCurveTo(-84, 6, -58, -64);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(70,45,25,0.7)"; ctx.lineWidth = 2.6; ctx.stroke();
  // Cheatline band.
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(-76, 26);
  ctx.quadraticCurveTo(0, 40, 76, 26);
  ctx.lineTo(70, 52);
  ctx.quadraticCurveTo(0, 66, -70, 52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#14532d";
  ctx.beginPath();
  ctx.moveTo(-70, 54);
  ctx.quadraticCurveTo(0, 68, 70, 54);
  ctx.lineTo(66, 66);
  ctx.quadraticCurveTo(0, 80, -66, 66);
  ctx.closePath(); ctx.fill();
  // Cabin windows, dark teal with dawn highlight.
  for (const side of [-1, 1]) {
    const winGrad = ctx.createLinearGradient(side * 14, -58, side * 52, -8);
    winGrad.addColorStop(0, "#7fd4e8"); winGrad.addColorStop(0.4, "#14506e"); winGrad.addColorStop(1, "#0c2c44");
    ctx.fillStyle = winGrad;
    roundRectPath(ctx, side > 0 ? 10 : -54, -56, 44, 50, 13);
    ctx.fill();
    ctx.strokeStyle = "#3d2c1c"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.ellipse(side * 26, -42, 9, 15, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Seed hopper belly and registration.
  ctx.fillStyle = "#8a5a34";
  roundRectPath(ctx, -34, 78, 68, 30, 9);
  ctx.fill();
  ctx.fillStyle = "#ffe9b8";
  ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText("SEED", 0, 99);
  ctx.fillStyle = accent;
  ctx.font = "bold 16.5px system-ui, sans-serif";
  ctx.fillText("ASH TERRACE", 0, 20);
  ctx.restore();
}

// Side profile for hangar airframe cards.
export function drawSidePlane(ctx, airframe, cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Propeller blur disc at the nose.
  ctx.globalAlpha = 0.30;
  ctx.fillStyle = "#d8e4ea";
  ctx.beginPath(); ctx.ellipse(118, -6, 9, 52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  // Fuselage profile.
  const grad = ctx.createLinearGradient(0, -34, 0, 30);
  grad.addColorStop(0, "#fffaf0"); grad.addColorStop(0.55, airframe.paint); grad.addColorStop(1, "#c9ae7e");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-128, -8);
  ctx.quadraticCurveTo(-70, -30, 6, -32);
  ctx.quadraticCurveTo(78, -30, 112, -14);
  ctx.quadraticCurveTo(126, 0, 108, 14);
  ctx.quadraticCurveTo(40, 30, -52, 24);
  ctx.quadraticCurveTo(-112, 18, -128, -8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(70,45,25,0.7)"; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = airframe.accent;
  ctx.fillRect(-96, 8, 196, 9);
  // Wing and tail.
  ctx.fillStyle = airframe.paint;
  ctx.beginPath();
  ctx.moveTo(-6, -26); ctx.lineTo(34, -26); ctx.lineTo(58, 22); ctx.lineTo(18, 24);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = airframe.accent;
  ctx.beginPath();
  ctx.moveTo(-128, -10); ctx.lineTo(-104, -52); ctx.lineTo(-82, -50); ctx.lineTo(-92, -12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff3cf";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(airframe.mark, -100, -28);
  // Windows.
  ctx.fillStyle = "#14506e";
  for (const x of [18, 44, 70]) {
    roundRectPath(ctx, x, -24, 19, 17, 5);
    ctx.fill();
  }
  // Floats.
  ctx.strokeStyle = "#4a3826"; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-30, 24); ctx.lineTo(-44, 48);
  ctx.moveTo(52, 24); ctx.lineTo(66, 48);
  ctx.stroke();
  ctx.fillStyle = "#f3e6c8";
  ctx.beginPath();
  ctx.moveTo(-92, 52);
  ctx.quadraticCurveTo(0, 40, 104, 50);
  ctx.quadraticCurveTo(112, 62, 88, 65);
  ctx.lineTo(-72, 65);
  ctx.quadraticCurveTo(-96, 62, -92, 52);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(70,45,25,0.6)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = airframe.accent;
  ctx.fillRect(-70, 57, 150, 5);
  ctx.restore();
}

// Small rival aircraft seen ahead on the course.
export function drawRivalPlane(ctx, x, y, scale, t, bank) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bank);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#2e7d8c";
  ctx.beginPath();
  ctx.moveTo(-120, -6); ctx.quadraticCurveTo(0, -20, 120, -6);
  ctx.lineTo(112, 8); ctx.quadraticCurveTo(0, -4, -112, 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e8f2f0";
  ctx.beginPath();
  ctx.ellipse(0, 8, 30, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c8432b";
  ctx.beginPath();
  ctx.moveTo(-6, -24); ctx.lineTo(2, -62); ctx.lineTo(16, -58); ctx.lineTo(12, -22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#14506e";
  roundRectPath(ctx, -19, -14, 38, 26, 9);
  ctx.fill();
  const blink = Math.sin(t * 7) > 0 ? 1 : 0.25;
  ctx.globalAlpha = blink;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(-118, 0, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(118, 0, 5, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}
