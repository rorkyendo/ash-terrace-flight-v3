// Ash Terrace main loop: hangar -> sortie -> debrief, shot scenes for the
// dossier screenshots (?shot=1..4), and a scripted smoke test (?autotest=1).
import { SORTIES, REFITS } from "./data.js";
import { createCareer, createFlight, checkAchievements } from "./state.js";
import { stepFlight, releasePayload, chooseDivert } from "./physics.js";
import { drawWorld } from "./world.js";
import { drawChasePlane, drawPayloadSack, drawRivalPlane } from "./aircraft.js";
import { drawCockpit, drawHud, drawMinimap, drawDirector, drawChaseCards } from "./cockpit.js";
import { drawHangar, drawDebrief, drawHelp, drawPause, drawDivertModal, hangarLayout, DEBRIEF_BUTTONS } from "./screens.js";
import { FlightAudio } from "./audio.js";
import { Input, hit } from "./input.js";

const W = 1280, H = 480;
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const audio = new FlightAudio();
const input = new Input(canvas);
const career = createCareer();
let screen = "hangar"; // hangar | flying
let flight = null;
let helpOpen = false;
let settled = false;
let divertButtons = [];

input.onFirstGesture = () => audio.ensureStarted();

function launchSortie(index) {
  career.selectedSortie = index;
  flight = createFlight(career, index);
  flight.banner = `${flight.sortie.name} — ${flight.sortie.brief}`;
  flight.bannerUntil = 5;
  screen = "flying";
  settled = false;
  helpOpen = false;
  audio.click();
}

function settleFlight() {
  if (settled || !flight) return;
  settled = true;
  const sortie = flight.sortie;
  const objectiveBonus = flight.objectivesDone >= sortie.goal ? sortie.reward : Math.round(sortie.reward * flight.objectivesDone / sortie.goal * 0.7);
  flight.creditsEarned = flight.crashed ? 25 : objectiveBonus + Math.round(flight.score / 8);
  career.credits += flight.creditsEarned;
  career.totalScore += flight.score + objectiveBonus;
  career.ringsTotal += flight.course.gates.filter((g) => g.hit).length;
  career.dropsTotal += flight.course.drops.filter((d) => d.done).length;
  career.thermalClimb += Math.round(flight.thermalGain);
  if (flight.pushedOn && flight.landed) career.pushedBingo = true;
  if (sortie.type === "race" && flight.distM >= flight.rivalDistM && !flight.crashed) career.beatRival = true;
  if (flight.grade === "A") career.gradeA = true;
  if (!flight.crashed && flight.objectivesDone >= Math.ceil(sortie.goal / 2)) {
    career.doneSorties[sortie.n] = flight.grade || "C";
  }
  flight.newAchievements = checkAchievements(career);
  if (flight.newAchievements.length) audio.fanfare();
}

function handleEvents(events) {
  for (const event of events) {
    flight.toast = event.text;
    flight.toastUntil = flight.time + 3.4;
    if (event.type === "ring") audio.ringChime();
    else if (event.type === "dropHit" || event.type === "landed") { audio.dropThud(); audio.ringChime(); }
    else if (event.type === "bingo" || event.type === "engineOut") audio.warning();
    else if (event.type === "crash") audio.dropThud();
  }
}

function update(dt) {
  if (screen !== "flying" || !flight) { audio.update(flight || { throttle: 0, speedKt: 0, engineOut: true }, false); return; }
  if (flight.banner && flight.time > flight.bannerUntil && flight.mode === "flying") flight.banner = "";
  if (flight.toast && flight.time > flight.toastUntil) flight.toast = "";
  if (flight.mode === "flying" && !helpOpen) {
    const steering = input.steering();
    flight.throttle = Math.max(0, Math.min(1, flight.throttle + input.consumeWheel()));
    const events = stepFlight(flight, steering, dt);
    handleEvents(events);
    // Tutorial hints on the first sortie.
    if (flight.sortie.n === 1 && !flight.toast) {
      if (flight.time < 4) flight.toast = "W/S throttle · arrows or mouse steer · C camera";
      else if (flight.time < 8) flight.toast = "Line up on the gold ring — watch ALT / SPD / HDG";
      else if (flight.time < 12) flight.toast = "Slow + nose-high buffets, then stalls. Keep speed up.";
    }
    if (flight.finished && flight.mode === "flying") {
      settleFlight();
      flight.mode = "debrief";
    }
  }
  audio.update(flight, flight.mode === "flying");
}

function drawFlightScene(t) {
  const chase = flight.camera === "chase";
  const horizon = (chase ? 196 : 216) - flight.pitch * 58;
  ctx.save();
  const shake = flight.buffet > 0 ? Math.sin(t * 47) * flight.buffet * 3.2 : 0;
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-flight.bank * 0.10);
  ctx.scale(1.07, 1.07);
  ctx.translate(-W / 2 + shake, -H / 2 + shake * 0.6);
  drawWorld(ctx, flight, { W, H, horizon, t });
  ctx.restore();

  // Rival aircraft ahead when close enough to see.
  const rivalGapM = flight.rivalDistM - flight.distM;
  if (rivalGapM > 60 && rivalGapM < 1500) {
    const s = Math.max(0.22, 1 - rivalGapM / 1700);
    drawRivalPlane(ctx, 640 + Math.sin(t * 0.8) * 60, horizon - 52 - s * 30, s, t, Math.sin(t * 0.8) * 0.16);
    ctx.fillStyle = "rgba(13,24,18,0.85)";
    ctx.font = "bold 12.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BIMA · RIVAL", 640 + Math.sin(t * 0.8) * 60, horizon - 52 - s * 30 - 74 * s);
  }

  const drawSacks = () => {
    for (const sack of flight.falling) {
      const x = 640 + (sack.lateral - flight.lateral) * 430;
      const y = horizon + 168 - Math.max(0, sack.altM) * 0.52;
      drawPayloadSack(ctx, x, y, 0.92, flight.sortie.n === 3);
    }
  };
  if (!chase) drawSacks();

  if (chase) {
    // Ground shadow, then the big aircraft.
    ctx.fillStyle = "rgba(20,30,16,0.35)";
    ctx.beginPath();
    ctx.ellipse(flight.planeX || 640, 448, 300, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    const bob = Math.sin(t * 2.1) * 4;
    drawChasePlane(ctx, flight, flight.planeX || 640, (flight.planeY || 258) + bob, flight.planeScale || 1.0, t);
    drawSacks();
  } else {
    drawDirector(ctx, W, flight);
    drawCockpit(ctx, W, H, flight);
  }
  drawHud(ctx, W, flight, career);
  if (flight.mode !== "divert") drawMinimap(ctx, 1096, 150, 168, 158, flight);
  if (chase) drawChaseCards(ctx, W, H, flight);
  if (flight.mode === "divert") divertButtons = drawDivertModal(ctx, flight);
  if (flight.mode === "paused") drawPause(ctx, W, H);
  if (flight.mode === "debrief") drawDebrief(ctx, W, H, flight, career);
  if (helpOpen) drawHelp(ctx, W, H);
}

function render(t) {
  if (screen === "hangar") {
    drawHangar(ctx, W, H, career);
    if (helpOpen) drawHelp(ctx, W, H);
  } else if (flight) {
    drawFlightScene(t);
  }
}

let lastStamp = 0;
let shotTime = null;
function frame(stamp) {
  const dt = Math.min(0.05, lastStamp ? (stamp - lastStamp) / 1000 : 0.016);
  lastStamp = stamp;
  if (shotTime === null) update(dt);
  render(shotTime !== null ? shotTime : stamp / 1000);
  requestAnimationFrame(frame);
}

function buyOrSelectHangar(x, y) {
  const layout = hangarLayout();
  if (hit(layout.fly, x, y)) { launchSortie(career.selectedSortie); return; }
  if (hit(layout.help, x, y)) { helpOpen = !helpOpen; audio.click(); return; }
  layout.airframes.forEach((rect, i) => {
    if (hit(rect, x, y)) { career.airframeIndex = i; audio.click(); }
  });
  layout.sorties.forEach((rect, i) => {
    if (hit(rect, x, y)) { career.selectedSortie = i; audio.click(); }
  });
  layout.refits.forEach((rect, i) => {
    if (!hit(rect, x, y)) return;
    const refit = REFITS[i];
    if (!career.ownedRefits[refit.id] && career.credits >= refit.cost) {
      career.credits -= refit.cost;
      career.ownedRefits[refit.id] = true;
      audio.ringChime();
    } else audio.click();
  });
}

input.onClick = (x, y) => {
  if (helpOpen) { helpOpen = false; return; }
  if (screen === "hangar") { buyOrSelectHangar(x, y); return; }
  if (!flight) return;
  if (flight.mode === "divert") {
    for (const button of divertButtons) {
      if (hit(button, x, y)) resolveDivert(button.key === "Y");
    }
  } else if (flight.mode === "debrief") {
    if (hit(DEBRIEF_BUTTONS.again, x, y)) launchSortie(career.selectedSortie);
    else if (hit(DEBRIEF_BUTTONS.hangar, x, y)) screen = "hangar";
  }
};

function resolveDivert(divert) {
  const message = chooseDivert(flight, divert);
  flight.toast = message;
  flight.toastUntil = flight.time + 3.4;
  if (flight.finished) { settleFlight(); flight.mode = "debrief"; }
  audio.click();
}

input.onKey = (code) => {
  if (code === "KeyH") { helpOpen = !helpOpen; return; }
  if (helpOpen) return;
  if (screen === "hangar") {
    if (code === "Enter" || code === "Space") launchSortie(career.selectedSortie);
    else if (code === "ArrowDown") career.selectedSortie = Math.min(11, career.selectedSortie + 2);
    else if (code === "ArrowUp") career.selectedSortie = Math.max(0, career.selectedSortie - 2);
    else if (code === "ArrowRight") career.selectedSortie = Math.min(11, career.selectedSortie + 1);
    else if (code === "ArrowLeft") career.selectedSortie = Math.max(0, career.selectedSortie - 1);
    return;
  }
  if (!flight) return;
  if (flight.mode === "divert") {
    if (code === "KeyY") resolveDivert(true);
    else if (code === "KeyN") resolveDivert(false);
    return;
  }
  if (flight.mode === "debrief") {
    if (code === "KeyR") launchSortie(career.selectedSortie);
    else if (code === "Enter" || code === "Escape") screen = "hangar";
    return;
  }
  if (code === "KeyP" || code === "Escape") {
    if (flight.mode === "paused") flight.mode = "flying";
    else if (code === "Escape" && flight.mode === "paused") screen = "hangar";
    else flight.mode = "paused";
    return;
  }
  if (flight.mode === "paused") {
    if (code === "KeyR") launchSortie(career.selectedSortie);
    return;
  }
  if (code === "KeyC") flight.camera = flight.camera === "cockpit" ? "chase" : "cockpit";
  else if (code === "Space") {
    const sack = releasePayload(flight);
    if (sack) {
      flight.toast = flight.sortie.n === 3 ? "Clinic pod away!" : "Seed sack away!";
      flight.toastUntil = flight.time + 2.6;
      audio.dropThud();
    }
  }
  else if (code === "KeyF") flight.flaps = !flight.flaps;
  else if (code === "KeyG") flight.gearDown = !flight.gearDown;
  else if (code === "KeyB") flight.brake = !flight.brake;
  else if (code === "KeyR") launchSortie(career.selectedSortie);
};

// ---- Deterministic dossier screenshot scenes (?shot=1..4) ----
function setupShot(n) {
  shotTime = 12.4;
  if (n === 4) {
    career.credits = 1240;
    career.totalScore = 2850;
    career.doneSorties = { 1: "A", 2: "B", 3: "A", 4: "B", 5: "C", 6: "B" };
    career.ownedRefits = { turbo: true, tank: true, stol: true, gps: true, net: true, prop: true, cooler: true };
    career.achievements = { furrow: true, clinic: true, thermal: true, ash: true, night: true, rings: true };
    career.selectedSortie = 6;
    screen = "hangar";
    return;
  }
  if (n === 1) {
    launchSortie(0);
    flight.course.gates[0].done = flight.course.gates[0].hit = true;
    flight.course.gates[1].done = flight.course.gates[1].hit = true;
    const gate = flight.course.gates[2];
    flight.camera = "cockpit";
    flight.distM = gate.atM - 620;
    flight.lateral = gate.lat;
    flight.altM = gate.altM + 118;
    flight.speedKt = 96; flight.headingDeg = 4; flight.fuelPct = 71;
    flight.throttle = 0.74; flight.pitch = 0.04; flight.bank = 0.05;
    flight.objectivesDone = 2; flight.score = 240;
    flight.banner = "Dawn seed run — gold ring ahead, terrace strip beyond";
    flight.toast = "";
    flight.rivalDistM = flight.distM - 700;
  } else if (n === 2) {
    launchSortie(1);
    flight.course.drops[0].done = true;
    const target = flight.course.drops[1];
    flight.camera = "chase";
    flight.distM = target.atM - 480;
    flight.lateral = target.lat - 0.60;
    flight.altM = 285; flight.speedKt = 88; flight.headingDeg = 358; flight.fuelPct = 82;
    flight.throttle = 0.68; flight.pitch = 0.02; flight.bank = -0.10;
    flight.objectivesDone = 1; flight.score = 300; flight.payloadsLeft = 4;
    flight.planeX = 468; flight.planeY = 276; flight.planeScale = 1.0;
    flight.falling = [{ distM: flight.distM + 300, lateral: target.lat, altM: 150, fallMs: 900 }];
    flight.banner = "Seed away — plot 2 of 4 over the stilt village";
    flight.toast = "";
    flight.rivalDistM = flight.distM - 800;
  } else if (n === 3) {
    launchSortie(4);
    flight.sortie = { ...flight.sortie, tod: "night" };
    flight.course.gates[0].done = flight.course.gates[0].hit = true;
    const gate = flight.course.gates[1];
    flight.camera = "chase";
    flight.mode = "divert";
    flight.bingoPrompted = true;
    flight.distM = gate.atM - 700;
    flight.lateral = gate.lat + 0.2;
    flight.altM = 340; flight.speedKt = 92; flight.headingDeg = 12; flight.fuelPct = 18;
    flight.throttle = 0.8; flight.pitch = 0.03; flight.bank = 0.14;
    flight.objectivesDone = 1; flight.score = 420; flight.payloadsLeft = 1;
    flight.parts = [72, 88, 94, 81, 90, 76];
    flight.planeX = 398; flight.planeY = 264; flight.planeScale = 0.9;
    flight.banner = "Ash squall over the lantern village — bingo fuel";
    flight.toast = "";
    flight.rivalDistM = flight.distM - 500;
  }
  flight.bannerUntil = 999;
  flight.toastUntil = 999;
}

// ---- Scripted smoke test (?autotest=1): hangar -> launch -> fly -> chase
// -> drop -> pause -> help, asserting each state change. ----
function runAutotest() {
  const log = [];
  const check = (name, ok) => log.push(`${ok ? "PASS" : "FAIL"} ${name}`);
  try {
    check("hangar start", screen === "hangar");
    launchSortie(0);
    check("launch sortie 1", screen === "flying" && flight.sortie.n === 1);
    const startDist = flight.distM;
    for (let i = 0; i < 240; i++) stepFlight(flight, { throttleDelta: 0.4, pitchInput: 0.25, bankInput: 0.3 }, 1 / 60);
    check("throttle/pitch/bank move the aircraft", flight.distM > startDist + 100 && flight.headingDeg !== 4);
    input.onKey("KeyC");
    check("chase camera", flight.camera === "chase");
    const sacksBefore = flight.payloadsLeft;
    input.onKey("Space");
    check("payload drop", flight.payloadsLeft === sacksBefore - 1 && flight.falling.length === 1);
    input.onKey("KeyF"); input.onKey("KeyG"); input.onKey("KeyB");
    check("flaps/gear/brake toggles", flight.flaps && !flight.gearDown && flight.brake);
    input.onKey("KeyP");
    check("pause", flight.mode === "paused");
    input.onKey("KeyP");
    check("resume", flight.mode === "flying");
    input.onKey("KeyH");
    check("help opens", helpOpen === true);
    input.onKey("KeyH");
    check("help closes", helpOpen === false);
    flight.fuelPct = 24.5;
    flight.bingoPrompted = false;
    stepFlight(flight, { throttleDelta: 0, pitchInput: 0, bankInput: 0 }, 1 / 60);
    check("bingo divert prompt", flight.mode === "divert");
    input.onKey("KeyN");
    check("push on resumes flight", flight.mode === "flying" && flight.pushedOn);
    check("12 sorties / 18 refits data", SORTIES.length === 12 && REFITS.length === 18);
    render(3.2);
    check("render without throwing", true);
  } catch (error) {
    log.push(`FAIL exception ${error && error.message}`);
  }
  const passed = log.every((line) => line.startsWith("PASS"));
  const el = document.getElementById("test-result");
  el.style.display = "block";
  el.textContent = `${passed ? "AUTOTEST PASS" : "AUTOTEST FAIL"}\n${log.join("\n")}`;
  document.title = passed ? "AUTOTEST PASS" : "AUTOTEST FAIL";
}

const params = new URLSearchParams(window.location.search);
if (params.has("shot")) setupShot(Number(params.get("shot")) || 1);
requestAnimationFrame(frame);
if (params.has("autotest")) runAutotest();
